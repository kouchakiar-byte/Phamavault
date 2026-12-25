import { aiCopy } from "@/content/ai";
import { hasLocale, type Locale } from "@/i18n/config";
import { getUser } from "@/lib/auth";
import { aiLimits } from "@/lib/ai/config";
import { answerDocx, answerXlsx, type ExportCopy } from "@/lib/ai/export";
import type { TableStats } from "@/lib/ai/analyse";
import { detectQuestionLanguage } from "@/lib/ai/language";
import { siteConfig } from "@/content/site";
import type { SourceHit } from "@/lib/ai/types";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200) {
  return Response.json(body, { ...noStore, status });
}

function asStats(value: unknown): TableStats[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 4).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { name?: unknown; rows?: unknown; columns?: unknown };
    if (typeof row.name !== "string" || typeof row.rows !== "number" || !Array.isArray(row.columns)) return [];
    return [{ name: row.name.slice(0, 80), rows: row.rows, columns: row.columns as TableStats["columns"] }];
  });
}

function asSources(value: unknown): SourceHit[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { title?: unknown; href?: unknown; kind?: unknown; n?: unknown };
    if (typeof row.title !== "string" || typeof row.href !== "string") return [];
    return [{ title: row.title.slice(0, 300), href: row.href.slice(0, 300), kind: typeof row.kind === "string" ? row.kind : "page", n: typeof row.n === "number" ? row.n : index + 1 }];
  });
}

/** Builds Word or Excel for an answer after the chat response has already been sent. */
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

  let body: {
    locale?: unknown;
    language?: unknown;
    format?: unknown;
    question?: unknown;
    answer?: unknown;
    sources?: unknown;
    stats?: unknown;
  };
  try {
    const raw = await request.text();
    if (raw.length > 400_000) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  }

  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const question = typeof body.question === "string" ? body.question.slice(0, 8000) : "";
  const answer = typeof body.answer === "string" ? body.answer.slice(0, 24_000) : "";
  const language = body.language === "en" || body.language === "fa" ? body.language : detectQuestionLanguage(question || answer, locale);
  const say = (key: "auth" | "badRequest") => aiCopy[key][language];

  if (!answer) return json({ ok: false, code: "bad_request", message: say("badRequest") }, 400);
  if (body.format !== "docx" && body.format !== "xlsx") return json({ ok: false, code: "bad_request", message: say("badRequest") }, 400);

  const limits = aiLimits();
  const user = await getUser().catch(() => null);
  if (limits.requireAccount && !user) return json({ ok: false, code: "auth", message: say("auth") }, 401);

  const exportCopy: ExportCopy = Object.fromEntries(
    Object.entries(aiCopy.exportCopy).map(([key, value]) => [key, value[language]]),
  ) as ExportCopy;

  if (body.format === "docx") {
    const file = await answerDocx({
      locale: language,
      question,
      answer,
      sources: asSources(body.sources),
      origin: siteConfig.url,
      copy: exportCopy,
    }).catch(() => null);
    if (!file) return json({ ok: false, code: "upstream", message: aiCopy.upstream[language] }, 502);
    return json({ ok: true, file });
  }

  const file = answerXlsx({ locale: language, answer, stats: asStats(body.stats), copy: exportCopy });
  if (!file) return json({ ok: false, code: "bad_request", message: say("badRequest") }, 400);
  return json({ ok: true, file });
}
