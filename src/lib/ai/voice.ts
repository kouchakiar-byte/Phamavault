// `.ts` extensions so `node --test` can load this file. The app bundler accepts them too.
import { configuredModels } from "./config.ts";
import { tehranDay } from "./quota-rules.ts";
import { MAX_AUDIO_BASE64, MAX_AUDIO_BYTES, MAX_TRANSCRIPT_CHARS } from "./voice-limits.ts";

/**
 * Speech-to-text for PharmaVault AI.
 * The account id is taken from a configured chat base URL when that URL is
 * Cloudflare Workers AI (`https://api.cloudflare.com/client/v4/accounts/<id>/ai/v1`).
 * The same API key is used. Audio, transcripts and keys are not logged.
 */

export const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";

const ACCOUNT_PATH = /^\/client\/v4\/accounts\/([a-f0-9]{32})\/ai\/v1\/?$/i;

export type SpeechReady = { ok: true; accountId: string; apiKey: string };
export type SpeechSetup = SpeechReady | { ok: false; reason: "unconfigured" | "unavailable" };

/** Account id when `baseUrl` is the Workers AI chat root. Anything else is null. */
export function cloudflareWorkersAccount(baseUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.hostname !== "api.cloudflare.com") return null;
  const match = url.pathname.match(ACCOUNT_PATH);
  return match ? match[1].toLowerCase() : null;
}

/** First configured chat model whose base URL can call Workers AI. Model 1, then 2, then 3. */
export function speechTarget(): SpeechSetup {
  const models = configuredModels();
  if (models.length === 0) return { ok: false, reason: "unconfigured" };
  for (const model of models) {
    const accountId = cloudflareWorkersAccount(model.baseUrl);
    if (accountId) return { ok: true, accountId, apiKey: model.apiKey };
  }
  return { ok: false, reason: "unavailable" };
}

export function whisperRunUrl(accountId: string): string {
  if (!/^[a-f0-9]{32}$/.test(accountId)) throw new Error("account");
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${WHISPER_MODEL}`;
}

function segmentText(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((part) => (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string" ? (part as { text: string }).text : ""))
    .filter(Boolean)
    .join(" ");
}

/**
 * Transcript from a Workers AI run payload.
 * "" means the model returned no words. null means the payload is not a transcription.
 */
export function readTranscript(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const root = data as { success?: unknown; result?: unknown; text?: unknown };
  if (root.success === false) return null;
  if (typeof root.result === "string") return root.result;
  const result = root.result && typeof root.result === "object" ? (root.result as { text?: unknown; segments?: unknown }) : null;
  if (typeof result?.text === "string" && result.text.trim()) return result.text;
  const fromSegments = result ? segmentText(result.segments) : "";
  if (fromSegments.trim()) return fromSegments;
  if (typeof result?.text === "string") return result.text;
  if (typeof root.text === "string") return root.text;
  if (root.success === true) return "";
  return null;
}

/** Accept the containers a browser MediaRecorder actually produces. */
export function looksLikeAudio(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true;
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) return true;
  if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) return true;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return true;
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return true;
  }
  return bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

export function decodeAudioPayload(data: string): { ok: true; bytes: Uint8Array } | { ok: false; reason: "invalid" | "too_large" } {
  if (!data) return { ok: false, reason: "invalid" };
  const cleaned = data.replace(/\s/g, "");
  if (cleaned.length > MAX_AUDIO_BASE64) return { ok: false, reason: "too_large" };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) return { ok: false, reason: "invalid" };
  const bytes = Buffer.from(cleaned, "base64");
  if (bytes.length === 0 || bytes.length > MAX_AUDIO_BYTES) return { ok: false, reason: bytes.length > MAX_AUDIO_BYTES ? "too_large" : "invalid" };
  if (!looksLikeAudio(bytes)) return { ok: false, reason: "invalid" };
  return { ok: true, bytes };
}

/** In-memory daily cap for transcription. Separate from the chat quota. Pass `rows` in tests. */
export function reserveVoiceDay(actor: string, max: number, rows?: Map<string, number>): boolean {
  const bucket = rows ?? voiceRows();
  const used = bucket.get(actor) ?? 0;
  if (used >= max) return false;
  bucket.set(actor, used + 1);
  return true;
}

function voiceRows(): Map<string, number> {
  const day = tehranDay();
  const g = globalThis as { pvAiVoice?: { day: string; rows: Map<string, number> } };
  if (!g.pvAiVoice || g.pvAiVoice.day !== day) g.pvAiVoice = { day, rows: new Map() };
  return g.pvAiVoice.rows;
}

export type TranscribeResult = { ok: true; text: string } | { ok: false; reason: "upstream" | "empty" | "script" };

const FINGLISH =
  /\b(chera|chetori|mikham|mikhad|hast|nist|baraye|ghors|doro|konid|konam|bede|lotfan|salam|mamnoon|merci|chiye|chie|koja|cheraa)\b/i;

/**
 * Persian speech should come back in Persian script. Latin-only Finglish is drift.
 * English technical terms mixed into a Persian sentence are kept.
 */
export function inspectPersianTranscript(text: string, expected?: "fa" | "en"): { ok: true } | { ok: false; reason: "script" } {
  if (expected === "en") return { ok: true };
  const persian = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (expected !== "fa" && persian === 0) return { ok: true };
  if (persian >= 3) return { ok: true };
  if (latin >= 8 && persian === 0) return { ok: false, reason: "script" };
  if (FINGLISH.test(text) && persian < 3) return { ok: false, reason: "script" };
  return { ok: true };
}

/** Calls the Workers AI run endpoint. Failures carry no audio, transcript or key. */
export async function transcribeWorkersAi(
  target: { accountId: string; apiKey: string },
  audioBase64: string,
  timeoutMs = 45_000,
  fetchImpl: typeof fetch = fetch,
  language?: "fa" | "en",
): Promise<TranscribeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(whisperRunUrl(target.accountId), {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${target.apiKey}`,
        "User-Agent": "PharmaVault/1.0",
      },
      body: JSON.stringify({ audio: audioBase64, task: "transcribe", ...(language ? { language } : {}) }),
    });
    if (!res.ok) {
      console.error("ai-voice", res.status);
      return { ok: false, reason: "upstream" };
    }
    const raw = await res.text();
    if (raw.length > 2_000_000) return { ok: false, reason: "upstream" };
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, reason: "upstream" };
    }
    const text = readTranscript(data);
    if (text == null) return { ok: false, reason: "upstream" };
    const trimmed = text.replace(/\s+/g, " ").trim().slice(0, MAX_TRANSCRIPT_CHARS);
    if (!trimmed) return { ok: false, reason: "empty" };
    const script = inspectPersianTranscript(trimmed, language);
    if (!script.ok) return { ok: false, reason: "script" };
    return { ok: true, text: trimmed };
  } catch (error) {
    console.error("ai-voice", error instanceof Error ? error.name : "error");
    return { ok: false, reason: "upstream" };
  } finally {
    clearTimeout(timer);
  }
}
