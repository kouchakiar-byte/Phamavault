import catalogJson from "@/data/amarnameh/catalog.json";
import searchIndex from "@/data/amarnameh/search-index.json";
import { loadAmarnamehShard } from "@/lib/amarnameh-shards";

export type AmarnamehCatalog = typeof catalogJson;

export type SearchHit = {
  code: string;
  name: string | null;
  nameFa: string;
  ingredient: string | null;
  atc: string | null;
  latestValue: number;
};

type SearchRow = SearchHit & { q: string };

export type GenericCompany = {
  name: string;
  value_consumer_irr: number;
  units: number;
  share_pct: number | null;
};

export type GenericPeriod = {
  year: number;
  units: number;
  packs: number;
  value_consumer_irr: number;
  suppliers_count: number;
  domestic_value_share_pct: number | null;
  imported_value_share_pct: number | null;
  companies: GenericCompany[];
};

export type GenericRecord = {
  code: string;
  generic_name: string | null;
  name_fa: string;
  active_ingredient: string | null;
  atc_code: string | null;
  atc_source: string | null;
  last_reported_period: string;
  market_supply_status: string;
  periods: Record<string, GenericPeriod>;
};

export function getAmarnamehCatalog(): AmarnamehCatalog {
  return catalogJson;
}

export function foldAmarnamehQuery(value: string | null | undefined): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s\u200c\u200d,،\-_/()]/g, "");
}

export async function searchAmarnameh(query: string, limit = 20): Promise<SearchHit[]> {
  const q = foldAmarnamehQuery(query);
  if (q.length < 2) return [];
  const rows = searchIndex as SearchRow[];
  const hits: SearchHit[] = [];
  for (const row of rows) {
    if (!row.q.includes(q) && !foldAmarnamehQuery(row.name).includes(q) && !foldAmarnamehQuery(row.nameFa).includes(q)) continue;
    hits.push({
      code: row.code,
      name: row.name,
      nameFa: row.nameFa,
      ingredient: row.ingredient,
      atc: row.atc,
      latestValue: row.latestValue,
    });
    if (hits.length >= limit) break;
  }
  return hits;
}

export async function getAmarnamehGeneric(code: string): Promise<GenericRecord | null> {
  const canonical = code.replace(/\D/g, "").padStart(5, "0");
  if (!/^\d{5}$/.test(canonical)) return null;
  const data = await loadAmarnamehShard(canonical.slice(0, 2));
  return data?.[canonical] ?? null;
}

export function hemmatFromIrr(irr: number): number {
  return Math.round((irr / 1e13) * 100) / 100;
}

export function periodAvailable(catalog: AmarnamehCatalog, period: string): boolean {
  return catalog.available_periods.includes(period);
}
