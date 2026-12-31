import { account } from "@/content/account";
import { hasLocale, type Locale } from "@/i18n/config";
import { issueRegistrationCode, normalizeEmail } from "@/lib/account-email";
import { databaseConfigured, db } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { logMail } from "@/lib/mail-log";
import { allow, clientIp } from "@/lib/rate-limit";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  if (!databaseConfigured()) return mobileJson(request, { ok: false, code: "unavailable" }, 503);
  let body: { email?: unknown; locale?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return mobileJson(request, { ok: false, code: "email" }, 400);
  }
  const mail = typeof body.email === "string" ? normalizeEmail(body.email) : null;
  if (!mail) return mobileJson(request, { ok: false, code: "email" }, 400);
  if (!mailConfigured()) return mobileJson(request, { ok: false, code: "emailUnavailable" }, 503);
  const ip = clientIp(request.headers);
  if (!allow(`signup-code:ip:${ip}`, 5, 15 * 60_000) || !allow(`signup-code:email:${mail}`, 3, 60 * 60_000)) {
    return mobileJson(request, { ok: false, code: "tooMany" }, 429);
  }
  const pool = await db();
  const existing = await pool.query("select 1 from users where lower(btrim(email)) = $1 limit 1", [mail]);
  if (existing.rows.length) return mobileJson(request, { ok: true });
  const code = await issueRegistrationCode(pool, mail);
  if (!code) return mobileJson(request, { ok: false, code: "tooMany" }, 429);
  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const m = account.auth.emailVerification;
  try {
    await sendMail({
      to: mail,
      subject: m.subject[locale],
      text: `${m.body[locale]}\n\n${code}\n\n${m.ignore[locale]}`,
      html: `<div dir="${locale === "fa" ? "rtl" : "ltr"}" style="font-family:Tahoma,Arial,sans-serif;line-height:2"><p>${m.body[locale]}</p><p dir="ltr" style="font-weight:bold">${code}</p><p>${m.ignore[locale]}</p></div>`,
    });
    await logMail({ kind: "verify", recipient: mail, ok: true, detail: "sent" });
  } catch {
    await logMail({ kind: "verify", recipient: mail, ok: false, detail: "sendFailed" });
    return mobileJson(request, { ok: false, code: "emailUnavailable" }, 503);
  }
  return mobileJson(request, { ok: true });
}
