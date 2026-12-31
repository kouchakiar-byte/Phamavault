import excipients from "@/data/excipients.json";
import generalChapters from "@/data/general-chapters.json";
import handbooks from "@/data/handbooks.json";
import materials from "@/data/raw-materials.json";
import regulatory from "@/data/regulatory.json";
import sops from "@/data/sops.json";
import { qcCategories } from "@/content/qc-hub";
import { referenceProducts } from "@/data/reference-products";
import { getAmarnamehCatalog, getAmarnamehGeneric, searchAmarnameh } from "@/lib/amarnameh";
import { filtersFrom, querySuppliers } from "@/lib/supplier-api";

export const catalogBanks = [
  { id: "materials", section: "materials", fa: "بانک مواد مؤثره (API)", en: "API database" },
  { id: "excipients", section: "excipients", fa: "بانک Excipient", en: "Excipient database" },
  { id: "suppliers", section: "suppliers", fa: "بانک تأمین‌کنندگان", en: "Supplier bank" },
  { id: "formulation", section: "formulation", fa: "مشاور فرمولاسیون و برند مرجع", en: "Formulation and reference-brand advisor" },
  { id: "qc", section: "qc", fa: "روش‌های QC و CoA", en: "QC methods and CoA" },
  { id: "qa", section: "qa", fa: "SOP و GMP", en: "SOP and GMP" },
  { id: "regulatory", section: "regulatory", fa: "راهنمای ICH و CTD", en: "ICH and CTD guides" },
  { id: "references", section: "references", fa: "رفرنس‌ها و فارماکوپه‌ها", en: "References and pharmacopoeias" },
  { id: "handbooks", section: "handbooks", fa: "هندبوک و آموزش", en: "Handbooks and education" },
  { id: "amarnameh", section: null, fa: "داشبورد آمارنامه", en: "Amarnameh dashboard" },
] as const;

export type CatalogBank = (typeof catalogBanks)[number]["id"];

export type CatalogHit = {
  id: string;
  title: string;
  subtitle: string;
  meta?: string;
};

const fold = (value: string) =>
  value.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[‌\s]+/g, " ").trim();

const hit = (query: string, ...parts: (string | null | undefined)[]) => {
  const q = fold(query);
  if (q.length < 2) return true;
  return parts.some((part) => part && fold(part).includes(q));
};

export function isCatalogBank(value: string): value is CatalogBank {
  return catalogBanks.some((bank) => bank.id === value);
}

export async function searchCatalog(bank: CatalogBank, query: string, filter: string, locale: "fa" | "en", contacts = false): Promise<CatalogHit[]> {
  const q = query.slice(0, 80);
  if (bank === "materials") {
    return materials.items
      .filter((item) => (!filter || item.group === filter) && hit(q, item.name, item.cas, item.synonyms, item.note.fa, item.note.en))
      .slice(0, 30)
      .map((item) => ({ id: item.cas || item.name, title: item.name, subtitle: item.formula ? `${item.formula} · ${item.mw}` : item.cas, meta: item.cas }));
  }
  if (bank === "excipients") {
    return excipients.items
      .filter((item) => (!filter || item.functions.includes(filter)) && hit(q, item.name, item.cas, item.synonyms))
      .slice(0, 30)
      .map((item) => ({ id: item.cas || item.name, title: item.name, subtitle: item.useLevel, meta: item.cas }));
  }
  if (bank === "suppliers") {
    const params = new URLSearchParams({ q, cat: filter || "all" });
    const page = await querySuppliers(filtersFrom(params), 1, contacts);
    return page.results.map((row) => ({
      id: row.n,
      title: locale === "fa" ? row.n : row.e || row.n,
      subtitle: [row.city, row.prov].filter(Boolean).join(" · "),
      meta: row.telCount ? String(row.telCount) : undefined,
    }));
  }
  if (bank === "formulation") {
    return referenceProducts
      .filter((item) => hit(q, item.brandName, item.genericName, ...(item.aliases ?? [])))
      .slice(0, 30)
      .map((item) => ({ id: item.id, title: item.brandName, subtitle: item.genericName, meta: item.route }));
  }
  if (bank === "qc") {
    return qcCategories
      .filter((item) => hit(q, item.title.fa, item.title.en, item.lead.fa, item.lead.en))
      .map((item) => ({ id: item.slug, title: item.title[locale], subtitle: item.lead[locale] }));
  }
  if (bank === "qa") {
    return sops.items
      .filter((item) => (!filter || item.dep === filter) && hit(q, item.code, item.title.fa, item.title.en))
      .slice(0, 30)
      .map((item) => ({ id: item.code, title: `${item.code} · ${item.title[locale]}`, subtitle: item.covers[locale] }));
  }
  if (bank === "regulatory") {
    const rows = [
      ...regulatory.ich.map((item) => ({ id: `ich-${item.code}`, title: `ICH ${item.code}`, subtitle: locale === "fa" ? item.fa : item.en, meta: item.cat })),
      ...regulatory.ctd.flatMap((mod) => mod.items.map((item) => ({ id: `ctd-${item.code}`, title: item.code, subtitle: locale === "fa" ? item.fa : item.en, meta: "CTD" }))),
    ];
    return rows.filter((item) => (!filter || item.meta === filter) && hit(q, item.title, item.subtitle)).slice(0, 30);
  }
  if (bank === "references") {
    return generalChapters.items
      .filter((item) => (!filter || item.ph === filter) && hit(q, item.ph, item.code, item.en, item.fa))
      .slice(0, 30)
      .map((item) => ({ id: `${item.ph}-${item.code}`, title: `${item.ph} ${item.code}`, subtitle: locale === "fa" ? item.fa : item.en }));
  }
  if (bank === "handbooks") {
    return handbooks
      .filter((item) => hit(q, item.title.fa, item.title.en, item.intro.fa, item.intro.en))
      .slice(0, 30)
      .map((item, index) => ({ id: String(index), title: item.title[locale], subtitle: item.intro[locale].slice(0, 180) }));
  }
  const hits = await searchAmarnameh(q, 20);
  return hits.map((item) => ({
    id: item.code,
    title: locale === "fa" ? item.nameFa || item.name || item.code : item.name || item.nameFa,
    subtitle: item.ingredient ?? "",
    meta: item.code,
  }));
}

export async function catalogDetail(bank: CatalogBank, id: string, locale: "fa" | "en") {
  if (bank === "amarnameh") {
    const catalog = getAmarnamehCatalog();
    const generic = await getAmarnamehGeneric(id);
    if (!generic) return null;
    const periods = catalog.available_periods
      .filter((period) => generic.periods[period])
      .map((period) => {
        const row = generic.periods[period];
        return {
          period,
          units: row.units,
          value: row.value_consumer_irr,
          companies: row.companies.slice(0, 8).map((company) => ({ name: company.name, share: company.share_pct, units: company.units })),
        };
      });
    return {
      title: locale === "fa" ? generic.name_fa : generic.generic_name || generic.name_fa,
      code: generic.code,
      ingredient: generic.active_ingredient,
      status: catalog.market_status_label[locale],
      periods,
      cagrEnabled: catalog.cagr_4y_enabled,
      idlEnabled: catalog.idl_gate_enabled,
    };
  }
  const rows = await searchCatalog(bank, "", "", locale);
  return rows.find((row) => row.id === id) ?? (await searchCatalog(bank, id, "", locale))[0] ?? null;
}

export function catalogFilters(bank: CatalogBank, locale: "fa" | "en"): { id: string; label: string }[] {
  if (bank === "materials") return Object.entries(materials.groups).map(([id, label]) => ({ id, label: label[locale] }));
  if (bank === "excipients") return Object.entries(excipients.functions).map(([id, label]) => ({ id, label: label[locale] }));
  if (bank === "qa") return Object.entries(sops.departments).map(([id, label]) => ({ id, label: label[locale] }));
  if (bank === "references") return ["USP", "EP", "BP", "JP"].map((id) => ({ id, label: id }));
  if (bank === "regulatory") return [{ id: "Q", label: "ICH Q" }, { id: "CTD", label: "CTD" }];
  return [];
}
