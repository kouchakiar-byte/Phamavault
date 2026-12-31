import { getUser } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { createOrder, setAuthority, setStatus } from "@/lib/orders";
import { checkoutAmount, normalizePurchase } from "@/lib/pricing";
import { siteOrigin } from "@/lib/site-origin";
import { onlinePaymentEnabled, requestPayment } from "@/lib/zarinpal";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/**
 * Starts the same order and payment flow as the website.
 * Cafe Bazaar and Myket builds must not call this route: those stores require their own billing.
 */
export async function POST(request: Request) {
  const store = request.headers.get("x-pharmavault-store") ?? "direct";
  if (store === "bazaar" || store === "myket") {
    return mobileJson(request, { ok: false, code: "store_billing" }, 409);
  }
  const user = await getUser().catch(() => null);
  if (!user) return mobileJson(request, { ok: false, code: "auth" }, 401);
  if (!databaseConfigured()) return mobileJson(request, { ok: false, code: "unavailable" }, 503);
  const body = (await request.json().catch(() => null)) as { plan?: string; seats?: number; months?: number; locale?: string } | null;
  const purchase = normalizePurchase({ plan: body?.plan ?? "", seats: Number(body?.seats) || 1, months: Number(body?.months) || 0 });
  if (!purchase) return mobileJson(request, { ok: false, code: "purchase" }, 400);
  const amount = checkoutAmount(purchase, user.mobile);
  if (amount === null) return mobileJson(request, { ok: false, code: "purchase" }, 400);
  const locale = body?.locale === "en" ? "en" : "fa";
  const online = onlinePaymentEnabled();
  const orderId = await createOrder({
    userId: user.id,
    purchase,
    amount,
    method: online ? "online" : "invoice",
    locale,
    renews: null,
  });
  if (!online) return mobileJson(request, { ok: true, orderId, method: "invoice" });
  try {
    const payment = await requestPayment({
      amount,
      description: `PharmaVault #${orderId} · ${purchase.plan} · ${purchase.months}m`,
      callbackUrl: `${await siteOrigin()}/api/pay/callback`,
      mobile: user.mobile,
      orderId,
    });
    await setAuthority(orderId, payment.authority);
    return mobileJson(request, { ok: true, orderId, method: "online", payUrl: payment.payUrl });
  } catch {
    await setStatus(orderId, "failed");
    return mobileJson(request, { ok: false, code: "gateway" }, 502);
  }
}
