import { headers } from "next/headers";
import { aiCopy } from "@/content/ai";
import { hasLocale, type Locale } from "@/i18n/config";
import { getUser } from "@/lib/auth";
import { publicAiStatus } from "@/lib/ai/config";
import { decodeAttachment } from "@/lib/ai/files";
import type { Attachment } from "@/lib/ai/types";
import { answerLanguage } from "@/lib/ai/language";
import { answerQuestion, type ChatResult } from "@/lib/ai/handle";
import { parseHistory } from "@/lib/ai/history";
import { clientIp } from "@/lib/rate-limit";
import { allowApiOrigin, mobileCors } from "@/lib/mobile-api";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200, request?: Request) {
  return Response.json(body, { status, headers: { ...noStore.headers, ...(request ? mobileCors(request) : {}) } });
}

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: mobileCors(request) });
}

/** Whether PharmaVault AI is configured. Booleans only: no key, no base URL, no model id. */
export async function GET(request: Request) {
  await headers();
  return json(publicAiStatus(), 200, request);
}

const STATUS: Record<string, number> = {
  unconfigured: 503,
  auth: 401,
  quota: 429,
  rate: 429,
  guard: 200,
  upstream: 502,
  bad_request: 400,
  scanned: 200,
};

type CopyKey = keyof Pick<typeof aiCopy, "unconfigured" | "auth" | "quota" | "rate" | "upstream" | "badRequest" | "badFile" | "patientDose" | "injection" | "scannedPdf">;

function wantsStream(request: Request): boolean {
  return (request.headers.get("accept") ?? "").includes("text/event-stream");
}

function sse(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function successBody(result: Extract<ChatResult, { ok: true }>) {
  return {
    ok: true as const,
    answer: result.answer,
    slot: result.slot,
    fallback: result.fallback,
    direct: result.direct,
    truncated: result.truncated,
    formula: result.formula,
    sources: result.sources,
    remainingRequests: result.remainingRequests,
    analysedColumns: result.stats.reduce((n, table) => n + table.columns.length, 0),
    stats: result.stats,
    question: result.question,
    language: result.language,
    canExport: {
      docx: true,
      xlsx: result.stats.length > 0 || Boolean(result.formula) || /\|.+\|/.test(result.answer),
    },
    coa: result.coa,
  };
}

export async function POST(request: Request) {
  if (!allowApiOrigin(request)) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403, request);
  const claimed = Number(request.headers.get("content-length") || "0");
  if (claimed > 9_000_000) return json({ ok: false, code: "bad_request", message: aiCopy.badFile.fa }, 413, request);

  let body: { locale?: unknown; messages?: unknown; attachments?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 9_000_000) return json({ ok: false, code: "bad_request", message: aiCopy.badFile.fa }, 413, request);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400, request);
  }

  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const messages = parseHistory(body.messages);
  const language = messages ? answerLanguage(messages, locale) : locale;
  const say = (key: CopyKey) => aiCopy[key][language];

  if (!messages) return json({ ok: false, code: "bad_request", message: say("badRequest") }, 400, request);

  const rawFiles = body.attachments == null ? [] : body.attachments;
  if (!Array.isArray(rawFiles) || rawFiles.length > 3) return json({ ok: false, code: "bad_request", message: say("badFile") }, 400, request);
  const files: Attachment[] = [];
  for (const item of rawFiles) {
    if (!item || typeof item !== "object") return json({ ok: false, code: "bad_request", message: say("badFile") }, 400, request);
    const decoded = decodeAttachment(item as { name?: unknown; mime?: unknown; data?: unknown });
    if (!decoded.ok) return json({ ok: false, code: "bad_request", message: say("badFile") }, 400, request);
    files.push(decoded.file);
  }

  const failMessage = (result: Extract<ChatResult, { ok: false }>) =>
    result.messageKey === "patient_dose"
      ? say("patientDose")
      : result.messageKey === "injection"
        ? say("injection")
        : result.messageKey === "bad_request"
          ? say("badRequest")
          : result.messageKey === "unconfigured"
            ? say("unconfigured")
            : result.messageKey === "auth"
              ? say("auth")
              : result.messageKey === "quota"
                ? say("quota")
                : result.messageKey === "rate"
                  ? say("rate")
                  : result.messageKey === "scanned"
                    ? say("scannedPdf")
                    : say("upstream");

  const user = await getUser().catch(() => null);
  const stream = wantsStream(request);

  if (!stream) {
    const result = await answerQuestion({
      locale,
      messages,
      files,
      user,
      ip: clientIp(request.headers),
      patientReplacement: say("patientDose"),
    }).catch((error: unknown) => {
      console.error("ai", error instanceof Error ? error.name : "error");
      return { ok: false as const, code: "upstream" as const, messageKey: "upstream" as const };
    });
    if (!result.ok) return json({ ok: false, code: result.code, message: failMessage(result) }, STATUS[result.code] ?? 500, request);
    return json(successBody(result), 200, request);
  }

  const bodyStream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(sse(event, data));
      try {
        const result = await answerQuestion({
          locale,
          messages,
          files,
          user,
          ip: clientIp(request.headers),
          patientReplacement: say("patientDose"),
          stream: (event) => send(event.type, event),
        });
        if (!result.ok) send("error", { ok: false, code: result.code, message: failMessage(result) });
        else send("done", successBody(result));
      } catch (error) {
        console.error("ai", error instanceof Error ? error.name : "error");
        send("error", { ok: false, code: "upstream", message: say("upstream") });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(bodyStream, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/event-stream; charset=utf-8",
      Connection: "keep-alive",
      ...mobileCors(request),
    },
  });
}
