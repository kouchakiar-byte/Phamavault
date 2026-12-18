import type { Locale } from "@/i18n/config";
import { allow } from "@/lib/rate-limit";
import type { User } from "@/lib/auth";
import { aiLimits, configuredModels, costMicro, modelConfig, pricesConfigured } from "./config";
import { classify } from "./classifier";
import { attachmentNote } from "./files";
import { guardInput, guardOutput, sanitizeUserText } from "./guard";
import { presentFormula } from "./formula";
import { contextMessages, retrievalText } from "./history";
import { dedupeSources, retrieve } from "./knowledge";
import { buildMessages, withFiles } from "./messages";
import { answerWasCut } from "./finish";
import { ProviderError, completeChat, rerankLexical } from "./provider";
import { actorKey, logRequest, reserveRequest } from "./quota";
import { routeChain } from "./router";
import type { Attachment, FormulaCard, HistoryMessage, Slot, SourceHit } from "./types";

export type ChatCode = "unconfigured" | "auth" | "quota" | "rate" | "guard" | "upstream" | "bad_request";

export type ChatResult =
  | { ok: true; answer: string; slot: Slot; fallback: boolean; sources: SourceHit[]; remainingRequests: number; truncated: boolean; formula: FormulaCard | null; direct: boolean }
  | { ok: false; code: ChatCode; guard?: "patient_dose" | "injection"; messageKey: ChatCode | "patient_dose" | "injection" };

/**
 * Output ceilings. A higher ceiling is not spent unless the model uses it.
 * Technical answers (Model 1) and formula explanations are allowed to run longer
 * than a short calculation. The daily token and USD caps in aiLimits() are unchanged,
 * so a day of long answers reaches those caps sooner than a day of short ones.
 */
const MAX_OUT: Record<Slot, number> = { model1: 2800, model2: 2000, model3: 900 };
const FORMULA_OUT = 3400;
const TEMP: Record<Slot, number> = { model1: 0.2, model2: 0.2, model3: 0.1 };
const TIMEOUT: Record<Slot, number> = { model1: 70_000, model2: 90_000, model3: 35_000 };
const FORMULA_TIMEOUT = 85_000;

function localeHref(locale: Locale, path: string): string {
  const [page, hash] = path.split("#");
  const href = `/${locale}/${page.replace(/^\//, "")}`;
  return hash ? `${href}#${hash}` : href;
}

function clientError(error: unknown): boolean {
  return error instanceof ProviderError && error.status != null && error.status >= 400 && error.status < 500 && error.status !== 429;
}

export async function answerQuestion(input: {
  locale: Locale;
  messages: HistoryMessage[];
  files: Attachment[];
  user: User | null;
  ip: string;
  /** Safe sentence used when the model still writes a patient dose. */
  patientReplacement: string;
}): Promise<ChatResult> {
  const started = Date.now();
  const limits = aiLimits();
  const models = configuredModels();
  const actor = actorKey(input.user?.id ?? null, input.ip);
  const last = input.messages[input.messages.length - 1];
  const fail = async (result: ChatResult & { ok: false }, detail: string): Promise<ChatResult> => {
    await logRequest({
      actor,
      slot: null,
      fallback: false,
      status: result.code,
      inputTokens: null,
      outputTokens: null,
      latencyMs: Date.now() - started,
      attachments: input.files.length,
      detail,
    });
    return result;
  };

  if (!models.length) return fail({ ok: false, code: "unconfigured", messageKey: "unconfigured" }, "unconfigured");
  if (limits.requireAccount && !input.user) return fail({ ok: false, code: "auth", messageKey: "auth" }, "auth");
  if (!last || last.role !== "user") return fail({ ok: false, code: "bad_request", messageKey: "bad_request" }, "history");
  if (!allow(`ai:${actor}`, limits.rpm, 60_000)) return fail({ ok: false, code: "rate", messageKey: "rate" }, "rpm");

  for (const message of input.messages) {
    if (message.role !== "user") continue;
    const earlier = guardInput(message.content);
    if (!earlier.ok) return fail({ ok: false, code: "guard", guard: earlier.code, messageKey: earlier.code }, earlier.code);
  }
  const guarded = guardInput(last.content);
  if (!guarded.ok) return fail({ ok: false, code: "guard", guard: guarded.code, messageKey: guarded.code }, guarded.code);
  if (!guarded.text && input.files.length === 0) return fail({ ok: false, code: "bad_request", messageKey: "bad_request" }, "empty");

  const reservation = await reserveRequest(actor, pricesConfigured(models));
  if (!reservation.ok) return fail({ ok: false, code: "quota", messageKey: "quota" }, reservation.reason);

  const basis = contextMessages(input.messages);
  const continued = basis.length !== input.messages.length;
  const classifyText = [...basis].reverse().find((message) => message.role === "user")?.content ?? guarded.text;
  const preferred = classify(classifyText, input.files.length).slot;
  const chain = routeChain(preferred, models.map((model) => model.slot));
  const formula = presentFormula(basis, input.locale);
  if (formula?.mode === "ask" && !continued) {
    await reservation.finish({ tokens: 0, costMicro: 0 }).catch(() => undefined);
    await logRequest({
      actor,
      slot: "model1",
      fallback: false,
      status: "ok",
      inputTokens: 0,
      outputTokens: 0,
      latencyMs: Date.now() - started,
      attachments: input.files.length,
      detail: "formula_ask",
    });
    return {
      ok: true,
      answer: formula.answer,
      slot: "model1",
      fallback: false,
      direct: true,
      truncated: false,
      formula: null,
      remainingRequests: reservation.remainingAfter,
      sources: [],
    };
  }
  const formulaPrompt = formula?.mode === "explain" ? formula.prompt : "";
  const formulaCard = formula?.mode === "explain" && !continued ? formula.card : null;
  const query = retrievalText(basis);
  const lexical = retrieve(query, 14);
  const ranked = await rerankLexical(
    query,
    lexical.map((hit) => ({ ...hit, text: `${hit.chunk.title}\n${hit.chunk.text}` })),
  );
  const sources = dedupeSources(ranked, 6);
  const history = basis.slice(0, -1).map((message) => ({ role: message.role, content: sanitizeUserText(message.content).slice(0, 8000) }));
  const notes = input.files.map(attachmentNote);
  const textMessages = buildMessages(
    input.locale,
    history,
    guarded.text,
    notes,
    sources.map((source) => ({ title: source.title, path: localeHref(input.locale, source.href ?? source.path), text: source.text })),
    { formula: formulaPrompt, continue: continued },
  );

  let lastError = "all_failed";
  for (const slot of chain) {
    const model = modelConfig(slot);
    if (!model) continue;
    const rich = slot === "model2" ? withFiles(textMessages, input.files) : textMessages;
    const attempts = rich === textMessages ? [textMessages] : [rich, textMessages];
    for (const messages of attempts) {
      try {
        const budget = formulaPrompt ? FORMULA_OUT : MAX_OUT[slot];
        const timeout = formulaPrompt ? FORMULA_TIMEOUT : TIMEOUT[slot];
        const completion = await completeChat(model, messages, budget, TEMP[slot], timeout);
        const guardedOut = guardOutput(completion.text, input.patientReplacement);
        const answer = guardedOut.text;
        await reservation.finish({ tokens: completion.inputTokens + completion.outputTokens, costMicro: costMicro(model, completion.inputTokens, completion.outputTokens) }).catch(() => undefined);
        await logRequest({
          actor,
          slot,
          fallback: slot !== preferred,
          status: guardedOut.replaced ? "guard_output" : "ok",
          inputTokens: completion.inputTokens,
          outputTokens: completion.outputTokens,
          latencyMs: Date.now() - started,
          attachments: input.files.length,
          detail: guardedOut.replaced ? "patient_dose" : null,
        });
        return {
          ok: true,
          answer,
          slot,
          fallback: slot !== preferred,
          direct: false,
          truncated: !guardedOut.replaced && (answerWasCut(completion.finishReason) || guardedOut.clipped),
          formula: formulaCard,
          remainingRequests: reservation.remainingAfter,
          sources: sources.map((source) => ({ title: source.title, href: localeHref(input.locale, source.href ?? source.path), kind: source.kind })),
        };
      } catch (error) {
        lastError = error instanceof ProviderError ? error.message : "network";
        if (messages !== textMessages && clientError(error)) continue;
        break;
      }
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
    attachments: input.files.length,
    detail: lastError,
  });
  return { ok: false, code: "upstream", messageKey: "upstream" };
}
