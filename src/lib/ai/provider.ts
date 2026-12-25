import { db } from "@/lib/db";
import { tehranDay } from "./quota-rules";
import { aiLimits, embedConfig } from "./config";
import {
  getPassageEmbedding,
  getQueryEmbedding,
  missingEmbeddings,
  setPassageEmbedding,
  setQueryEmbedding,
} from "./embed-cache";
import type { EmbedConfig, ModelConfig, OutboundMessage } from "./types";

export { answerWasCut } from "./finish.ts";

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

type Completion = { text: string; inputTokens: number; outputTokens: number; finishReason: string | null };

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function readText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const choices = (data as { choices?: unknown }).choices;
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  if (!choice || typeof choice !== "object") return "";
  const message = (choice as { message?: { content?: unknown }; text?: unknown }).message;
  const content = message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string" ? (part as { text: string }).text : "")).join("");
  }
  const text = (choice as { text?: unknown }).text;
  return typeof text === "string" ? text : "";
}

function readDelta(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const choices = (data as { choices?: unknown }).choices;
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  if (!choice || typeof choice !== "object") return "";
  const delta = (choice as { delta?: { content?: unknown }; text?: unknown }).delta;
  const content = delta?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string" ? (part as { text: string }).text : "")).join("");
  }
  const text = (choice as { text?: unknown }).text;
  return typeof text === "string" ? text : "";
}

function readFinish(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const choices = (data as { choices?: unknown }).choices;
  const choice = Array.isArray(choices) ? choices[0] : undefined;
  if (!choice || typeof choice !== "object") return null;
  const reason = (choice as { finish_reason?: unknown; finishReason?: unknown }).finish_reason ?? (choice as { finishReason?: unknown }).finishReason;
  return typeof reason === "string" ? reason : null;
}

function readUsage(data: unknown, fallbackIn: number, fallbackOut: number): { inputTokens: number; outputTokens: number } {
  const usage = data && typeof data === "object" ? (data as { usage?: Record<string, unknown> }).usage : undefined;
  const input = num(usage?.prompt_tokens) ?? num(usage?.input_tokens);
  const output = num(usage?.completion_tokens) ?? num(usage?.output_tokens);
  return { inputTokens: input ?? fallbackIn, outputTokens: output ?? fallbackOut };
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function messageText(messages: OutboundMessage[]): string {
  return messages
    .map((message) => (typeof message.content === "string" ? message.content : message.content.map((part) => (part.type === "text" ? part.text : "")).join("")))
    .join("\n");
}

// Provider calls, not user requests, are the billable unit. One shared row
// serializes all workers, retries, continuations, and embedding requests.
const SITE = "budget:site:v1";
const denied = () => new ProviderError("site_budget", 429);

const priceOf = (input: number, output: number, inputRate: number, outputRate: number) => Math.ceil(input * inputRate + output * outputRate);

async function seedSite(day: string) {
  const pool = await db();
  await pool.query(
    `insert into ai_usage (actor, day, cost_micro)
     select $1, $2, coalesce(sum(cost_micro), 0) from ai_usage
     where day = $2 and actor <> $1
     on conflict (actor, day) do nothing`,
    [SITE, day],
  );
  return pool;
}

async function reserveSite(input: number, output: number, inputRate: number, outputRate: number) {
  const cap = Math.min(2_000_000, aiLimits().dailyUsdMicro);
  const hold = priceOf(input, output, inputRate, outputRate);
  if (!Number.isSafeInteger(hold) || hold <= 0 || hold > cap) throw denied();
  const day = tehranDay();
  const pool = await seedSite(day);
  const result = await pool.query(
    `update ai_usage set cost_micro = cost_micro + $3::bigint
     where actor = $1 and day = $2 and cost_micro + $3::bigint <= $4::bigint`,
    [SITE, day, hold, cap],
  );
  if (result.rowCount !== 1) throw denied();
  return async (data: unknown) => {
    const { inputTokens, outputTokens } = readUsage(data, -1, output ? -1 : 0);
    if (!Number.isSafeInteger(inputTokens) || inputTokens <= 0 ||
        !Number.isSafeInteger(outputTokens) || outputTokens < 0) return;
    const delta = priceOf(inputTokens, outputTokens, inputRate, outputRate) - hold;
    if (!delta) return;
    await pool.query(
      "update ai_usage set cost_micro = cost_micro + $3::bigint where actor = $1 and day = $2",
      [SITE, day, delta],
    ).catch(() => console.error("AI budget settlement failed"));
  };
}

/**
 * One reservation for a whole user request. Embedding, draft and review record
 * their usage in memory; the shared daily row is settled once at the end.
 */
export type SiteBudget = {
  charge: (hold: number) => void;
  note: (actual: number | null) => void;
  finish: (keepHold?: boolean) => Promise<void>;
};

export async function openSiteBudget(holdMicro: number): Promise<SiteBudget> {
  const cap = Math.min(2_000_000, aiLimits().dailyUsdMicro);
  const hold = Math.max(0, Math.ceil(holdMicro));
  if (!Number.isSafeInteger(hold) || hold <= 0 || hold > cap) throw denied();
  const day = tehranDay();
  const pool = await seedSite(day);
  const result = await pool.query(
    `update ai_usage set cost_micro = cost_micro + $3::bigint
     where actor = $1 and day = $2 and cost_micro + $3::bigint <= $4::bigint`,
    [SITE, day, hold, cap],
  );
  if (result.rowCount !== 1) throw denied();
  let actual = 0;
  let closed = false;
  return {
    charge() {
      // The opening hold already covers the planned calls.
    },
    note(spent) {
      if (spent == null || !Number.isSafeInteger(spent) || spent < 0) return;
      actual += spent;
    },
    finish: async (keepHold = false) => {
      if (closed) return;
      closed = true;
      if (keepHold) return;
      const delta = actual - hold;
      if (!delta) return;
      await pool.query(
        "update ai_usage set cost_micro = greatest(cost_micro + $3::bigint, 0) where actor = $1 and day = $2",
        [SITE, day, delta],
      ).catch(() => console.error("AI budget settlement failed"));
    },
  };
}

export function chatHold(model: ModelConfig, messages: OutboundMessage[], maxTokens: number): number {
  const ir = model.inputUsdPerMtok;
  const orate = model.outputUsdPerMtok;
  if (!ir || !orate || !Number.isSafeInteger(maxTokens) || maxTokens <= 0) throw denied();
  const bound = Buffer.byteLength(JSON.stringify(messages)) + 1024 + 64 * messages.length;
  return priceOf(bound, maxTokens, ir, orate);
}

export function embedHold(inputs: string[]): number {
  const bound = Buffer.byteLength(JSON.stringify(inputs)) + 64 * inputs.length + 64;
  return priceOf(bound, 0, 0.163, 0);
}

function noteUsage(budget: SiteBudget | undefined, data: unknown, fallbackIn: number, fallbackOut: number, inputRate: number, outputRate: number, hold: number) {
  if (!budget) return;
  const { inputTokens, outputTokens } = readUsage(data, fallbackIn, fallbackOut);
  if (!Number.isSafeInteger(inputTokens) || inputTokens <= 0 || !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    budget.note(hold);
    return;
  }
  budget.note(priceOf(inputTokens, outputTokens, inputRate, outputRate));
}

async function postChat(
  model: ModelConfig,
  messages: OutboundMessage[],
  maxTokens: number,
  temperature: number,
  timeoutMs: number,
  stream: boolean,
): Promise<{ res: Response; stop: () => void }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const stop = () => clearTimeout(timer);
  try {
    const res = await fetch(`${model.baseUrl}/chat/completions`, {
      method: "POST",
      redirect: "error",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${model.apiKey}`,
        "User-Agent": "PharmaVault/1.0",
      },
      body: JSON.stringify({ model: model.model, messages, temperature, max_tokens: maxTokens, stream }),
    });
    return { res, stop };
  } catch (error) {
    stop();
    if (error instanceof Error && error.name === "AbortError") throw new ProviderError("timeout", null);
    throw new ProviderError("network", null);
  }
}

export async function completeChat(
  model: ModelConfig,
  messages: OutboundMessage[],
  maxTokens: number,
  temperature: number,
  timeoutMs: number,
  budget?: SiteBudget,
): Promise<Completion> {
  const ir = model.inputUsdPerMtok;
  const orate = model.outputUsdPerMtok;
  if (!ir || !orate || !Number.isSafeInteger(maxTokens) || maxTokens <= 0) throw denied();
  const bound = Buffer.byteLength(JSON.stringify(messages)) + 1024 + 64 * messages.length;
  const hold = priceOf(bound, maxTokens, ir, orate);
  const settle = budget ? null : await reserveSite(bound, maxTokens, ir, orate).catch(() => { throw denied(); });
  let stop = () => undefined as void;
  try {
    const posted = await postChat(model, messages, maxTokens, temperature, timeoutMs, false);
    stop = posted.stop;
    const res = posted.res;
    const raw = await res.text();
    if (!res.ok) throw new ProviderError(`http_${res.status}`, res.status);
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new ProviderError("bad_response", res.status);
    }
    if (settle) await settle(data);
    else noteUsage(budget, data, estimateTokens(messageText(messages)), maxTokens, ir, orate, hold);
    const text = readText(data).trim();
    if (!text) throw new ProviderError("empty", res.status);
    const usage = readUsage(data, estimateTokens(messageText(messages)), estimateTokens(text));
    return { text, ...usage, finishReason: readFinish(data) };
  } catch (error) {
    if (budget) budget.note(hold);
    if (error instanceof ProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new ProviderError("timeout", null);
    throw new ProviderError("network", null);
  } finally {
    stop();
  }
}

/** Streams chat tokens when the gateway supports SSE; otherwise falls back to a full completion. */
export async function streamChat(
  model: ModelConfig,
  messages: OutboundMessage[],
  maxTokens: number,
  temperature: number,
  timeoutMs: number,
  onDelta: (text: string) => void,
  budget?: SiteBudget,
): Promise<Completion> {
  const ir = model.inputUsdPerMtok;
  const orate = model.outputUsdPerMtok;
  if (!ir || !orate || !Number.isSafeInteger(maxTokens) || maxTokens <= 0) throw denied();
  const bound = Buffer.byteLength(JSON.stringify(messages)) + 1024 + 64 * messages.length;
  const hold = priceOf(bound, maxTokens, ir, orate);
  const settle = budget ? null : await reserveSite(bound, maxTokens, ir, orate).catch(() => { throw denied(); });
  let stop = () => undefined as void;
  try {
    const posted = await postChat(model, messages, maxTokens, temperature, timeoutMs, true);
    stop = posted.stop;
    const res = posted.res;
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok) throw new ProviderError(`http_${res.status}`, res.status);
    if (!type.includes("text/event-stream") || !res.body) {
      const raw = await res.text();
      let data: unknown;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new ProviderError("bad_response", res.status);
      }
      if (settle) await settle(data);
      else noteUsage(budget, data, estimateTokens(messageText(messages)), maxTokens, ir, orate, hold);
      const text = readText(data).trim();
      if (!text) throw new ProviderError("empty", res.status);
      onDelta(text);
      const usage = readUsage(data, estimateTokens(messageText(messages)), estimateTokens(text));
      return { text, ...usage, finishReason: readFinish(data) };
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    let finishReason: string | null = null;
    let usageData: unknown = null;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n");
      buffer = parts.pop() ?? "";
      for (const line of parts) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        let data: unknown;
        try {
          data = JSON.parse(payload);
        } catch {
          continue;
        }
        usageData = data;
        const piece = readDelta(data);
        if (piece) {
          text += piece;
          onDelta(piece);
        }
        finishReason = readFinish(data) ?? finishReason;
      }
    }
    const assembled = text.trim();
    if (!assembled) throw new ProviderError("empty", res.status);
    if (settle) await settle(usageData);
    else noteUsage(budget, usageData, estimateTokens(messageText(messages)), estimateTokens(assembled), ir, orate, hold);
    const usage = readUsage(usageData, estimateTokens(messageText(messages)), estimateTokens(assembled));
    return { text: assembled, ...usage, finishReason };
  } catch (error) {
    if (budget) budget.note(hold);
    if (error instanceof ProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new ProviderError("timeout", null);
    throw new ProviderError("network", null);
  } finally {
    stop();
  }
}

export async function embedTexts(cfg: EmbedConfig, inputs: string[], budget?: SiteBudget): Promise<number[][] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    // Liara text-embedding-3-large: $0.13/M plus 25% fee, rounded up.
    if (cfg.model !== "openai/text-embedding-3-large") return null;
    const bound = Buffer.byteLength(JSON.stringify(inputs)) + 64 * inputs.length + 64;
    const hold = priceOf(bound, 0, 0.163, 0);
    const settle = budget ? null : await reserveSite(bound, 0, 0.163, 0);
    const res = await fetch(`${cfg.baseUrl}/embeddings`, {
      method: "POST",
      redirect: "error",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
        "User-Agent": "PharmaVault/1.0",
      },
      body: JSON.stringify({ model: cfg.model, input: inputs }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: { index?: number; embedding?: unknown }[] };
    if (settle) await settle(data);
    else noteUsage(budget, data, estimateTokens(inputs.join("\n")), 0, 0.163, 0, hold);
    if (!Array.isArray(data.data)) return null;
    const vectors: number[][] = [];
    for (const row of [...data.data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
      if (!Array.isArray(row.embedding) || row.embedding.some((n) => typeof n !== "number")) return null;
      vectors.push(row.embedding as number[]);
    }
    return vectors.length === inputs.length ? vectors : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

const EMBED_SLICE = 500;

export function passageEmbedText(hit: { text: string }): string {
  return hit.text.slice(0, EMBED_SLICE);
}

export function queryEmbedText(query: string): string {
  return query.slice(0, EMBED_SLICE);
}

/** Re-ranks lexical hits when an embeddings endpoint is configured. Failure keeps the lexical order. */
export async function rerankLexical<T extends { score: number; text: string }>(query: string, hits: T[], budget?: SiteBudget): Promise<T[]> {
  const cfg = embedConfig();
  if (!cfg || hits.length < 2) return hits;
  const q = queryEmbedText(query);
  const passages = hits.map((hit) => passageEmbedText(hit));
  const missing = missingEmbeddings(q, passages);
  const inputs = [...(missing.query ? [q] : []), ...missing.passages];
  if (inputs.length) {
    const vectors = await embedTexts(cfg, inputs, budget);
    if (!vectors) return hits;
    let i = 0;
    if (missing.query) {
      const queryVec = vectors[i++];
      if (queryVec) setQueryEmbedding(q, queryVec);
    }
    for (const text of missing.passages) {
      const vector = vectors[i++];
      if (vector) setPassageEmbedding(text, vector);
    }
  }
  const queryVec = getQueryEmbedding(q);
  if (!queryVec) return hits;
  if (passages.some((text) => !getPassageEmbedding(text)?.length)) return hits;
  const scored = hits.map((hit, index) => ({
    hit,
    cosine: cosine(queryVec, getPassageEmbedding(passages[index] ?? "") ?? []),
  }));
  scored.sort((a, b) => b.cosine - a.cosine || b.hit.score - a.hit.score);
  return scored.map((row) => row.hit);
}

/** Precomputes passage embeddings in the background so later requests only embed the query. */
export async function warmPassageEmbeddings(passages: string[]): Promise<void> {
  const cfg = embedConfig();
  if (!cfg || cfg.model !== "openai/text-embedding-3-large") return;
  const unique = [...new Set(passages.map((text) => text.slice(0, EMBED_SLICE)).filter(Boolean))];
  for (let i = 0; i < unique.length; i += 32) {
    const batch = unique.slice(i, i + 32).filter((text) => getPassageEmbedding(text) == null);
    if (!batch.length) continue;
    const vectors = await embedTexts(cfg, batch);
    if (!vectors) return;
    batch.forEach((text, index) => {
      const vector = vectors[index];
      if (vector) setPassageEmbedding(text, vector);
    });
  }
}
