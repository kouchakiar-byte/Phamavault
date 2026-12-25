import type { Locale } from "@/i18n/config";
import { allow } from "@/lib/rate-limit";
import type { User } from "@/lib/auth";
import { aiLimits, configuredModels, costMicro, embedConfig, modelConfig, pricesConfigured } from "./config";
import { analyseTable, analysisPrompt, specFromQuestion, type TableStats } from "./analyse";
import { classify } from "./classifier";
import { analyseCoa, coaPrompt, type CoaCheck } from "./coa-spec";
import { attachmentNote, attachmentTables, isScannedPdf, isVisualFile } from "./files";
import { aiPlanFor } from "./plan-lookup";
import { planAllowances } from "./plan-quota";
import { diversifySources, isSynthesisQuery, synthesisPrompt } from "./synthesis";
import { guardInput, guardOutput, sanitizeUserText, scrubOutput } from "./guard";
import { presentFormula } from "./formula";
import { groundAnswer } from "./ground";
import { contextMessages, HISTORY_ACTIVE, retrievalText, rollingSummary, routingText } from "./history";
import { CANDIDATE_LIMIT, dedupeSources, retrieve } from "./knowledge";
import { answerLanguage } from "./language";
import { buildMessages, reviewMessages, withFiles } from "./messages";
import { preferFormulation } from "./rank";
import { retrieveHybrid } from "./retrieve";
import { needsReviewPass } from "./review";
import { citeTitle } from "./sections";
import { solveCalculation } from "./site-calc";
import { answerWasCut } from "./finish";
import {
  ProviderError,
  chatHold,
  completeChat,
  embedHold,
  openSiteBudget,
  queryEmbedText,
  streamChat,
  type SiteBudget,
} from "./provider";
import { actorKey, logRequest, reserveRequest } from "./quota";
import { routeChain } from "./router";
import type { Attachment, FormulaCard, HistoryMessage, Slot, SourceHit } from "./types";

export type ChatCode = "unconfigured" | "auth" | "quota" | "rate" | "guard" | "upstream" | "bad_request" | "scanned";

export type ChatStreamEvent =
  | { type: "status"; phase: "retrieving" | "reading" | "drafting" | "checking" }
  | { type: "draft"; text: string };

export type ChatResult =
  | {
      ok: true;
      answer: string;
      slot: Slot;
      fallback: boolean;
      sources: SourceHit[];
      remainingRequests: number;
      truncated: boolean;
      formula: FormulaCard | null;
      direct: boolean;
      /** Statistics computed from an attached spreadsheet or CSV, for the Excel download. */
      stats: TableStats[];
      question: string;
      language: "fa" | "en";
      coa: CoaCheck[];
    }
  | { ok: false; code: ChatCode; guard?: "patient_dose" | "injection"; messageKey: ChatCode | "patient_dose" | "injection" };

/**
 * Output ceilings. A higher ceiling is not spent unless the model uses it.
 * Technical answers (Model 1) and formula explanations are allowed to run longer
 * than a short calculation. The daily token and USD caps in aiLimits() are unchanged,
 * so a day of long answers reaches those caps sooner than a day of short ones.
 */
const MAX_OUT: Record<Slot, number> = { model1: 4000, model2: 3200, model3: 1400 };
const FORMULA_OUT = 4500;
const TEMP: Record<Slot, number> = { model1: 0.2, model2: 0.2, model3: 0.1 };
const TIMEOUT: Record<Slot, number> = { model1: 90_000, model2: 100_000, model3: 40_000 };
const FORMULA_TIMEOUT = 100_000;
/** The review pass rewrites the draft, so it needs about as long as a short answer. */
const REVIEW_TIMEOUT = 60_000;
/** Passages given to the model: enough to cover a multi-part question from several pages. */
const SOURCE_LIMIT = 9;

function localeHref(locale: Locale, path: string): string {
  const [page, hash] = path.split("#");
  const href = `/${locale}/${page.replace(/^\//, "")}`;
  return hash ? `${href}#${hash}` : href;
}

function clientError(error: unknown): boolean {
  return error instanceof ProviderError && error.status != null && error.status >= 400 && error.status < 500 && error.status !== 429;
}

function groundDraft(
  text: string,
  input: {
    language: "fa" | "en";
    sources: { title: string; text: string; section?: string }[];
    formulaPrompt: string;
    calcPrompt: string;
    statsPrompt: string;
    stated: string;
  },
) {
  const guardedOut = guardOutput(text, "");
  if (guardedOut.replaced) return { guardedOut, grounded: { text: guardedOut.text, cited: [] as number[] } };
  const grounded = groundAnswer(guardedOut.text, {
    locale: input.language,
    passageCount: input.sources.length,
    passages: input.sources.map((source) => `${source.title}\n${source.text}`).join("\n"),
    passageList: input.sources,
    authority: [input.formulaPrompt, input.calcPrompt, input.statsPrompt].filter(Boolean).join("\n"),
    stated: input.stated,
  });
  return { guardedOut, grounded };
}

export async function answerQuestion(input: {
  locale: Locale;
  messages: HistoryMessage[];
  files: Attachment[];
  user: User | null;
  ip: string;
  /** Safe sentence used when the model still writes a patient dose. */
  patientReplacement: string;
  stream?: (event: ChatStreamEvent) => void;
}): Promise<ChatResult> {
  const started = Date.now();
  const limits = planAllowances(await aiPlanFor(input.user), aiLimits());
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
  if (!allow(`ai:${actor}`, aiLimits().rpm, 60_000)) return fail({ ok: false, code: "rate", messageKey: "rate" }, "rpm");

  for (const message of input.messages) {
    if (message.role !== "user") continue;
    const earlier = guardInput(message.content);
    if (!earlier.ok) return fail({ ok: false, code: "guard", guard: earlier.code, messageKey: earlier.code }, earlier.code);
  }
  const guarded = guardInput(last.content);
  if (!guarded.ok) return fail({ ok: false, code: "guard", guard: guarded.code, messageKey: guarded.code }, guarded.code);
  if (!guarded.text && input.files.length === 0) return fail({ ok: false, code: "bad_request", messageKey: "bad_request" }, "empty");

  const language = answerLanguage(input.messages, input.locale);
  const reservation = await reserveRequest(actor, pricesConfigured(models), limits);
  if (!reservation.ok) return fail({ ok: false, code: "quota", messageKey: "quota" }, reservation.reason);

  const basis = contextMessages(input.messages);
  const continued = basis.length !== input.messages.length;
  // Word, Excel and CSV arrive as text, so they go to the strongest text model; only a PDF or an image needs the document model.
  const scanned = input.files.some(isScannedPdf);
  const preferred = classify(routingText(basis) || guarded.text, input.files.filter(isVisualFile).length).slot;
  const available = models.map((model) => model.slot);
  // A scanned PDF has no usable text. It goes to the document model, and it is not
  // handed to a text model as an empty extract.
  const chain = scanned ? available.filter((slot) => slot === "model2") : routeChain(preferred, available);
  if (scanned && !chain.length) {
    await reservation.finish(null).catch(() => undefined);
    return fail({ ok: false, code: "scanned", messageKey: "scanned" }, "scanned");
  }
  if (scanned) input.stream?.({ type: "status", phase: "reading" });
  const formula = presentFormula(basis, language);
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
      stats: [],
      question: guarded.text,
      language,
      coa: [],
    };
  }
  const formulaPrompt = formula?.mode === "explain" ? formula.prompt : "";
  const formulaCard = formula?.mode === "explain" && !continued ? formula.card : null;
  const userTurns = basis.filter((message) => message.role === "user");
  const latestQuestion = userTurns[userTurns.length - 1]?.content ?? "";
  const previousQuestion = userTurns.length > 1 ? userTurns[userTurns.length - 2].content : "";
  const calculation = formula
    ? null
    : (solveCalculation(latestQuestion) ??
      (latestQuestion.trim().length < 220 && previousQuestion ? solveCalculation(`${previousQuestion}\n${latestQuestion}`) : null));
  const calcPrompt = calculation?.prompt ?? "";
  // Spreadsheet and CSV attachments are analysed here, so the figures in the answer are arithmetic.
  const spec = specFromQuestion(latestQuestion || guarded.text);
  const stats = attachmentTables(input.files)
    .map((table) => analyseTable(table, spec))
    .filter((table): table is TableStats => table != null)
    .slice(0, 4);
  const statsPrompt = analysisPrompt(stats, spec);
  const coa = analyseCoa(latestQuestion || guarded.text, input.files);
  const coaBlock = coaPrompt(coa);
  const synthesis = isSynthesisQuery(latestQuestion || guarded.text);
  const synthesisBlock = synthesisPrompt(latestQuestion || guarded.text, language);
  const calcAndStats = [calcPrompt, statsPrompt, coaBlock, synthesisBlock].filter(Boolean).join("\n\n");
  input.stream?.({ type: "status", phase: "retrieving" });
  const query = retrievalText(basis);
  const lexical = retrieve(query, CANDIDATE_LIMIT);
  const summary = rollingSummary(basis);
  const history = basis.slice(0, -1).slice(-HISTORY_ACTIVE).map((message) => ({ role: message.role, content: sanitizeUserText(message.content).slice(0, 8000) }));
  const notes = input.files.map(attachmentNote);
  const firstModel = modelConfig(chain[0] ?? preferred);
  let budget: SiteBudget | undefined;
  if (firstModel && pricesConfigured(models)) {
    try {
      const draftHold = chatHold(firstModel, [{ role: "user", content: `${query}\n${guarded.text}\n${notes.join("\n")}`.slice(0, 24_000) || "q" }], formulaPrompt ? FORMULA_OUT : MAX_OUT[firstModel.slot]);
      const reviewHold = preferred === "model3" ? 0 : draftHold;
      const embed = embedConfig()
        ? embedHold([queryEmbedText(query), ...lexical.map((hit) => `${hit.chunk.title}\n${hit.chunk.text}`.slice(0, 500))])
        : 0;
      budget = await openSiteBudget(draftHold + reviewHold + embed + 50);
    } catch {
      // Keep the previous per-call reservation path when the shared hold cannot be opened.
      budget = undefined;
    }
  }
  const ranked = await retrieveHybrid(query, budget, CANDIDATE_LIMIT);
  const sourceLimit = synthesis ? 12 : SOURCE_LIMIT;
  const rankedOrLexical = preferFormulation(query, ranked.length ? ranked : lexical);
  const sources = dedupeSources(synthesis ? diversifySources(query, rankedOrLexical, CANDIDATE_LIMIT) : rankedOrLexical, sourceLimit);
  const promptSources = sources.map((source) => ({
    title: citeTitle(source, language),
    path: localeHref(input.locale, source.href ?? source.path),
    text: source.text,
    section: language === "en" ? source.sectionEn : source.sectionFa,
  }));
  const textMessages = buildMessages(
    language,
    history,
    guarded.text,
    notes,
    promptSources,
    { formula: formulaPrompt, calculation: calcAndStats, continue: continued, summary },
  );
  const stated = basis
    .filter((message) => message.role === "user")
    .map((message) => message.content)
    .join("\n");

  let lastError = "all_failed";
  for (const slot of chain) {
    const model = modelConfig(slot);
    if (!model) continue;
    const rich = slot === "model2" ? withFiles(textMessages, input.files) : textMessages;
    const attempts = scanned ? [rich] : rich === textMessages ? [textMessages] : [rich, textMessages];
    for (const messages of attempts) {
      try {
        const tokenBudget = formulaPrompt ? FORMULA_OUT : MAX_OUT[slot];
        const timeout = formulaPrompt ? FORMULA_TIMEOUT : TIMEOUT[slot];
        input.stream?.({ type: "status", phase: "drafting" });
        let draft = "";
        const completion = input.stream
          ? await streamChat(model, messages, tokenBudget, TEMP[slot], timeout, (piece) => {
              draft += piece;
              input.stream?.({ type: "draft", text: scrubOutput(draft).text });
            }, budget)
          : await completeChat(model, messages, tokenBudget, TEMP[slot], timeout, budget);
        let text = completion.text;
        let inputTokens = completion.inputTokens;
        let outputTokens = completion.outputTokens;
        let finishReason = completion.finishReason;
        const preview = groundDraft(text, { language, sources: promptSources, formulaPrompt, calcPrompt, statsPrompt: calcAndStats, stated });
        // Technical answers are drafted, then checked against the passages and the engine block
        // only when the question is high-stakes or deterministic grounding already failed.
        // Plain arithmetic stays on one call: the calculator block is already the source of the figures.
        if (
          needsReviewPass({
            slot: preferred,
            question: latestQuestion || guarded.text,
            draft: preview.guardedOut.text,
            grounded: preview.grounded.text,
            formula: Boolean(formulaPrompt),
            files: input.files.length,
            stats: Boolean(statsPrompt),
            coa: coa.length > 0,
            synthesis,
          })
        ) {
          input.stream?.({ type: "status", phase: "checking" });
          try {
            const review = await completeChat(
              model,
              reviewMessages(
                language,
                text,
                promptSources,
                { formula: formulaPrompt, calculation: calcAndStats, continue: continued, summary },
              ),
              tokenBudget,
              0,
              Math.min(timeout, REVIEW_TIMEOUT),
              budget,
            );
            text = review.text;
            inputTokens += review.inputTokens;
            outputTokens += review.outputTokens;
            finishReason = review.finishReason;
          } catch {
            // The draft stands. The check below still drops an unsupported citation or quantity.
          }
        }
        const guardedOut = guardOutput(text, input.patientReplacement);
        const grounded = guardedOut.replaced
          ? { text: guardedOut.text, cited: [] as number[] }
          : groundAnswer(guardedOut.text, {
              locale: language,
              passageCount: sources.length,
              passages: promptSources.map((source) => `${source.title}\n${source.text}`).join("\n"),
              passageList: promptSources,
              authority: [formulaPrompt, calcAndStats].filter(Boolean).join("\n"),
              stated,
            });
        const answer = grounded.text;
        const cited = new Set(grounded.cited);
        await budget?.finish().catch(() => undefined);
        await reservation.finish({ tokens: inputTokens + outputTokens, costMicro: costMicro(model, inputTokens, outputTokens) }).catch(() => undefined);
        await logRequest({
          actor,
          slot,
          fallback: slot !== preferred,
          status: guardedOut.replaced ? "guard_output" : "ok",
          inputTokens,
          outputTokens,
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
          truncated: !guardedOut.replaced && (answerWasCut(finishReason) || guardedOut.clipped),
          formula: formulaCard,
          stats,
          question: guarded.text,
          language,
          coa,
          remainingRequests: reservation.remainingAfter,
          sources: sources.flatMap((source, index) => {
            const n = index + 1;
            if (!cited.has(n)) return [];
            return [{ title: citeTitle(source, language), href: localeHref(input.locale, source.href ?? source.path), kind: source.kind, n }];
          }),
        };
      } catch (error) {
        lastError = error instanceof ProviderError ? error.message : "network";
        if (messages !== textMessages && clientError(error)) continue;
        break;
      }
    }
  }

  await budget?.finish(true).catch(() => undefined);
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
