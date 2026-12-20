import { headers } from "next/headers";
import { aiCopy } from "@/content/ai";
import { hasLocale, type Locale } from "@/i18n/config";
import { getUser } from "@/lib/auth";
import { publicAiStatus } from "@/lib/ai/config";
import { answerDocx, answerXlsx, type ExportCopy } from "@/lib/ai/export";
import { decodeAttachment } from "@/lib/ai/files";
import { answerQuestion } from "@/lib/ai/handle";
import { siteConfig } from "@/content/site";
import { parseHistory } from "@/lib/ai/history";
import { clientIp } from "@/lib/rate-limit";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200) {
  return Response.json(body, { ...noStore, status });
}

/** Whether PharmaVault AI is configured. Booleans only: no key, no base URL, no model id. */
export async function GET() {
  await headers();
  return json(publicAiStatus());
}

const STATUS: Record<string, number> = {
  unconfigured: 503,
  auth: 401,
  quota: 429,
  rate: 429,
  guard: 200,
  upstream: 502,
  bad_request: 400,
};

export async function POST(request: Request) {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== host) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403);
    } catch {
      return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403);
    }
  }
  const claimed = Number(request.headers.get("content-length") || "0");
  if (claimed > 9_000_000) return json({ ok: false, code: "bad_request", message: aiCopy.badFile.fa }, 413);

  let body: { locale?: unknown; messages?: unknown; attachments?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 9_000_000) return json({ ok: false, code: "bad_request", message: aiCopy.badFile.fa }, 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  }

  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const say = (key: keyof Pick<typeof aiCopy, "unconfigured" | "auth" | "quota" | "rate" | "upstream" | "badRequest" | "badFile" | "patientDose" | "injection">) =>
    aiCopy[key][locale];

  const messages = parseHistory(body.messages);
  if (!messages) return json({ ok: false, code: "bad_request", message: say("badRequest") }, 400);

  const rawFiles = body.attachments == null ? [] : body.attachments;
  if (!Array.isArray(rawFiles) || rawFiles.length > 3) return json({ ok: false, code: "bad_request", message: say("badFile") }, 400);
  const files = [];
  for (const item of rawFiles) {
    if (!item || typeof item !== "object") return json({ ok: false, code: "bad_request", message: say("badFile") }, 400);
    const decoded = decodeAttachment(item as { name?: unknown; mime?: unknown; data?: unknown });
    if (!decoded.ok) return json({ ok: false, code: "bad_request", message: say("badFile") }, 400);
    files.push(decoded.file);
  }

  const user = await getUser().catch(() => null);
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

  if (!result.ok) {
    const message =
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
                    : result.messageKey === "upstream"
                      ? say("upstream")
                      : say("upstream");
    return json({ ok: false, code: result.code, message }, STATUS[result.code] ?? 500);
  }

  // The answer as Word, and as Excel when it has a table or computed statistics.
  const exportCopy: ExportCopy = Object.fromEntries(
    Object.entries(aiCopy.exportCopy).map(([key, value]) => [key, value[locale]]),
  ) as ExportCopy;
  const answerFiles = await Promise.all([
    answerDocx({
      locale,
      question: result.question,
      answer: result.answer,
      sources: result.sources,
      origin: siteConfig.url,
      copy: exportCopy,
    }).catch(() => null),
    Promise.resolve(answerXlsx({ locale, answer: result.answer, stats: result.stats, copy: exportCopy })).catch(() => null),
  ]);

  return json({
    ok: true,
    answer: result.answer,
    slot: result.slot,
    fallback: result.fallback,
    direct: result.direct,
    truncated: result.truncated,
    formula: result.formula,
    sources: result.sources,
    remainingRequests: result.remainingRequests,
    analysedColumns: result.stats.reduce((n, table) => n + table.columns.length, 0),
    files: answerFiles.filter((file) => file != null),
  });
}
