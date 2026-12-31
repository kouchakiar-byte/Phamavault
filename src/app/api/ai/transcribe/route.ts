import { aiCopy } from "@/content/ai";
import { hasLocale, type Locale } from "@/i18n/config";
import { getUser } from "@/lib/auth";
import { aiLimits } from "@/lib/ai/config";
import { actorKey } from "@/lib/ai/quota-rules";
import { decodeAudioPayload, reserveVoiceDay, speechTarget, transcribeWorkersAi } from "@/lib/ai/voice";
import { MAX_TRANSCRIBE_BODY } from "@/lib/ai/voice-limits";
import { allow, clientIp } from "@/lib/rate-limit";
import { allowApiOrigin, mobileCors } from "@/lib/mobile-api";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

const STATUS: Record<string, number> = {
  unconfigured: 503,
  auth: 401,
  quota: 429,
  rate: 429,
  unavailable: 200,
  bad_audio: 400,
  too_large: 413,
  empty: 200,
  script: 200,
  upstream: 502,
  bad_request: 400,
};

function json(body: unknown, status = 200, request?: Request) {
  return Response.json(body, { status, headers: { ...noStore.headers, ...(request ? mobileCors(request) : {}) } });
}

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: mobileCors(request) });
}

type VoiceKey = "unconfigured" | "auth" | "voiceUnavailable" | "voiceRate" | "voiceQuota" | "voiceTooBig" | "voiceBad" | "voiceEmpty" | "voiceScript" | "voiceUpstream" | "badRequest";

/**
 * Turns a short recording into text for the question box.
 * The transcript is returned once and is not stored or logged.
 */
export async function POST(request: Request) {
  if (!allowApiOrigin(request)) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403, request);

  const claimed = Number(request.headers.get("content-length") || "0");
  if (claimed > MAX_TRANSCRIBE_BODY) return json({ ok: false, code: "too_large", message: aiCopy.voiceTooBig.fa }, 413);

  let body: { locale?: unknown; audio?: unknown; language?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > MAX_TRANSCRIBE_BODY) return json({ ok: false, code: "too_large", message: aiCopy.voiceTooBig.fa }, 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  }

  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const language = body.language === "en" || body.language === "fa" ? body.language : undefined;
  const say = (key: VoiceKey) => aiCopy[key][language ?? locale];

  const setup = speechTarget();
  if (!setup.ok) {
    const unconfigured = setup.reason === "unconfigured";
    return json(
      { ok: false, code: unconfigured ? "unconfigured" : "unavailable", message: say(unconfigured ? "unconfigured" : "voiceUnavailable") },
      STATUS[unconfigured ? "unconfigured" : "unavailable"],
    );
  }

  const limits = aiLimits();
  const user = await getUser().catch((error: unknown) => {
    console.error("ai-voice", error instanceof Error ? error.name : "error");
    return null;
  });
  if (limits.requireAccount && !user) return json({ ok: false, code: "auth", message: say("auth") }, STATUS.auth);

  const actor = actorKey(user?.id ?? null, clientIp(request.headers));
  if (!allow(`ai-voice:${actor}`, limits.rpm, 60_000)) return json({ ok: false, code: "rate", message: say("voiceRate") }, STATUS.rate);

  if (typeof body.audio !== "string") return json({ ok: false, code: "bad_audio", message: say("voiceBad") }, STATUS.bad_audio);
  const decoded = decodeAudioPayload(body.audio);
  if (!decoded.ok) {
    const tooLarge = decoded.reason === "too_large";
    return json(
      { ok: false, code: tooLarge ? "too_large" : "bad_audio", message: say(tooLarge ? "voiceTooBig" : "voiceBad") },
      STATUS[tooLarge ? "too_large" : "bad_audio"],
    );
  }

  if (!reserveVoiceDay(actor, limits.dailyRequests)) return json({ ok: false, code: "quota", message: say("voiceQuota") }, STATUS.quota);

  const result = await transcribeWorkersAi(setup, Buffer.from(decoded.bytes).toString("base64"), 45_000, fetch, language);
  if (!result.ok) {
    const empty = result.reason === "empty";
    const script = result.reason === "script";
    const code = empty ? "empty" : script ? "script" : "upstream";
    const key = empty ? "voiceEmpty" : script ? "voiceScript" : "voiceUpstream";
    return json({ ok: false, code, message: say(key) }, STATUS[code]);
  }
  const { detectQuestionLanguage } = await import("@/lib/ai/language");
  return json({ ok: true, text: result.text, language: detectQuestionLanguage(result.text, language ?? locale) });
}
