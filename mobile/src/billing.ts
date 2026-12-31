import { API_URL } from "./theme";

export type StoreFlavor = "direct" | "bazaar" | "myket";

/** Build flavor. Store builds must set EXPO_PUBLIC_STORE to bazaar or myket. */
export const STORE: StoreFlavor =
  process.env.EXPO_PUBLIC_STORE === "bazaar" || process.env.EXPO_PUBLIC_STORE === "myket"
    ? process.env.EXPO_PUBLIC_STORE
    : "direct";

export type BillingResult = { ok: true; payUrl?: string; message: string } | { ok: false; message: string };

/**
 * Pluggable billing. Direct builds use the website payment flow.
 * Bazaar and Myket builds must use the store SDK; this preview refuses an external checkout for those flavors.
 */
export async function startPurchase(token: string, plan: string, months: number, locale: "fa" | "en"): Promise<BillingResult> {
  if (STORE === "bazaar" || STORE === "myket") {
    return {
      ok: false,
      message: locale === "fa"
        ? "این نسخه فروشگاهی فقط از پرداخت درون‌برنامه‌ای همان فروشگاه استفاده می‌کند. کلید فروشگاه هنوز تنظیم نشده است."
        : "This store build uses only that store's in-app billing. The store key is not configured yet.",
    };
  }
  const response = await fetch(`${API_URL}/api/mobile/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-PharmaVault-Store": "direct",
    },
    body: JSON.stringify({ plan, seats: plan === "team" ? 6 : 1, months, locale }),
  });
  const data = (await response.json().catch(() => ({}))) as { ok?: boolean; payUrl?: string; method?: string; code?: string };
  if (!response.ok || !data.ok) {
    return { ok: false, message: locale === "fa" ? "شروع پرداخت ممکن نشد. وارد حساب شوید." : "Payment could not be started. Sign in first." };
  }
  if (data.payUrl) return { ok: true, payUrl: data.payUrl, message: locale === "fa" ? "صفحه پرداخت باز می‌شود." : "The payment page will open." };
  return { ok: true, message: locale === "fa" ? "سفارش ثبت شد. برای پرداخت با شما تماس گرفته می‌شود." : "The order was recorded. Payment will be arranged with you." };
}
