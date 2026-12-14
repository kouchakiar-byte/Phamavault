import type { AiLimits, EmbedConfig, ModelConfig, PublicAiStatus, Slot } from "./types";

/**
 * Server-only configuration. A slot is usable only when base URL, key and model id
 * are all set. Nothing here is safe to send to the browser except `publicAiStatus`.
 */

const SLOT_NUMBER: Record<Slot, 1 | 2 | 3> = { model1: 1, model2: 2, model3: 3 };

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function floatEnv(name: string): number | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 10_000) return null;
  return n;
}

/** Accepts a chat-completions URL or the API root. Returns null for non-http(s) values. */
export function normalizeBaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  let path = url.pathname.replace(/\/+$/, "");
  path = path.replace(/\/chat\/completions$/i, "").replace(/\/embeddings$/i, "");
  return `${url.origin}${path}`;
}

function cleanSecret(raw: string | undefined): string | null {
  const value = raw?.trim() ?? "";
  if (!value || value.length > 500 || /[\r\n]/.test(value)) return null;
  return value;
}

function cleanModelId(raw: string | undefined): string | null {
  const value = raw?.trim() ?? "";
  if (!value || value.length > 200 || /\s/.test(value)) return null;
  return value;
}

export function modelConfig(slot: Slot): ModelConfig | null {
  const n = SLOT_NUMBER[slot];
  const baseUrl = normalizeBaseUrl(process.env[`PV_AI_MODEL${n}_BASE_URL`] ?? "");
  const apiKey = cleanSecret(process.env[`PV_AI_MODEL${n}_API_KEY`]);
  const model = cleanModelId(process.env[`PV_AI_MODEL${n}_MODEL`]);
  if (!baseUrl || !apiKey || !model) return null;
  return {
    slot,
    baseUrl,
    apiKey,
    model,
    inputUsdPerMtok: floatEnv(`PV_AI_MODEL${n}_INPUT_USD_PER_MTOK`),
    outputUsdPerMtok: floatEnv(`PV_AI_MODEL${n}_OUTPUT_USD_PER_MTOK`),
  };
}

export function configuredModels(): ModelConfig[] {
  return (["model1", "model2", "model3"] as const).flatMap((slot) => {
    const model = modelConfig(slot);
    return model ? [model] : [];
  });
}

export function embedConfig(): EmbedConfig | null {
  const baseUrl = normalizeBaseUrl(process.env.PV_AI_EMBED_BASE_URL ?? "");
  const apiKey = cleanSecret(process.env.PV_AI_EMBED_API_KEY);
  const model = cleanModelId(process.env.PV_AI_EMBED_MODEL);
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl, apiKey, model };
}

export function aiLimits(): AiLimits {
  const usd = intEnv("PV_AI_DAILY_USD", 2, 0, 100);
  return {
    dailyRequests: intEnv("PV_AI_DAILY_REQUESTS", 40, 1, 500),
    dailyTokens: intEnv("PV_AI_DAILY_TOKENS", 120_000, 1_000, 2_000_000),
    dailyUsdMicro: usd * 1_000_000,
    rpm: intEnv("PV_AI_RPM", 8, 1, 60),
    requireAccount: !/^(off|false|0)$/i.test(process.env.PV_AI_REQUIRE_ACCOUNT?.trim() || "on"),
  };
}

export function pricesConfigured(models: ModelConfig[] = configuredModels()): boolean {
  return models.some((model) => model.inputUsdPerMtok != null || model.outputUsdPerMtok != null);
}

/** Booleans only. Model ids, keys and base URLs stay on the server. */
export function publicAiStatus(): PublicAiStatus {
  const models = {
    model1: modelConfig("model1") != null,
    model2: modelConfig("model2") != null,
    model3: modelConfig("model3") != null,
  };
  return {
    configured: models.model1 || models.model2 || models.model3,
    requireAccount: aiLimits().requireAccount,
    models,
    embeddings: embedConfig() != null,
  };
}

/** USD micro-dollars for a completed call. Zero when this model has no price configured. */
export function costMicro(model: ModelConfig, inputTokens: number, outputTokens: number): number {
  const input = model.inputUsdPerMtok ?? 0;
  const output = model.outputUsdPerMtok ?? 0;
  if (!input && !output) return 0;
  return Math.round(inputTokens * input + outputTokens * output);
}
