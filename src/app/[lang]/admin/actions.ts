"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { account } from "@/content/account";
import { adminMobile } from "@/lib/account-phone";
import { getUser, hashPassword, normalizeMobile } from "@/lib/auth";
import { db, transaction } from "@/lib/db";
import { normalizeEmail, insertUniqueEmailUser } from "@/lib/account-email";
import { deleteOrder, orderWithBuyer, setStatus } from "@/lib/orders";
import { siteOrigin } from "@/lib/site-origin";
import { invoiceNumber } from "@/lib/invoice";
import { normalizePurchase } from "@/lib/pricing";
import { setRequestHandled } from "@/lib/service-requests";
import { mailConfigured, sendMail } from "@/lib/mail";
import { logMail } from "@/lib/mail-log";
import { decodeMark } from "@/lib/watermark";
import { fromJalali } from "@/lib/rnd/jalali";
import { TEST_PAYMENT_TOMAN, createTestPayment, finishTestPayment, setTestAuthority } from "@/lib/test-payments";
import { onlinePaymentEnabled, requestPayment } from "@/lib/zarinpal";
import { activateOrder, addMemberAsAdmin, extendSubscription, removeMemberAsAdmin, setSubscriptionEnd, grantManually, setRevoked, setSeats } from "@/lib/subscriptions";
import { requestIranDrugSync } from "@/lib/iran-drug-sync";

export type AdminState = { error?: keyof typeof account.errors; ok?: boolean };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const id = (form: FormData) => {
  const value = text(form, "id");
  return /^\d+$/.test(value) ? value : null;
};

/** Every admin action checks the caller again; the page being hidden is not enough. */
async function requireAdmin(): Promise<void> {
  const user = await getUser();
  if (!user?.isAdmin) throw new Error("Forbidden");
}

async function userIdByMobile(value: string): Promise<string | null> {
  const mobile = normalizeMobile(value);
  if (!mobile) return null;
  const { rows } = await (await db()).query<{ id: string }>("select id from users where mobile = $1", [mobile]);
  return rows[0]?.id ?? null;
}

export async function markOrderPaid(form: FormData): Promise<void> {
  await requireAdmin();
  const orderId = id(form);
  if (orderId) await activateOrder(orderId, { note: text(form, "note") || null });
  refresh();
}

export async function cancelOrder(form: FormData): Promise<void> {
  await requireAdmin();
  const orderId = id(form);
  if (orderId) await setStatus(orderId, "cancelled");
  refresh();
}

export async function removeOrder(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const orderId = id(form);
  if (orderId) await deleteOrder(orderId, text(form, "revoke") === "1");
  refresh();
  return { ok: true };
}

/** Adds or takes away days ("dir" = "sub" reduces), from the subscriptions table. */
export async function extend(form: FormData): Promise<void> {
  await requireAdmin();
  const subscriptionId = id(form);
  const days = Math.abs(Math.trunc(Number(form.get("days"))));
  const sign = text(form, "dir") === "sub" ? -1 : 1;
  if (subscriptionId && Number.isFinite(days) && days > 0 && days <= 3660) {
    await extendSubscription(subscriptionId, sign * days);
  }
  refresh();
}

/** Sets the exact last day of a subscription, typed as a Solar Hijri (or Gregorian) date. */
export async function setEnd(form: FormData): Promise<void> {
  await requireAdmin();
  const subscriptionId = id(form);
  const day = fromJalali(text(form, "end"));
  if (subscriptionId && day) await setSubscriptionEnd(subscriptionId, day);
  refresh();
}

/** Admin: adds a registered user to a company's team subscription, within its seats. */
export async function addSubscriptionMember(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const subscriptionId = id(form);
  const mobile = normalizeMobile(text(form, "mobile"));
  if (!subscriptionId || !mobile) return { error: "mobile" };
  if (!(await userIdByMobile(mobile))) return { error: "userNotFound" };
  const result = await addMemberAsAdmin(subscriptionId, mobile);
  if (result === "full") return { error: "full" };
  if (result === "exists") return { error: "memberExists" };
  if (result === "denied") return { error: "purchase" };
  refresh();
  return { ok: true };
}

export async function removeSubscriptionMember(form: FormData): Promise<void> {
  await requireAdmin();
  const subscriptionId = id(form);
  const mobile = normalizeMobile(text(form, "mobile"));
  if (subscriptionId && mobile) await removeMemberAsAdmin(subscriptionId, mobile);
  refresh();
}

export async function changeSeats(form: FormData): Promise<void> {
  await requireAdmin();
  const subscriptionId = id(form);
  const seats = Math.trunc(Number(form.get("seats")));
  if (subscriptionId && seats >= 1 && seats <= 500) await setSeats(subscriptionId, seats);
  refresh();
}

export async function toggleRevoked(form: FormData): Promise<void> {
  await requireAdmin();
  const subscriptionId = id(form);
  if (subscriptionId) await setRevoked(subscriptionId, text(form, "revoked") === "1");
  refresh();
}

export async function toggleRequestHandled(form: FormData): Promise<void> {
  await requireAdmin();
  const requestId = id(form);
  if (requestId) await setRequestHandled(requestId, text(form, "handled") === "1");
  refresh();
}

export async function grant(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const ownerId = await userIdByMobile(text(form, "mobile"));
  if (!ownerId) return { error: "userNotFound" };
  const purchase = normalizePurchase({
    plan: text(form, "plan"),
    seats: Number(form.get("seats")),
    months: Number(form.get("months")),
  });
  if (!purchase) return { error: "purchase" };
  const amount = Math.max(0, Math.trunc(Number(form.get("amount")) || 0));
  await grantManually({ ownerId, ...purchase, amount, note: text(form, "note").slice(0, 300) });
  refresh();
  return { ok: true };
}

export async function resetPassword(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const userId = await userIdByMobile(text(form, "mobile"));
  if (!userId) return { error: "userNotFound" };
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "password" };
  const pool = await db();
  await pool.query("update users set password_hash = $2, failed_logins = 0, locked_until = null, password_changed_at = clock_timestamp() where id = $1", [
    userId,
    await hashPassword(password),
  ]);
  await pool.query("delete from sessions where user_id = $1", [userId]);
  return { ok: true };
}

export type TraceState = { user?: { id: string; name: string; mobile: string }; none?: boolean };

/** Finds the account whose invisible code is in a piece of copied text (see lib/watermark). */
export async function traceCopy(_: TraceState, form: FormData): Promise<TraceState> {
  await requireAdmin();
  const userId = decodeMark(String(form.get("text") ?? ""));
  if (userId === null) return { none: true };
  const { rows } = await (await db()).query<{ id: string; name: string; mobile: string }>("select id, name, mobile from users where id = $1", [userId]);
  return rows[0] ? { user: rows[0] } : { none: true };
}

/** Blocks an account (it can no longer sign in and its sessions end) or lifts the block. Admin accounts cannot be blocked. */
export async function setBlocked(form: FormData): Promise<void> {
  await requireAdmin();
  const userId = id(form);
  if (!userId) return;
  const blocked = text(form, "blocked") === "1";
  const pool = await db();
  const admins = (process.env.ADMIN_MOBILES ?? "").split(/[,\s]+/).map(adminMobile).filter(Boolean);
  await pool.query("update users set blocked = $2 where id = $1 and not (mobile = any($3::text[]))", [userId, blocked, admins]);
  if (blocked) {
    // Lock out the browsers the account is signed in on. Its sessions are kept but no longer sign
    // anyone in (see getUser); a browser that still presents one is locked out on its next visit.
    await pool.query(
      `insert into blocked_devices (gid, user_id)
       select gid, user_id from sessions where user_id = $1 and gid is not null
       on conflict (gid) do nothing`,
      [userId],
    );
  } else {
    await pool.query("delete from blocked_devices where user_id = $1", [userId]);
  }
  refresh();
}

/** Deletes an account that has no subscriptions or orders; anything with a purchase history is blocked instead. */
export async function deleteUser(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const userId = id(form);
  if (!userId) return {};
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>(
    "select (select count(*) from subscriptions where owner_id = $1) + (select count(*) from orders where user_id = $1) as n",
    [userId],
  );
  if (Number(rows[0]?.n) > 0) return { error: "hasRecords" };
  const admins = (process.env.ADMIN_MOBILES ?? "").split(/[,\s]+/).map(adminMobile).filter(Boolean);
  await pool.query("delete from users where id = $1 and not (mobile = any($2::text[]))", [userId, admins]);
  refresh();
  return { ok: true };
}

/** Creates an account by hand, for someone who cannot sign up themselves. */
export async function addUser(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const name = text(form, "name").slice(0, 120);
  const mobile = normalizeMobile(text(form, "mobile"));
  const emailValue = text(form, "email");
  const email = emailValue ? normalizeEmail(emailValue) : null;
  const kindValue = text(form, "kind");
  const kind = ["individual", "company", "pharmacy"].includes(kindValue) ? kindValue : "individual";
  const org = text(form, "org").slice(0, 160) || null;
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "name" };
  if (!mobile) return { error: "mobile" };
  if (emailValue && !email) return { error: "email" };
  if (kind !== "individual" && !org) return { error: kind === "company" ? "company" : "pharmacy" };
  if (password.length < 8) return { error: "password" };
  const passwordHash = await hashPassword(password);
  const result = await transaction((client) => insertUniqueEmailUser(client, { mobile, name, passwordHash, email, kind, org }));
  if ("error" in result) return result;
  refresh();
  return { ok: true };
}

export type MailTestState = { ok?: boolean; error?: string };

/** Sends a test email and shows the SMTP server's answer, so a wrong setting is visible right away. */
export async function testMail(_: MailTestState, form: FormData): Promise<MailTestState> {
  await requireAdmin();
  const to = text(form, "to").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { error: "email" };
  if (!mailConfigured()) {
    await logMail({ kind: "test", recipient: to, ok: false, detail: "smtpOff" });
    return { error: "smtpOff" };
  }
  try {
    await sendMail({
      to,
      subject: "PharmaVault — test email / ایمیل آزمایشی",
      text: "This is a test email from the PharmaVault admin panel.\nاین یک ایمیل آزمایشی از پنل مدیریت PharmaVault است.",
      html: '<div style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:2"><p>This is a test email from the PharmaVault admin panel.</p><p dir="rtl">این یک ایمیل آزمایشی از پنل مدیریت PharmaVault است.</p></div>',
    });
    await logMail({ kind: "test", recipient: to, ok: true, detail: "sent" });
    refresh();
    return { ok: true };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    await logMail({ kind: "test", recipient: to, ok: false, detail });
    refresh();
    return { error: detail };
  }
}

export type InvoiceMailState = { ok?: string; error?: string };

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Emails the buyer a link to the order's pro-forma invoice (they open it signed in). */
export async function sendInvoice(_: InvoiceMailState, form: FormData): Promise<InvoiceMailState> {
  await requireAdmin();
  const order = await orderWithBuyer(text(form, "id"));
  if (!order) return { error: "notFound" };
  const { buyer } = order;
  if (!buyer.email) return { error: "noEmail" };
  if (!mailConfigured()) {
    await logMail({ kind: "invoice", recipient: buyer.email, userId: buyer.userId, ok: false, detail: "smtpOff" });
    return { error: "smtpOff" };
  }
  const m = account.invoice.mail;
  const number = invoiceNumber(order);
  const link = `${await siteOrigin()}/fa/account/invoice?id=${order.id}`;
  try {
    await sendMail({
      to: buyer.email,
      subject: m.subject.fa.replace("{n}", number),
      text: `${m.hello.fa.replace("{name}", buyer.name)}\n\n${m.body.fa}\n${link}\n\n${m.signIn.fa}\n\nPharmaVault — https://pharmavault.ir`,
      html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:2;color:#12233b">
<p>${escapeHtml(m.hello.fa.replace("{name}", buyer.name))}</p><p>${m.body.fa} <b>${escapeHtml(number)}</b></p>
<p><a href="${link}" style="display:inline-block;background:#0b1f3a;color:#fff;text-decoration:none;padding:10px 24px;border-radius:999px;font-weight:bold">${m.button.fa}</a></p>
<p style="color:#5b6b80;font-size:12px">${m.signIn.fa}</p><p style="color:#5b6b80;font-size:12px">PharmaVault · <span dir="ltr">https://pharmavault.ir</span></p></div>`,
    });
    await logMail({ kind: "invoice", recipient: buyer.email, userId: buyer.userId, ok: true, detail: "sent" });
    refresh();
    return { ok: buyer.email };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    await logMail({ kind: "invoice", recipient: buyer.email, userId: buyer.userId, ok: false, detail });
    return { error: detail };
  }
}

export type TestPaymentState = { error?: string };

/**
 * Starts a small real payment through the live gateway, so the admin can check
 * request, return and verify end to end. It creates no order and grants nothing.
 */
export async function startTestPayment(): Promise<TestPaymentState> {
  const user = await getUser();
  if (!user?.isAdmin) throw new Error("Forbidden");
  if (!onlinePaymentEnabled()) return { error: "gatewayOff" };
  const id = await createTestPayment(user.id, TEST_PAYMENT_TOMAN);
  let payUrl: string;
  try {
    const payment = await requestPayment({
      amount: TEST_PAYMENT_TOMAN,
      description: `PharmaVault gateway test #${id}`,
      callbackUrl: `${await siteOrigin()}/api/pay/test-callback`,
      mobile: user.mobile,
      orderId: `test-${id}`,
    });
    await setTestAuthority(id, payment.authority);
    payUrl = payment.payUrl;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    await finishTestPayment(id, { ok: false, detail });
    refresh();
    return { error: detail };
  }
  redirect(payUrl);
}

/** Starts or resumes the Iran FDA snapshot. The run continues in this server process. */
export async function startIranDrugSync(): Promise<void> {
  await requireAdmin();
  await requestIranDrugSync();
  refresh();
}
