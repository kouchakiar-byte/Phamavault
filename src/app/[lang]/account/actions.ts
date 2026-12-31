"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { account } from "@/content/account";
import { hasLocale, type Locale } from "@/i18n/config";
import { checkLogin, changeOwnPassword, endSession, getUser, hashPassword, normalizeMobile, startSession, applyPasswordReset } from "@/lib/auth";
import { newPasswordError } from "@/lib/password";
import { databaseConfigured, db, transaction } from "@/lib/db";
import { normalizeEmail, insertUniqueEmailUser, issueRegistrationCode, issueRecoveryLink, resetEmailAccount, recoveryOrigin } from "@/lib/account-email";
import { mailConfigured, sendMail } from "@/lib/mail";
import { logMail } from "@/lib/mail-log";
import { siteOrigin } from "@/lib/site-origin";
import { allow } from "@/lib/rate-limit";
import { createOrder, setAuthority, setStatus } from "@/lib/orders";
import { href } from "@/lib/paths";
import { REF_COOKIE } from "@/lib/ref-cookie";
import { referrerByCode } from "@/lib/referrals";
import { normalizePurchase, checkoutAmount } from "@/lib/pricing";
import { addMember, getSubscription, removeMember } from "@/lib/subscriptions";
import { onlinePaymentEnabled, requestPayment } from "@/lib/zarinpal";

export type FormState = { error?: keyof typeof account.errors; ok?: boolean };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const localeOf = (form: FormData): Locale => {
  const value = text(form, "lang");
  return hasLocale(value) ? value : "fa";
};

/** Only same-site paths in the current language are followed after sign-in. */
function nextPath(locale: Locale, value: string): string {
  return value.startsWith(`/${locale}/`) && !value.startsWith("//") && !value.includes("\\") ? value : href(locale, "account");
}

const ACCOUNT_KINDS = ["individual", "company", "pharmacy"] as const;
type AccountKind = (typeof ACCOUNT_KINDS)[number];

/** Request one expiring proof-of-ownership code, without requiring a completed registration form. */
export async function requestRegistrationCode(_: FormState, form: FormData): Promise<FormState> {
  if (!databaseConfigured()) return { error: "unavailable" };
  const mail = normalizeEmail(text(form, "email"));
  if (!mail) return { error: "email" };
  if (!mailConfigured()) return { error: "emailUnavailable" };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`signup-code:ip:${ip}`, 5, 15 * 60_000) || !allow(`signup-code:email:${mail}`, 3, 60 * 60_000))
    return { error: "tooMany" };
  const pool = await db();
  const existing = await pool.query("select 1 from users where lower(btrim(email)) = $1 limit 1", [mail]);
  // Existing addresses do not get another registration code; the visible response is neutral.
  if (existing.rows.length) return { ok: true };
  const code = await issueRegistrationCode(pool, mail);
  if (!code) return { error: "tooMany" };
  const locale = localeOf(form);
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
    return { error: "emailUnavailable" };
  }
  return { ok: true };
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const name = text(form, "name").slice(0, 120);
  const mobile = normalizeMobile(text(form, "mobile"));
  const mail = normalizeEmail(text(form, "email"));
  const kindValue = text(form, "kind");
  const kind: AccountKind = (ACCOUNT_KINDS as readonly string[]).includes(kindValue) ? (kindValue as AccountKind) : "individual";
  // The company or pharmacy name is required for those accounts; optional for individuals.
  const org = text(form, "org").slice(0, 160) || null;
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "name" };
  if (!mobile) return { error: "mobile" };
  if (!mail) return { error: "email" };
  if (kind !== "individual" && !org) return { error: kind === "company" ? "company" : "pharmacy" };
  const passwordProblem = newPasswordError(password);
  if (passwordProblem) return { error: passwordProblem === "short" ? "password" : "passwordLong" };
  if (password !== String(form.get("passwordRepeat") ?? "")) return { error: "mismatch" };

  if (!mailConfigured()) return { error: "emailUnavailable" };
  const registrationIp = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`signup:ip:${registrationIp}`, 10, 15 * 60_000) || !allow(`signup:email:${mail}`, 10, 15 * 60_000))
    return { error: "tooMany" };

  // Arrived through a colleague's referral link: remember who invited this account.
  const jar = await cookies();
  const referredBy = await referrerByCode(jar.get(REF_COOKIE)?.value).catch(() => null);
  const passwordHash = await hashPassword(password);
  const result = await transaction((client) => insertUniqueEmailUser(client, {
    email: mail, mobile, name, passwordHash, kind, org, referredBy,
    verificationCode: text(form, "emailCode"),
  }));
  if ("error" in result) return result;
  if (referredBy) jar.delete(REF_COOKIE);
  const session = await startSession(result.id, passwordHash);
  if (session !== "ok") return { error: session === "invalid" ? "login" : session };
  redirect(nextPath(locale, text(form, "next")));
}

/** Email-only recovery. A single link proves control of the mailbox; all eligible
 * accounts sharing it are shown privately only after possession is established.
 * Unknown/blocked accounts, SMTP-off and rate-limited addresses get the same public response.
 */
export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`forgot:${ip}`, 5, 15 * 60_000)) return { error: "tooMany" };
  const value = text(form, "email");
  const mail = normalizeEmail(value);
  if (!mail) return { error: "email" };
  if (!allow(`forgot:mail:${mail}`, 5, 60 * 60_000)) return { ok: true };
  const { rows } = await (await db()).query("select 1 from users where not blocked and lower(btrim(email)) = $1 limit 1", [mail]);
  if (!rows.length) {
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "noAccount" });
    return { ok: true };
  }
  if (!mailConfigured()) {
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "smtpOff" });
    return { ok: true };
  }
  const token = await transaction((client) => issueRecoveryLink(client, mail));
  if (!token) return { ok: true };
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
    // Never log token/deep link or return recipient-specific errors.
    await logMail({ kind: "reset", recipient: mail, ok: false, detail: "sendFailed" });
  }
  return { ok: true };
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sets the new password from a reset link, then signs the user in. */
export async function setNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const password = String(form.get("password") ?? "");
  const passwordProblem = newPasswordError(password);
  if (passwordProblem) return { error: passwordProblem === "short" ? "password" : "passwordLong" };
  if (password !== String(form.get("passwordRepeat") ?? "")) return { error: "mismatch" };
  const token = text(form, "token");
  const resetIp = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`reset:ip:${resetIp}`, 12, 15 * 60_000)) return { error: "tooMany" };
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { error: "resetExpired" };
  const selected = text(form, "accountId");
  if (selected && !/^\d{1,19}$/.test(selected)) return { error: "resetExpired" };
  const passwordHash = await hashPassword(password);
  const userId = selected
    ? await transaction((client) => resetEmailAccount(client, token, selected, passwordHash))
    : await applyPasswordReset(token, passwordHash);
  if (!userId) return { error: "resetExpired" };
  const session = await startSession(userId, passwordHash);
  if (session !== "ok") return { error: session === "invalid" ? "resetExpired" : session };
  redirect(href(locale, "account"));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const mobile = normalizeMobile(text(form, "mobile"));
  if (!mobile) return { error: "mobile" };
  const checked = await checkLogin(mobile, String(form.get("password") ?? ""));
  if (checked.result === "blocked") return { error: "blocked" };
  if (checked.result === "locked") return { error: "locked" };
  if (checked.result !== "ok") return { error: "login" };
  const session = await startSession(checked.userId, checked.passwordHash);
  if (session !== "ok") return { error: session === "invalid" ? "login" : session };
  redirect(nextPath(locale, text(form, "next")));
}

export async function logout(form: FormData): Promise<void> {
  await endSession();
  redirect(href(localeOf(form)));
}

/**
 * Changes the signed-in user's password. The user id comes from the session, never from the form.
 * Passwords are not logged and are not returned.
 */
export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const user = await getUser();
  if (!user) redirect(`${href(locale, "account/login")}?next=${encodeURIComponent(href(locale, "account"))}`);

  const current = String(form.get("currentPassword") ?? "");
  const password = String(form.get("password") ?? "");
  const problem = newPasswordError(password);
  if (problem === "short") return { error: "password" };
  if (problem === "long") return { error: "passwordLong" };
  if (password !== String(form.get("passwordRepeat") ?? "")) return { error: "mismatch" };

  try {
    const result = await changeOwnPassword(user.id, current, password);
    if (result === "ok") return { ok: true };
    if (result === "short") return { error: "password" };
    if (result === "long") return { error: "passwordLong" };
    if (result === "locked") return { error: "locked" };
    if (result === "limited") return { error: "tooMany" };
    if (result === "same") return { error: "samePassword" };
    if (result === "none") return { error: "noPassword" };
    if (result === "blocked") return { error: "blocked" };
    return { error: "currentPassword" };
  } catch (error) {
    console.error("password change failed", error instanceof Error ? error.message : "");
    return { error: "unavailable" };
  }
}


export async function buy(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  if (!databaseConfigured()) return { error: "unavailable" };
  const user = await getUser();
  if (!user) {
    // Sign up first, then come back to the last key with the same choices.
    const choice = new URLSearchParams({
      plan: text(form, "plan") || "individual",
      seats: text(form, "seats"),
      months: text(form, "months"),
      ready: "1",
    });
    redirect(`${href(locale, "account/register")}?next=${encodeURIComponent(`${href(locale, "account/buy")}?${choice}`)}`);
  }

  // A renewal repeats the plan of a subscription the buyer owns.
  const renewId = text(form, "renew");
  const renewing = renewId ? await getSubscription(renewId) : null;
  if (renewId && renewing?.ownerId !== user.id) return { error: "purchase" };

  const purchase = normalizePurchase(
    renewing
      ? { plan: renewing.plan, seats: renewing.seats, months: Number(form.get("months")) }
      : {
          plan: text(form, "plan"),
          seats: Number(form.get("seats")),
          months: Number(form.get("months")),
        },
  );
  if (!purchase) return { error: "purchase" };

  const online = onlinePaymentEnabled() && text(form, "method") !== "invoice";
  const amount = checkoutAmount(purchase, user.mobile);
  if (amount === null) return { error: "purchase" };
  const orderId = await createOrder({
    userId: user.id,
    purchase,
    amount,
    method: online ? "online" : "invoice",
    locale,
    renews: renewing?.id ?? null,
  });
  if (!online) redirect(`${href(locale, "account")}?order=invoice`);

  let payUrl: string;
  try {
    const payment = await requestPayment({
      amount,
      description: `PharmaVault #${orderId} · ${purchase.plan} · ${purchase.months}m`,
      callbackUrl: `${await siteOrigin()}/api/pay/callback`,
      mobile: user.mobile,
      orderId,
    });
    await setAuthority(orderId, payment.authority);
    payUrl = payment.payUrl;
  } catch (error) {
    console.error(error);
    await setStatus(orderId, "failed");
    return { error: "gateway" };
  }
  redirect(payUrl);
}

export async function addTeamMember(_: FormState, form: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "unavailable" };
  const mobile = normalizeMobile(text(form, "mobile"));
  if (!mobile) return { error: "mobile" };
  const result = await addMember(text(form, "subscription"), user.id, mobile);
  if (result === "full") return { error: "full" };
  if (result === "denied") return { error: "purchase" };
  refresh();
  return { ok: true };
}

export async function removeTeamMember(form: FormData): Promise<void> {
  const user = await getUser();
  const mobile = normalizeMobile(text(form, "mobile"));
  if (!user || !mobile) return;
  await removeMember(text(form, "subscription"), user.id, mobile);
  refresh();
}
