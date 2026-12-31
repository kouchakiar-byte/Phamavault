import { hashPassword, normalizeMobile, startMobileSession } from "@/lib/auth";
import { insertUniqueEmailUser, normalizeEmail } from "@/lib/account-email";
import { newPasswordError } from "@/lib/password";
import { databaseConfigured, transaction } from "@/lib/db";
import { mailConfigured } from "@/lib/mail";
import { allow, clientIp } from "@/lib/rate-limit";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { getUserById } from "@/lib/mobile-user";

const ACCOUNT_KINDS = ["individual", "company", "pharmacy"] as const;

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  if (!databaseConfigured()) return mobileJson(request, { ok: false, code: "unavailable" }, 503);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return mobileJson(request, { ok: false, code: "bad_request" }, 400);
  }
  const text = (key: string) => (typeof body[key] === "string" ? body[key].trim() : "");
  const name = text("name").slice(0, 120);
  const mobile = normalizeMobile(text("mobile"));
  const mail = normalizeEmail(text("email"));
  const kindValue = text("kind");
  const kind = (ACCOUNT_KINDS as readonly string[]).includes(kindValue) ? (kindValue as (typeof ACCOUNT_KINDS)[number]) : "individual";
  const org = text("org").slice(0, 160) || null;
  const password = typeof body.password === "string" ? body.password : "";
  const passwordRepeat = typeof body.passwordRepeat === "string" ? body.passwordRepeat : "";
  if (!name) return mobileJson(request, { ok: false, code: "name" }, 400);
  if (!mobile) return mobileJson(request, { ok: false, code: "mobile" }, 400);
  if (!mail) return mobileJson(request, { ok: false, code: "email" }, 400);
  if (kind !== "individual" && !org) return mobileJson(request, { ok: false, code: kind === "company" ? "company" : "pharmacy" }, 400);
  const passwordProblem = newPasswordError(password);
  if (passwordProblem) return mobileJson(request, { ok: false, code: passwordProblem === "short" ? "password" : "passwordLong" }, 400);
  if (password !== passwordRepeat) return mobileJson(request, { ok: false, code: "mismatch" }, 400);
  if (!mailConfigured()) return mobileJson(request, { ok: false, code: "emailUnavailable" }, 503);
  const ip = clientIp(request.headers);
  if (!allow(`signup:ip:${ip}`, 10, 15 * 60_000) || !allow(`signup:email:${mail}`, 10, 15 * 60_000)) {
    return mobileJson(request, { ok: false, code: "tooMany" }, 429);
  }
  const passwordHash = await hashPassword(password);
  const result = await transaction((client) => insertUniqueEmailUser(client, {
    email: mail, mobile, name, passwordHash, kind, org, referredBy: null,
    verificationCode: text("emailCode"),
  }));
  if ("error" in result) return mobileJson(request, { ok: false, code: result.error }, 400);
  const session = await startMobileSession(result.id, passwordHash);
  if (session.result !== "ok") return mobileJson(request, { ok: false, code: session.result }, 401);
  const user = await getUserById(result.id);
  return mobileJson(request, { ok: true, token: session.token, user });
}
