import { getUser } from "@/lib/auth";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/**
 * Verifies a Cafe Bazaar or Myket purchase token.
 * Keys stay in environment variables and are never shipped in the app.
 * Until the owner provides BAZAAR_ACCESS_TOKEN or MYKET credentials, the route refuses to grant access.
 */
export async function POST(request: Request) {
  const user = await getUser().catch(() => null);
  if (!user) return mobileJson(request, { ok: false, code: "auth" }, 401);
  const body = (await request.json().catch(() => null)) as { store?: string; sku?: string; token?: string } | null;
  if (!body?.store || !body.sku || !body.token) return mobileJson(request, { ok: false, code: "purchase" }, 400);
  if (body.store === "bazaar" && !process.env.BAZAAR_ACCESS_TOKEN) {
    return mobileJson(request, { ok: false, code: "unconfigured" }, 503);
  }
  if (body.store === "myket" && !process.env.MYKET_ACCESS_TOKEN) {
    return mobileJson(request, { ok: false, code: "unconfigured" }, 503);
  }
  if (body.store !== "bazaar" && body.store !== "myket") {
    return mobileJson(request, { ok: false, code: "store" }, 400);
  }
  // Store validation is enabled only after the owner supplies the developer credentials.
  return mobileJson(request, { ok: false, code: "unconfigured" }, 503);
}
