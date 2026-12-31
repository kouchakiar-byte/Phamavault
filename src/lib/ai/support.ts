import type { Locale } from "@/i18n/config";
import { supportCopy } from "@/content/support";
import { getUser } from "@/lib/auth";
import { allow } from "@/lib/rate-limit";
import { aiLimits, configuredModels, costMicro, modelConfig, pricesConfigured } from "./config";
import { guardInput, guardOutput, sanitizeUserText } from "./guard";
import { parseHistory } from "./history";
import { answerLanguage } from "./language";
import { completeChat, ProviderError } from "./provider";
import { actorKey, logRequest, reserveRequest } from "./quota";
import { routeChain } from "./router";
import { supportContact } from "./support-knowledge";
import { isMedicalSupportQuestion, supportSystemPrompt, wantsHumanSupport } from "./support-rules";
import type { HistoryMessage, OutboundMessage } from "./types";

export { isMedicalSupportQuestion, supportSystemPrompt, wantsHumanSupport };

const SUPPORT_OUT = 700;
const SUPPORT_TIMEOUT = 40_000;
const SUPPORT_HISTORY = 8;

export type SupportCode = "unconfigured" | "quota" | "rate" | "guard" | "upstream" | "bad_request";

export type SupportResult =
  | {
      ok: true;
      answer: string;
      language: "fa" | "en";
      medical?: boolean;
      human?: boolean;
      contact: ReturnType<typeof supportContact>;
    }
  | { ok: false; code: SupportCode; message: string; language: "fa" | "en"; contact: ReturnType<typeof supportContact> };

function canned(
  language: "fa" | "en",
  answer: string,
  extra: { medical?: boolean; human?: boolean } = {},
): Extract<SupportResult, { ok: true }> {
  return { ok: true, answer, language, contact: supportContact(language), ...extra };
}

export async function answerSupport(input: {
  locale: Locale;
  messages: HistoryMessage[];
  ip: string;
}): Promise<SupportResult> {
  const started = Date.now();
  const last = input.messages[input.messages.length - 1];
  const language = last ? answerLanguage(input.messages, input.locale) : input.locale;
  const contact = supportContact(language);
  const fail = (code: SupportCode, message: string): SupportResult => ({ ok: false, code, message, language, contact });

  if (!last || last.role !== "user") return fail("bad_request", supportCopy.badRequest[language]);

  const guarded = guardInput(last.content);
  if (!guarded.ok) {
    if (guarded.code === "patient_dose") return canned(language, supportCopy.medical[language], { medical: true });
    return fail("guard", supportCopy.injection[language]);
  }
  if (!guarded.text) return fail("bad_request", supportCopy.badRequest[language]);

  if (isMedicalSupportQuestion(guarded.text)) {
    return canned(language, supportCopy.medical[language], { medical: true });
  }
  if (wantsHumanSupport(guarded.text)) {
    return canned(language, `${supportCopy.human[language]}\n${contact.page}\n${contact.email}\n${contact.phones.join(" · ")}`, { human: true });
  }

  const user = await getUser().catch(() => null);
  const actor = `support:${actorKey(user?.id ?? null, input.ip)}`;
  const limits = aiLimits();
  if (!allow(actor, limits.rpm, 60_000)) return fail("rate", supportCopy.rate[language]);

  const models = configuredModels();
  if (!models.length) return fail("unconfigured", supportCopy.unconfigured[language]);

  const reservation = await reserveRequest(actor, pricesConfigured(models), limits);
  if (!reservation.ok) return fail("quota", supportCopy.quota[language]);

  const history = input.messages.slice(0, -1).slice(-SUPPORT_HISTORY).map((message) => ({
    role: message.role,
    content: sanitizeUserText(message.content).slice(0, 2000),
  }));
  const outbound: OutboundMessage[] = [
    { role: "system", content: supportSystemPrompt(language) },
    ...history,
    { role: "user", content: guarded.text.slice(0, 2000) },
  ];

  const chain = routeChain("model3", models.map((model) => model.slot));
  let lastError = "all_failed";
  for (const slot of chain) {
    const model = modelConfig(slot);
    if (!model) continue;
    try {
      const completion = await completeChat(model, outbound, SUPPORT_OUT, 0.2, SUPPORT_TIMEOUT);
      const guardedOut = guardOutput(completion.text, supportCopy.medical[language]);
      const answer = guardedOut.text;
      await reservation.finish({ tokens: completion.inputTokens + completion.outputTokens, costMicro: costMicro(model, completion.inputTokens, completion.outputTokens) }).catch(() => undefined);
      await logRequest({
        actor,
        slot,
        fallback: slot !== chain[0],
        status: guardedOut.replaced ? "guard_output" : "ok",
        inputTokens: completion.inputTokens,
        outputTokens: completion.outputTokens,
        latencyMs: Date.now() - started,
        attachments: 0,
        detail: "support",
      });
      return canned(language, answer, guardedOut.replaced ? { medical: true } : {});
    } catch (error) {
      lastError = error instanceof ProviderError ? error.message : "network";
    }
  }

  await reservation.finish(null).catch(() => undefined);
  await logRequest({
    actor,
    slot: chain[0] ?? null,
    fallback: false,
    status: "upstream",
    inputTokens: null,
    outputTokens: null,
    latencyMs: Date.now() - started,
    attachments: 0,
    detail: lastError.slice(0, 80),
  });
  return fail("upstream", supportCopy.upstream[language]);
}

export function parseSupportBody(body: { locale?: unknown; messages?: unknown }, fallback: Locale) {
  const locale: Locale = body.locale === "en" || body.locale === "fa" ? body.locale : fallback;
  const messages = parseHistory(body.messages, 16);
  return { locale, messages };
}

