import { db } from "@/lib/db";
import { tehranDay } from "./quota-rules";
import { aiLimits, embedConfig } from "./config";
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

async function reserveSite(input: number, output: number, inputRate: number, outputRate: number) {
  const cap = Math.min(2_000_000, aiLimits().dailyUsdMicro);
  const price = (i: number, o: number) => Math.ceil(i * inputRate + o * outputRate);
  const hold = price(input, output);
  if (!Number.isSafeInteger(hold) || hold <= 0 || hold > cap) throw denied();
  const pool = await db();
  const day = tehranDay();
  // Seed from pre-upgrade usage once. Never fall back to a per-process counter.
  await pool.query(
    `insert into ai_usage (actor, day, cost_micro)
     select $1, $2, coalesce(sum(cost_micro), 0) from ai_usage
     where day = $2 and actor <> $1
     on conflict (actor, day) do nothing`,
    [SITE, day],
  );
  const result = await pool.query(
    `update ai_usage set cost_micro = cost_micro + $3::bigint
     where actor = $1 and day = $2 and cost_micro + $3::bigint <= $4::bigint`,
    [SITE, day, hold, cap],
  );
  if (result.rowCount !== 1) throw denied();
  // On timeout, ambiguous billing, or missing usage keep the full reservation.
  return async (data: unknown) => {
    const { inputTokens, outputTokens } = readUsage(data, -1, output ? -1 : 0);
    if (!Number.isSafeInteger(inputTokens) || inputTokens <= 0 ||
        !Number.isSafeInteger(outputTokens) || outputTokens < 0) return;
    const delta = price(inputTokens, outputTokens) - hold;
    if (!delta) return;
    await pool.query(
      "update ai_usage set cost_micro = cost_micro + $3::bigint where actor = $1 and day = $2",
      [SITE, day, delta],
    ).catch(() => console.error("AI budget settlement failed"));
  };
}

export async function completeChat(model: ModelConfig, messages: OutboundMessage[], maxTokens: number, temperature: number, timeoutMs: number): Promise<Completion> {
  // Conservative UTF-8 byte allowance including framing and encoded files.
  // Do not start an unpriced request, even when it is a fallback model.
  const ir = model.inputUsdPerMtok;
  const orate = model.outputUsdPerMtok;
  if (!ir || !orate || !Number.isSafeInteger(maxTokens) || maxTokens <= 0) throw denied();
  const bound = Buffer.byteLength(JSON.stringify(messages)) + 1024 + 64 * messages.length;
  const settle = await reserveSite(bound, maxTokens, ir, orate).catch(() => { throw denied(); });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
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
      body: JSON.stringify({ model: model.model, messages, temperature, max_tokens: maxTokens }),
    });
    const raw = await res.text();
    if (!res.ok) throw new ProviderError(`http_${res.status}`, res.status);
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new ProviderError("bad_response", res.status);
    }
    await settle(data);
    const text = readText(data).trim();
    if (!text) throw new ProviderError("empty", res.status);
    const usage = readUsage(data, estimateTokens(messageText(messages)), estimateTokens(text));
    return { text, ...usage, finishReason: readFinish(data) };
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new ProviderError("timeout", null);
    throw new ProviderError("network", null);
  } finally {
    clearTimeout(timer);
  }
}

export async function embedTexts(cfg: EmbedConfig, inputs: string[]): Promise<number[][] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    // Liara text-embedding-3-large: $0.13/M plus 25% fee, rounded up.
    if (cfg.model !== "openai/text-embedding-3-large") return null;
    const bound = Buffer.byteLength(JSON.stringify(inputs)) + 64 * inputs.length + 64;
    const settle = await reserveSite(bound, 0, 0.163, 0);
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
    await settle(data);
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

/** Re-ranks lexical hits when an embeddings endpoint is configured. Failure keeps the lexical order. */
export async function rerankLexical<T extends { score: number; text: string }>(query: string, hits: T[]): Promise<T[]> {
  const cfg = embedConfig();
  if (!cfg || hits.length < 2) return hits;
  const inputs = [query.slice(0, 500), ...hits.map((hit) => hit.text.slice(0, 500))];
  const vectors = await embedTexts(cfg, inputs);
  const queryVec = vectors?.[0];
  if (!vectors || !queryVec) return hits;
  const scored = hits.map((hit, i) => ({ hit, cosine: cosine(queryVec, vectors[i + 1] ?? []) }));
  scored.sort((a, b) => b.cosine - a.cosine || b.hit.score - a.hit.score);
  return scored.map((row) => row.hit);
}
