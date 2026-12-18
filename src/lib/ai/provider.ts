import { embedConfig } from "./config";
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

export async function completeChat(model: ModelConfig, messages: OutboundMessage[], maxTokens: number, temperature: number, timeoutMs: number): Promise<Completion> {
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
