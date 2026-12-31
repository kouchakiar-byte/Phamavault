import { getUser } from "@/lib/auth";
import { getUserById } from "@/lib/mobile-user";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function GET(request: Request) {
  const user = await getUser().catch(() => null);
  if (!user) return mobileJson(request, { ok: false, code: "auth" }, 401);
  const profile = await getUserById(user.id);
  if (!profile) return mobileJson(request, { ok: false, code: "auth" }, 401);
  return mobileJson(request, { ok: true, user: profile });
}
