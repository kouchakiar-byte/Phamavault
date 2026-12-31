import { headers } from "next/headers";
import { supportCopy } from "@/content/support";
import { hasLocale, type Locale } from "@/i18n/config";
import { publicAiStatus } from "@/lib/ai/config";
import { answerSupport, parseSupportBody } from "@/lib/ai/support";
import { clientIp } from "@/lib/rate-limit";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200) {
  return Response.json(body, { ...noStore, status });
}

const STATUS: Record<string, number> = {
  unconfigured: 503,
  quota: 429,
  rate: 429,
  guard: 200,
  upstream: 502,
  bad_request: 400,
};

/** Whether PharmaVault AI can answer support questions. Booleans only. */
export async function GET() {
  await headers();
  return json(publicAiStatus());
}

export async function POST(request: Request) {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== host) return json({ ok: false, code: "bad_request", message: supportCopy.badRequest.fa }, 403);
    } catch {
      return json({ ok: false, code: "bad_request", message: supportCopy.badRequest.fa }, 403);
    }
  }

  let body: { locale?: unknown; messages?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 40_000) return json({ ok: false, code: "bad_request", message: supportCopy.badRequest.fa }, 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: supportCopy.badRequest.fa }, 400);
  }

  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const parsed = parseSupportBody(body, locale);
  if (!parsed.messages) return json({ ok: false, code: "bad_request", message: supportCopy.badRequest[locale] }, 400);

  const result = await answerSupport({
    locale: parsed.locale,
    messages: parsed.messages,
    ip: clientIp(request.headers),
  }).catch((error: unknown) => {
    console.error("support", error instanceof Error ? error.name : "error");
    return {
      ok: false as const,
      code: "upstream" as const,
      message: supportCopy.upstream[parsed.locale],
      language: parsed.locale,
      contact: { page: `/${parsed.locale}/contact`, email: "", phones: [] as string[], hours: "", address: null },
    };
  });

  if (!result.ok) return json(result, STATUS[result.code] ?? 500);
  return json(result);
}
