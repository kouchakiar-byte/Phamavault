import { copy } from "@/content/site";
import { monthOptions } from "@/lib/pricing";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { onlinePaymentEnabled } from "@/lib/zarinpal";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Published subscription plans. Prices are the same Toman amounts as the website. */
export async function GET(request: Request) {
  return mobileJson(request, {
    ok: true,
    version: "1",
    months: monthOptions,
    online: onlinePaymentEnabled(),
    plans: copy.plans.items.map((plan) => ({
      id: plan.id,
      name: plan.name,
      who: plan.who,
      priceFor: plan.priceFor,
    })),
    prices: copy.plans.pricing,
  });
}
