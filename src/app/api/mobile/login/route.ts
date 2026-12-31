import { checkLoginIdentifier, startMobileSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { allow, clientIp } from "@/lib/rate-limit";
import { mobileAuthMessage, mobileJson, mobileOptions } from "@/lib/mobile-api";
import { getUserById } from "@/lib/mobile-user";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  if (!databaseConfigured()) return mobileJson(request, { ok: false, code: "unavailable", message: mobileAuthMessage.unavailable.fa }, 503);
  const ip = clientIp(request.headers);
  if (!allow(`mobile-login:${ip}`, 12, 15 * 60_000)) {
    return mobileJson(request, { ok: false, code: "tooMany", message: mobileAuthMessage.tooMany.fa }, 429);
  }
  let body: { identifier?: unknown; password?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return mobileJson(request, { ok: false, code: "invalid", message: mobileAuthMessage.invalid.fa }, 400);
  }
  const identifier = typeof body.identifier === "string" ? body.identifier : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!identifier || !password || password.length > 4096) {
    return mobileJson(request, { ok: false, code: "invalid", message: mobileAuthMessage.invalid.fa }, 400);
  }
  const checked = await checkLoginIdentifier(identifier, password);
  if (checked.result !== "ok") {
    const code = checked.result;
    return mobileJson(request, { ok: false, code, message: mobileAuthMessage[code].fa }, code === "locked" ? 423 : 401);
  }
  const session = await startMobileSession(checked.userId, checked.passwordHash);
  if (session.result !== "ok") {
    const code = session.result === "invalid" ? "invalid" : session.result;
    return mobileJson(request, { ok: false, code, message: mobileAuthMessage[code === "invalid" ? "invalid" : code].fa }, 401);
  }
  const user = await getUserById(checked.userId);
  return mobileJson(request, { ok: true, token: session.token, user });
}
