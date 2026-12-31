import { account } from "@/content/account";
import { hasLocale, type Locale } from "@/i18n/config";
import { issueRecoveryLink, normalizeEmail, recoveryOrigin } from "@/lib/account-email";
import { databaseConfigured, db, transaction } from "@/lib/db";
import { href } from "@/lib/paths";
import { mailConfigured, sendMail } from "@/lib/mail";
import { logMail } from "@/lib/mail-log";
import { allow, clientIp } from "@/lib/rate-limit";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Email-only password reset, matching the website. The public response is always neutral. */
export async function POST(request: Request) {
  if (!databaseConfigured()) return mobileJson(request, { ok: false, code: "unavailable" }, 503);
  let body: { email?: unknown; locale?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return mobileJson(request, { ok: false, code: "email" }, 400);
  }
  const ip = clientIp(request.headers);
  if (!allow(`forgot:${ip}`, 5, 15 * 60_000)) return mobileJson(request, { ok: false, code: "tooMany" }, 429);
  const mail = typeof body.email === "string" ? normalizeEmail(body.email) : null;
  if (!mail) return mobileJson(request, { ok: false, code: "email" }, 400);
  if (!allow(`forgot:mail:${mail}`, 5, 60 * 60_000)) return mobileJson(request, { ok: true });
  const { rows } = await (await db()).query("select 1 from users where not blocked and lower(btrim(email)) = $1 limit 1", [mail]);
  if (!rows.length) {
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "noAccount" });
    return mobileJson(request, { ok: true });
  }
  if (!mailConfigured()) {
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "smtpOff" });
    return mobileJson(request, { ok: true });
  }
  const token = await transaction((client) => issueRecoveryLink(client, mail));
  if (!token) return mobileJson(request, { ok: true });
  const locale: Locale = typeof body.locale === "string" && hasLocale(body.locale) ? body.locale : "fa";
  const link = `${recoveryOrigin()}${href(locale, "account/reset")}?token=${token}`;
  const m = account.reset.mail;
  try {
    await sendMail({
      to: mail,
      subject: m.subject[locale],
      text: `${m.mailboxBody[locale]}\n\n${link}\n\n${m.ignore[locale]}\n\nPharmaVault — https://pharmavault.ir`,
      html: `<div dir="${locale === "fa" ? "rtl" : "ltr"}" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:2">
        <p>${m.mailboxBody[locale]}</p><p><a href="${escapeHtml(link)}" style="display:inline-block;background:#0b1f3a;color:#fff;text-decoration:none;padding:10px 24px;border-radius:10px">${m.button[locale]}</a></p>
        <p>${m.ignore[locale]}</p></div>`,
    });
    await logMail({ kind: "reset", recipient: mail, ok: true, detail: "sent" });
  } catch {
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "sendFailed" });
  }
  return mobileJson(request, { ok: true });
}
