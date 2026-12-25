import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import { publicAiStatus } from "./config.ts";
import { isPersianVoiceLang, joinTranscript, pickPersianVoice, plainSpeechText } from "./speech.ts";
import {
  cloudflareWorkersAccount,
  decodeAudioPayload,
  looksLikeAudio,
  inspectPersianTranscript,
  readTranscript,
  reserveVoiceDay,
  speechTarget,
  transcribeWorkersAi,
  whisperRunUrl,
} from "./voice.ts";
import { MAX_AUDIO_BASE64 } from "./voice-limits.ts";

const ACCOUNT = "0123456789abcdef0123456789abcdef";
const OTHER = "abcdefabcdefabcdefabcdefabcdefab";
const ROOT = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1`;

const KEYS = [
  "PV_AI_MODEL1_BASE_URL",
  "PV_AI_MODEL1_API_KEY",
  "PV_AI_MODEL1_MODEL",
  "PV_AI_MODEL2_BASE_URL",
  "PV_AI_MODEL2_API_KEY",
  "PV_AI_MODEL2_MODEL",
  "PV_AI_MODEL3_BASE_URL",
  "PV_AI_MODEL3_API_KEY",
  "PV_AI_MODEL3_MODEL",
] as const;

function clearModels() {
  for (const key of KEYS) delete process.env[key];
}

function webm(bytes = [0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]): string {
  return Buffer.from(bytes).toString("base64");
}

describe("Workers AI account", () => {
  it("reads the account id from the chat root and ignores other gateways", () => {
    assert.equal(cloudflareWorkersAccount(ROOT), ACCOUNT);
    assert.equal(cloudflareWorkersAccount(`${ROOT}/`), ACCOUNT);
    assert.equal(cloudflareWorkersAccount(`${ROOT}/chat/completions`), null);
    assert.equal(cloudflareWorkersAccount(`https://API.CLOUDFLARE.COM/client/v4/accounts/${ACCOUNT.toUpperCase()}/ai/v1`), ACCOUNT);
    assert.equal(cloudflareWorkersAccount(`http://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1`), null);
    assert.equal(cloudflareWorkersAccount(`https://user:secret@api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1`), null);
    assert.equal(cloudflareWorkersAccount(`https://evil.example/client/v4/accounts/${ACCOUNT}/ai/v1`), null);
    assert.equal(cloudflareWorkersAccount(`https://api.cloudflare.com.evil.example/client/v4/accounts/${ACCOUNT}/ai/v1`), null);
    assert.equal(cloudflareWorkersAccount("https://gateway.example/v1"), null);
    assert.equal(cloudflareWorkersAccount("not a url"), null);
  });

  it("builds the native run URL and keeps the key out of it", () => {
    const url = whisperRunUrl(ACCOUNT);
    assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/@cf/openai/whisper-large-v3-turbo`);
    assert.equal(url.includes("secret"), false);
    assert.throws(() => whisperRunUrl("../etc"), /account/);
  });
});

describe("speech setup", { concurrency: 1 }, () => {
  const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  after(() => {
    for (const key of KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  it("stays unconfigured until a full slot exists", () => {
    clearModels();
    assert.deepEqual(speechTarget(), { ok: false, reason: "unconfigured" });
  });

  it("uses the first Cloudflare slot and hides it from the public status", () => {
    clearModels();
    process.env.PV_AI_MODEL1_BASE_URL = "https://gateway.example/v1/chat/completions";
    process.env.PV_AI_MODEL1_API_KEY = "not-this-key";
    process.env.PV_AI_MODEL1_MODEL = "pharmavault-reasoner";
    process.env.PV_AI_MODEL2_BASE_URL = `${ROOT}/chat/completions`;
    process.env.PV_AI_MODEL2_API_KEY = "cf-key";
    process.env.PV_AI_MODEL2_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
    const target = speechTarget();
    assert.equal(target.ok, true);
    if (!target.ok) return;
    assert.equal(target.accountId, ACCOUNT);
    assert.equal(target.apiKey, "cf-key");
    const status = JSON.stringify(publicAiStatus());
    assert.equal(status.includes("cf-key"), false);
    assert.equal(status.includes("cloudflare"), false);
    assert.equal(status.includes(ACCOUNT), false);
  });

  it("prefers model 1 when it is already Cloudflare", () => {
    clearModels();
    process.env.PV_AI_MODEL1_BASE_URL = ROOT;
    process.env.PV_AI_MODEL1_API_KEY = "first-key";
    process.env.PV_AI_MODEL1_MODEL = "pharmavault";
    process.env.PV_AI_MODEL2_BASE_URL = `https://api.cloudflare.com/client/v4/accounts/${OTHER}/ai/v1`;
    process.env.PV_AI_MODEL2_API_KEY = "second-key";
    process.env.PV_AI_MODEL2_MODEL = "pharmavault";
    const target = speechTarget();
    assert.equal(target.ok && target.accountId, ACCOUNT);
    assert.equal(target.ok && target.apiKey, "first-key");
  });

  it("reports a configured non-Cloudflare gateway as unavailable", () => {
    clearModels();
    process.env.PV_AI_MODEL1_BASE_URL = "https://gateway.example/v1";
    process.env.PV_AI_MODEL1_API_KEY = "test-key";
    process.env.PV_AI_MODEL1_MODEL = "pharmavault";
    assert.deepEqual(speechTarget(), { ok: false, reason: "unavailable" });
  });
});

describe("audio payload", () => {
  it("accepts browser containers and rejects other bytes", () => {
    assert.equal(decodeAudioPayload(webm()).ok, true);
    assert.equal(decodeAudioPayload(`\n${webm()}\n`).ok, true);
    const wav = Buffer.alloc(12);
    wav.write("RIFF", 0);
    wav.write("WAVE", 8);
    assert.equal(decodeAudioPayload(wav.toString("base64")).ok, true);
    const mp4 = Buffer.alloc(12);
    mp4.writeUInt32BE(0x18, 0);
    mp4.write("ftyp", 4);
    assert.equal(looksLikeAudio(mp4), true);
    assert.equal(looksLikeAudio(Buffer.from("OggSrest")), true);
    assert.equal(decodeAudioPayload(Buffer.from("%PDF-1.4").toString("base64")).ok, false);
    assert.equal(decodeAudioPayload(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]).toString("base64")).ok, false);
    assert.equal(decodeAudioPayload("!!!!").ok, false);
    assert.equal(decodeAudioPayload("abc").ok, false);
    assert.equal(decodeAudioPayload("").ok, false);
  });

  it("rejects an oversized recording before treating it as audio", () => {
    const huge = "A".repeat(MAX_AUDIO_BASE64 + 4);
    assert.deepEqual(decodeAudioPayload(huge), { ok: false, reason: "too_large" });
  });
});

describe("transcript parsing", () => {
  it("reads the Workers AI result and ignores a failed payload", () => {
    assert.equal(readTranscript({ success: true, result: { text: "  انحلال کند است  " } }), "  انحلال کند است  ");
    assert.equal(readTranscript({ success: true, result: { text: "  ", segments: [{ text: "سلام" }, { text: "دنیا" }] } }), "سلام دنیا");
    assert.equal(readTranscript({ result: "سلام" }), "سلام");
    assert.equal(readTranscript({ text: "hello" }), "hello");
    assert.equal(readTranscript({ success: true, result: { text: "" } }), "");
    assert.equal(readTranscript({ success: false, result: { text: "hidden" }, errors: [{ message: "no" }] }), null);
    assert.equal(readTranscript(null), null);
    assert.equal(readTranscript({ success: true }), "");
  });
});

describe("Workers AI call", () => {
  const target = { accountId: ACCOUNT, apiKey: "test-key" };

  it("posts base64 audio to the run endpoint and returns only the text", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init: init ?? {} });
      return new Response(JSON.stringify({ success: true, result: { text: "  چرا انحلال کند است؟  " } }), { status: 200 });
    };
    const result = await transcribeWorkersAi(target, "AAAA", 1000, fetchImpl);
    assert.deepEqual(result, { ok: true, text: "چرا انحلال کند است؟" });
    assert.equal(calls[0].url, whisperRunUrl(ACCOUNT));
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer test-key");
    const body = JSON.parse(String(calls[0].init.body)) as { audio?: string; task?: string; language?: string };
    assert.deepEqual(body, { audio: "AAAA", task: "transcribe" });
    const hinted = await transcribeWorkersAi(target, "AAAA", 1000, fetchImpl, "fa");
    assert.equal(hinted.ok, true);
    const hintedBody = JSON.parse(String(calls[1].init.body)) as { language?: string };
    assert.equal(hintedBody.language, "fa");
    assert.equal(calls[0].init.redirect, "error");
    assert.equal(JSON.stringify(result).includes("test-key"), false);
  });

  it("fails closed without echoing the key, the audio or the body", async () => {
    const secret = "super-secret-key";
    const noisy = async () => new Response(JSON.stringify({ success: false, errors: [{ message: secret }] }), { status: 200 });
    const denied = async () => new Response(secret, { status: 401 });
    const exploded: typeof fetch = async () => {
      throw new Error(`Bearer ${secret} audio payload`);
    };
    for (const fetchImpl of [noisy, denied, exploded]) {
      const result = await transcribeWorkersAi({ accountId: ACCOUNT, apiKey: secret }, webm(), 1000, fetchImpl);
      assert.deepEqual(result, { ok: false, reason: "upstream" });
      assert.equal(JSON.stringify(result).includes(secret), false);
    }
    const empty = await transcribeWorkersAi(target, webm(), 1000, async () => new Response(JSON.stringify({ success: true, result: { text: "   " } }), { status: 200 }));
    assert.deepEqual(empty, { ok: false, reason: "empty" });
  });

  it("rejects Latin Finglish when Persian speech was expected", async () => {
    const fetchImpl: typeof fetch = async () => new Response(JSON.stringify({ success: true, result: { text: "chera enhelal kond ast lotfan" } }), { status: 200 });
    const drifted = await transcribeWorkersAi(target, "AAAA", 1000, fetchImpl, "fa");
    assert.deepEqual(drifted, { ok: false, reason: "script" });
    const persian = await transcribeWorkersAi(target, "AAAA", 1000, async () => new Response(JSON.stringify({ success: true, result: { text: "چرا انحلال کند است؟" } }), { status: 200 }), "fa");
    assert.equal(persian.ok, true);
  });
});

describe("Persian-script voice check", () => {
  it("accepts Persian script and English when English was requested", () => {
    assert.deepEqual(inspectPersianTranscript("چرا Dissolution کند است؟", "fa"), { ok: true });
    assert.deepEqual(inspectPersianTranscript("Why is dissolution slow?", "en"), { ok: true });
    assert.deepEqual(inspectPersianTranscript("chera enhelal kond ast", "fa"), { ok: false, reason: "script" });
  });
});

describe("voice day cap", () => {
  it("stops one actor without blocking another", () => {
    const rows = new Map<string, number>();
    assert.equal(reserveVoiceDay("a", 2, rows), true);
    assert.equal(reserveVoiceDay("a", 2, rows), true);
    assert.equal(reserveVoiceDay("a", 2, rows), false);
    assert.equal(reserveVoiceDay("b", 2, rows), true);
  });
});

describe("spoken text", () => {
  it("recognises a Persian voice and ignores other languages", () => {
    assert.equal(isPersianVoiceLang("fa"), true);
    assert.equal(isPersianVoiceLang("fa-IR"), true);
    assert.equal(isPersianVoiceLang(" FA_ir "), true);
    assert.equal(isPersianVoiceLang("en-US"), false);
    assert.equal(isPersianVoiceLang("fas"), false);
    assert.equal(isPersianVoiceLang(""), false);
    assert.equal(pickPersianVoice([{ lang: "en-US" }, { lang: "fa-IR" }])?.lang, "fa-IR");
    assert.equal(pickPersianVoice([{ lang: "en-US" }]), null);
  });

  it("keeps a transcript in the box for the user to edit", () => {
    assert.equal(joinTranscript("", "  انحلال کند است  "), "انحلال کند است");
    assert.equal(joinTranscript("چرا ", "Binder زیاد است"), "چرا Binder زیاد است");
    assert.equal(joinTranscript("پرسش", "   "), "پرسش");
  });

  it("reads the words of an answer without markdown", () => {
    assert.equal(plainSpeechText("**Binder** در `Wet granulation`\n- کند می‌کند"), "Binder در Wet granulation کند می‌کند");
    assert.equal(plainSpeechText("## محدوده\n| جزء | mg |\n| --- | --- |\n| API | 400 |"), "محدوده جزء mg API 400");
  });

  it("does not name a speech vendor in the pages a visitor sees", () => {
    const files = ["../../content/ai.ts", "../../components/ai-chat.tsx", "./speech.ts", "./voice-limits.ts", "../../app/api/ai/transcribe/route.ts"];
    const blob = files.map((file) => readFileSync(new URL(file, import.meta.url), "utf8")).join("\n");
    assert.equal(/\b(cloudflare|whisper|deepgram|aura|openai)\b/i.test(blob), false);
  });
});
