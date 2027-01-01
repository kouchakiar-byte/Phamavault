import { catalogBanks, catalogDetail, catalogFilters, isCatalogBank, searchCatalog, type CatalogBank } from "@/lib/mobile-catalog";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { hasLocale } from "@/i18n/config";
import { getUser } from "@/lib/auth";
import type { PaidSection } from "@/lib/pricing";
import { lockedSections } from "@/lib/site-search";

async function locked(bank: CatalogBank) {
  const section = catalogBanks.find((item) => item.id === bank)?.section ?? null;
  if (!section) return false;
  return (await lockedSections())(section as PaidSection);
}

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Versioned database search. Paywall rules match the website. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const locale = hasLocale(url.searchParams.get("lang") ?? "") ? (url.searchParams.get("lang") as "fa" | "en") : "fa";
  const bank = url.searchParams.get("bank") ?? "";
  if (!bank) {
    return mobileJson(request, { ok: true, version: "1", banks: catalogBanks });
  }
  if (!isCatalogBank(bank)) return mobileJson(request, { ok: false, code: "bank" }, 400);
  if (await locked(bank)) return mobileJson(request, { ok: false, code: "locked" }, 403);
  const user = await getUser().catch(() => null);
  const id = url.searchParams.get("id");
  if (id) {
    const detail = await catalogDetail(bank, id, locale);
    if (!detail) return mobileJson(request, { ok: false, code: "missing" }, 404);
    return mobileJson(request, { ok: true, version: "1", bank, detail });
  }
  const hits = await searchCatalog(bank, url.searchParams.get("q") ?? "", url.searchParams.get("filter") ?? "", locale, Boolean(user));
  return mobileJson(request, { ok: true, version: "1", bank, filters: catalogFilters(bank, locale), hits });
}
