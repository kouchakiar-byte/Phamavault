/*
 * Licensed products from the national medicine register (nfi.ttac.ir, formerly
 * irc.fda.gov.ir/nfi), stored in Postgres and searched there. A local miss
 * reads the first pages for that name from the register.
 * The full register is refreshed by src/lib/iran-drug-sync.ts. Server only.
 */

import type { Pool, PoolClient } from "pg";
import { databaseConfigured, db } from "./db";
import { expandQuery, foldName, likeContains, seedTerms, spellings } from "./drug-names";
import { NFI_ORIGIN, NFI_PAGE_SIZE, nfiSearchUrl, parseNfiAnswer } from "./nfi-api";
import { nfiTerm, tehranJalali } from "./nfi-paste";
import { isStaleSnapshot, STALE_AFTER_MS } from "./iran-drug-sync-logic";

type Sql = Pick<Pool | PoolClient, "query">;

export const IRC_ORIGIN = "https://irc.fda.gov.ir";
export const ircSearchUrl = (term: string, page = 1, size = 10) =>
  `${IRC_ORIGIN}/nfi/Search?Term=${encodeURIComponent(term)}&PageNumber=${page}&PageSize=${size}`;

export type IranDrug = {
  validUntil?: string;
  gtin?: string;
  source?: string;
  titleFa: string;
  titleEn: string;
  brandOwner: string;
  licenseHolder: string;
  /** Price per pack in Rial as the register shows it, or null. */
  priceRial: number | null;
  pack: string;
  productCode: string;
  genericCode: string;
  /** The product's own brand name ("" for a product sold under its generic name). */
  brandFa: string;
  brandEn: string;
};

/** Products of one generic (same generic code: ingredient, form and strength) — the alternatives to each other. */
export type IranGeneric = {
  genericCode: string;
  /** The generic name with form and strength, e.g. "محلول تزریقی سماگلوتاید 2 mg/1.5 mL". */
  titleFa: string;
  titleEn: string;
  products: IranDrug[];
};

export type IranDrugResult = {
  term: string;
  /** "ok", "empty" (the snapshot has products, none match) or "unavailable" (no snapshot, or the database is down). */
  status: "ok" | "empty" | "unavailable";
  generics: IranGeneric[];
  total: number;
  fetchedAt: string;
  source: string;
  /** True when there is no snapshot yet, or the newest one is older than 7 days. */
  stale: boolean;
};

/** Folded text a search matches: titles, brand, companies and both codes. */
export const searchText = (d: IranDrug) =>
  foldName([d.titleFa, d.titleEn, d.brandFa, d.brandEn, d.brandOwner, d.licenseHolder, d.productCode, d.genericCode].join(" | "));

export const IRC_PAGE_SIZE = 100;
/** How many matching products one search returns. A common INN can have several hundred IRCs. */
const SEARCH_LIMIT = 2000;
export const IRC_SOURCE = NFI_ORIGIN;

const latinDigits = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));

/** The page as lines of visible text, in reading order. */
export function textLines(html: string): string[] {
  return decode(
    html
      .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|td|th|span|a|b|strong|label|button|section|article)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((l) => l.replace(/[‌‎‏]/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => l && l !== ":");
}

const LABELS = {
  brandOwner: /^صاحب\s*برند/,
  licenseHolder: /^صاحب\s*پروانه/,
  price: /^قیمت\s*هر\s*بسته/,
  pack: /^بسته\s*بندی/,
  productCode: /^کد\s*فرآورده/,
  genericCode: /^کد\s*ژنریک/,
} as const;
type Field = keyof typeof LABELS;
const fieldOf = (line: string) => (Object.keys(LABELS) as Field[]).find((k) => LABELS[k].test(line));
const NOISE = /^(نتیجه جستجو|عنوان دارو|جستجو|صفحه|بعدی|قبلی|«|»|\d+)$/;

/** Reads the product cards of a register search page. */
export function parseIrc(html: string): IranDrug[] {
  const lines = textLines(html);
  const out: IranDrug[] = [];
  let card: Partial<Record<Field, string>> & { title: string[] } = { title: [] };
  let pending: string[] = [];

  const valueAt = (i: number, field: Field): [string, number] => {
    const rest = lines[i].replace(LABELS[field], "").replace(/^\s*:\s*/, "").trim();
    if (rest) return [rest, i];
    const next = (lines[i + 1] ?? "").replace(/^\s*:\s*/, "").trim();
    return [next, i + 1];
  };

  for (let i = 0; i < lines.length; i++) {
    const field = fieldOf(lines[i]);
    if (!field) {
      if (!NOISE.test(lines[i])) pending.push(lines[i]);
      continue;
    }
    if (field === "brandOwner") {
      // A new card: what came before its first field is its title.
      card = { title: pending.slice(-4) };
      pending = [];
    }
    const [value, end] = valueAt(i, field);
    card[field] = value;
    i = end;
    if (field === "genericCode") {
      // The card's own title: the last Persian line and the last Latin line before its fields.
      const fa = card.title.filter((t) => /[؀-ۿ]/.test(t)).at(-1) ?? "";
      const en = card.title.filter((t) => !/[؀-ۿ]/.test(t) && /[A-Za-z]/.test(t)).at(-1) ?? "";
      const price = latinDigits(card.price ?? "").replace(/[^\d]/g, "");
      // "(SALT FORM … )BASE FORM …" as the register prints it → "BASE FORM … (SALT FORM …)"
      const titleEn = en.replace(/^\((.+?)\s*\)\s*(.+)$/, "$2 ($1)");
      out.push({
        titleFa: fa,
        titleEn,
        brandFa: brandFa(fa),
        brandEn: brandEn(titleEn),
        brandOwner: card.brandOwner ?? "",
        licenseHolder: card.licenseHolder ?? "",
        priceRial: price ? Number(price) : null,
        pack: card.pack ?? "",
        productCode: latinDigits(card.productCode ?? "").replace(/\s/g, ""),
        genericCode: latinDigits(card.genericCode ?? "").replace(/\s/g, ""),
      });
      card = { title: [] };
      pending = [];
    }
  }
  return out;
}

/** "OUTER (INNER)" → [outer, inner]; the register writes the product title, then the generic in brackets. */
const splitTitle = (t: string): [string, string] => {
  const m = /^(.*?)\s*\((.*)\)\s*$/.exec(t.trim());
  return m ? [m[1].trim(), m[2].trim()] : [t.trim(), ""];
};
const words = (t: string) => t.split(/\s+/).filter(Boolean);
const titleCase = (t: string) => t.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, p: string, c: string) => p + c.toUpperCase());

/** Brand part of an English title: what precedes the form and strength it shares with the generic. */
export function brandEn(title: string): string {
  const [outer, inner] = splitTitle(title);
  if (!inner) return "";
  const o = words(outer);
  const i = words(inner);
  let k = 0;
  while (k < o.length && k < i.length && o[o.length - 1 - k].toLowerCase() === i[i.length - 1 - k].toLowerCase()) k++;
  const prefix = o.slice(0, o.length - k);
  const innerSet = new Set(i.map((w) => w.toLowerCase()));
  if (!prefix.length || prefix.every((w) => innerSet.has(w.toLowerCase()))) return "";
  return titleCase(prefix.join(" "));
}

/** Brand part of a Persian title: what precedes the dosage-form word that opens the generic in brackets. */
export function brandFa(title: string): string {
  const [outer, inner] = splitTitle(title);
  if (!inner) return "";
  const o = words(outer);
  const i = words(inner);
  const at = o.indexOf(i[0]);
  if (at <= 0) return "";
  const prefix = o.slice(0, at);
  return prefix.every((w) => i.includes(w)) ? "" : prefix.join(" ");
}

/** The generic of a product title: the bracketed name, with the strength taken from the product title. */
function genericTitle(title: string): string {
  const [outer, inner] = splitTitle(title);
  if (!inner) return outer;
  if (/\d/.test(inner)) return inner;
  const o = words(outer);
  const first = o.findIndex((w) => /\d/.test(w));
  return first < 0 ? inner : `${inner} ${o.slice(first).join(" ")}`;
}

export function groupByGeneric(drugs: IranDrug[]): IranGeneric[] {
  const groups = new Map<string, IranGeneric>();
  const seen = new Set<string>();
  for (const d of drugs) {
    // Pages can overlap (or repeat when the register ignores the page number): one row per product.
    const id = d.productCode || `${d.brandOwner}|${d.titleEn}|${d.pack}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const key = d.genericCode || d.titleEn || d.titleFa;
    const g = groups.get(key) ?? { genericCode: d.genericCode, titleFa: genericTitle(d.titleFa), titleEn: genericTitle(d.titleEn), products: [] };
    g.products.push(d);
    groups.set(key, g);
  }
  // A group is named after a product without a brand of its own, when it has one.
  for (const g of groups.values()) {
    const plain = g.products.find((p) => !p.brandFa && !p.brandEn && p.titleFa);
    if (plain) g.titleFa = genericTitle(plain.titleFa);
  }
  for (const g of groups.values()) g.products.sort((a, b) => (a.priceRial ?? Infinity) - (b.priceRial ?? Infinity));
  return [...groups.values()];
}

/** One page of the register for a name. Throws, with `status` when the register answered, when it cannot be read. */
export async function fetchRegister(name: string, page = 1, timeoutMs = 12_000): Promise<{ drugs: IranDrug[]; last: boolean; total: number }> {
  // The register has no list of everything: asking without a name is a query it cannot answer.
  if (!name) throw Object.assign(new Error("register needs a name"), { status: 404 });
  const res = await fetch(nfiSearchUrl(name, page), {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; PharmaVault/1.0; +https://pharmavault.ir)" },
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw Object.assign(new Error(`register ${res.status}`), { status: res.status });
  }
  const answer = parseNfiAnswer(await res.text());
  if (!answer) throw new Error("register answer could not be read");
  return { drugs: answer.drugs, last: answer.rows < NFI_PAGE_SIZE, total: answer.total };
}

/**
 * Writes products. `syncId` null leaves last_sync_id as it was (a nightly refresh).
 * `seenAt` null means now. The price date moves only when the price itself moves:
 * the same rule as nextPriceReadAt.
 */
export async function saveIranProducts(
  sql: Sql,
  products: IranDrug[],
  opts: { syncId: string | null; seenAt: Date | null; supplement?: boolean },
): Promise<number> {
  const byCode = new Map<string, IranDrug>();
  for (const drug of products) if (drug.productCode) byCode.set(drug.productCode, drug);
  if (!byCode.size) return 0;
  const payload = [...byCode.values()].map((drug) => ({ productCode: drug.productCode, search: searchText(drug), data: drug }));
  const saved = await sql.query(
    `insert into iran_drug_products (product_code, search, data, seen_at, price_read_at, last_sync_id, withdrawn_at)
     select p->>'productCode', p->>'search', p->'data', coalesce($3::timestamptz, now()), coalesce($3::timestamptz, now()), $2::bigint, null
     from jsonb_array_elements($1::jsonb) p
     on conflict (product_code) do update set
       search = excluded.search,
       data = excluded.data,
       seen_at = coalesce($3::timestamptz, now()),
       withdrawn_at = null,
       last_sync_id = case when $2::bigint is null then iran_drug_products.last_sync_id else $2::bigint end,
       price_read_at = case
         when iran_drug_products.price_read_at is not null
          and iran_drug_products.data->>'priceRial' is not distinct from excluded.data->>'priceRial'
         then iran_drug_products.price_read_at
         else coalesce($3::timestamptz, now())
       end
     where not $4::boolean or (iran_drug_products.withdrawn_at is null
       and iran_drug_products.data->>'source' = 'https://nfi.ttac.ir/'
       and iran_drug_products.data->>'genericCode' = excluded.data->>'genericCode'
       and iran_drug_products.data->>'validUntil' <= excluded.data->>'validUntil')`,
    [JSON.stringify(payload), opts.syncId, opts.seenAt, opts.supplement ?? false],
  );
  return saved.rowCount ?? 0;
}

const blank = (term: string, status: IranDrugResult["status"], stale = true): IranDrugResult => ({
  term,
  status,
  generics: [],
  total: 0,
  fetchedAt: "",
  source: IRC_SOURCE,
  stale,
});

type Snapshot = { at: Date | null; products: number };

/** The date readers should see: the last finished full sync, or the newest stored row before the first one. */
async function snapshot(): Promise<Snapshot> {
  const pool = await db();
  const { rows } = await pool.query<{ at: Date | null; products: number }>(
    `select
       coalesce(
         (select finished_at from iran_drug_sync where kind = 'full' and status = 'completed' order by finished_at desc limit 1),
         (select max(coalesce(price_read_at, seen_at)) from iran_drug_products where withdrawn_at is null)
       ) as at,
       (select count(*)::int from iran_drug_products where withdrawn_at is null) as products`,
  );
  return { at: rows[0]?.at ?? null, products: rows[0]?.products ?? 0 };
}

/** Copies answers stored before the product table was filled, keeping their original read time. */
let backfilled: Promise<void> | undefined;
function backfillCache(): Promise<void> {
  backfilled ??= (async () => {
    if (!databaseConfigured()) return;
    const pool = await db();
    const { rows } = await pool.query<{ result: IranDrugResult }>(
      `select result from iran_drug_cache
       where not exists (select 1 from iran_drug_products limit 1)`,
    );
    for (const row of rows) {
      const products = row.result.generics?.flatMap((g) => g.products) ?? [];
      const seenAt = row.result.fetchedAt ? new Date(row.result.fetchedAt) : null;
      await saveIranProducts(pool, products, { syncId: null, seenAt });
    }
  })().catch((error) => console.error("iran drug cache backfill failed", error));
  return backfilled;
}

const pendingNfi = new Map<string, Promise<number>>();
let nextNfi = 0;
let filling = false;
/** Pages read while the visitor waits; the rest follow in the background. */
const WAIT_PAGES = 2;
const FILL_PAGES = 40;

// Adds to the snapshot only. Never revive a withdrawn code or overwrite an existing record of another source.
async function importNfi(name: string): Promise<number> {
  const pool = await db();
  let saved = 0;
  for (let page = 1; page <= WAIT_PAGES; page++) {
    const { drugs, last } = await fetchRegister(name, page, 6_000);
    if (drugs.length) saved += await saveIranProducts(pool, drugs, { syncId: null, seenAt: null, supplement: true });
    if (last) return saved;
  }
  if (!filling) {
    filling = true;
    void fillName(name).catch(() => console.warn("register background read stopped")).finally(() => (filling = false));
  }
  return saved;
}

/** The remaining pages of a name, one at a time with a pause between them. */
async function fillName(name: string): Promise<void> {
  const pool = await db();
  for (let page = WAIT_PAGES + 1; page <= FILL_PAGES; page++) {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const { drugs, last } = await fetchRegister(name, page);
    if (drugs.length) await saveIranProducts(pool, drugs, { syncId: null, seenAt: null, supplement: true });
    if (last) return;
  }
}

export function supplementIranName(term: string): Promise<number> {
  const folded = foldName(term);
  const name = nfiTerm(folded, [...seedTerms(), "epinephrine", "adrenaline", "clopidogrel", "metformin"], spellings(folded.replace(/ /g, "")));
  if (!name) return Promise.resolve(0);
  const pending = pendingNfi.get(name);
  if (pending) return pending;
  if (pendingNfi.size || Date.now() < nextNfi) return Promise.resolve(0);
  nextNfi = Date.now() + 4000;
  const work = importNfi(name).finally(() => pendingNfi.delete(name));
  pendingNfi.set(name, work);
  return work;
}

/** Local hits have no dependency on either upstream. Retry a miss only once. */
export async function searchIranDrugs(raw: string): Promise<IranDrugResult> {
  const local = await searchSnapshot(raw);
  if (local.status === "ok" || !databaseConfigured() || local.term.length < 3) return local;
  try {
    if (await supplementIranName(local.term)) return searchSnapshot(local.term);
  } catch {
    // Never discard the previous snapshot or log a visitor's query.
    console.warn("TTAC supplement unavailable");
  }
  return local;
}

async function searchSnapshot(raw: string): Promise<IranDrugResult> {
  const term = raw.trim().replace(/\s+/g, " ").slice(0, 60);
  if (!databaseConfigured()) return blank(term, "unavailable");
  try {
    await backfillCache();
    const folded = foldName(term);
    const compact = folded.replace(/ /g, "");
    const name = nfiTerm(folded, [...seedTerms(), "epinephrine", "adrenaline", "clopidogrel", "metformin"], spellings(compact));
    const groups = expandQuery(term);
    if (name && groups.length === 1) groups[0] = [...new Set([...groups[0], ...spellings(name)])];
    const shot = await snapshot();
    const stale = isStaleSnapshot(shot.at ? new Date(shot.at) : null, Date.now(), STALE_AFTER_MS);
    const fetchedAt = shot.at ? new Date(shot.at).toISOString() : "";
    if (!groups.length) return { ...blank(term, "empty", stale), fetchedAt };
    if (!shot.products) return { ...blank(term, "unavailable", true), fetchedAt };
    const params: string[] = [];
    let where = groups
      .map((alts) => `(${alts.map((alt) => `search like $${params.push(likeContains(alt))} escape E'\\\\'`).join(" or ")})`)
      .join(" and ");
    if (name && groups.length > 1) {
      const alternatives = spellings(name).map(w => "search like $" + params.push(likeContains(w)));
      where = "((" + where + ") or " + alternatives.join(" or ") + ")";
    }
    if (/^\d{8,14}$/.test(folded)) where = "((" + where + ") or data->>'gtin' = $" + params.push(folded) + ")";
    // The explicit PostgreSQL escape string decodes to one LIKE escape character.
    const { rows } = await (await db()).query<{ data: IranDrug; read_at: Date }>(
      `select data, coalesce(price_read_at, seen_at) as read_at
       from iran_drug_products where withdrawn_at is null and (data->>'validUntil' is null or data->>'validUntil' >= $${params.push(tehranJalali(new Date()))}) and ${where}
       order by read_at asc, product_code limit ${SEARCH_LIMIT}`,
      params,
    );
    if (!rows.length) return { ...blank(term, "empty", stale), fetchedAt };
    // A recent update to an unrelated medicine must not make an old price look current.
    const oldest = new Date(rows[0].read_at);
    const generics = groupByGeneric(rows.map((row) => row.data));
    return {
      term,
      status: "ok",
      generics,
      total: generics.reduce((n, g) => n + g.products.length, 0),
      fetchedAt: oldest.toISOString(),
      source: IRC_SOURCE,
      stale: stale || isStaleSnapshot(oldest, Date.now(), STALE_AFTER_MS),
    };
  } catch (error) {
    console.error("iran drug search failed", error);
    return blank(term, "unavailable");
  }
}

export type IranSyncView = {
  status: "running" | "completed" | "failed" | null;
  busy: boolean;
  canResume: boolean;
  startedAt: Date | null;
  finishedAt: Date | null;
  snapshotAt: Date | null;
  stale: boolean;
  seen: number;
  error: string | null;
  /** Set when the latest full run finished but left a note (a page cap). */
  note: string | null;
  strategy: string | null;
  listPage: number;
  nameIndex: number;
  namePage: number;
  seedTotal: number;
};

export type IranDrugStats = {
  products: number;
  generics: number;
  withdrawn: number;
  sync: IranSyncView;
};

const FRESH_MS = 90_000;

/** Counts and the latest sync, for the admin page. */
export async function iranDrugStats(): Promise<IranDrugStats | null> {
  if (!databaseConfigured()) return null;
  const pool = await db();
  const [counts, full, errorRow] = await Promise.all([
    pool.query<{ products: number; generics: number; withdrawn: number; newest: Date | null }>(
      `select count(*) filter (where withdrawn_at is null)::int as products,
              count(distinct nullif(data->>'genericCode', '')) filter (where withdrawn_at is null)::int as generics,
              count(*) filter (where withdrawn_at is not null)::int as withdrawn,
              max(coalesce(price_read_at, seen_at)) filter (where withdrawn_at is null) as newest
       from iran_drug_products`,
    ),
    pool.query<{
      status: "running" | "completed" | "failed";
      started_at: Date;
      finished_at: Date | null;
      heartbeat_at: Date;
      product_count: number;
      error: string | null;
      strategy: string;
      checkpoint: { listPage?: number; nameIndex?: number; namePage?: number; strategy?: string };
    }>(
      `select status, started_at, finished_at, heartbeat_at, product_count, error, strategy, checkpoint
       from iran_drug_sync where kind = 'full' order by id desc limit 1`,
    ),
    pool.query<{ error: string; status: string }>(
      `select error, status from iran_drug_sync where error is not null and error <> '' order by id desc limit 1`,
    ),
  ]);
  const c = counts.rows[0];
  const run = full.rows[0];
  const fresh = Boolean(run && run.status === "running" && Date.now() - new Date(run.heartbeat_at).getTime() < FRESH_MS);
  const completedAt = run?.status === "completed" ? run.finished_at : null;
  const snapshotAt = completedAt ?? c.newest;
  const latestError = errorRow.rows[0];
  const ownError = run?.status === "failed" ? run.error : null;
  const cp = run?.checkpoint ?? {};
  return {
    products: c.products,
    generics: c.generics,
    withdrawn: c.withdrawn,
    sync: {
      status: run?.status ?? null,
      busy: fresh,
      canResume: Boolean(run && (run.status === "failed" || (run.status === "running" && !fresh))),
      startedAt: run?.started_at ?? null,
      finishedAt: run?.finished_at ?? null,
      snapshotAt,
      stale: isStaleSnapshot(snapshotAt ? new Date(snapshotAt) : null, Date.now(), STALE_AFTER_MS),
      seen: run?.product_count ?? 0,
      error: ownError ?? (latestError?.status === "failed" ? latestError.error : null),
      note: run?.status === "completed" ? run.error : null,
      strategy: run ? (cp.strategy || run.strategy || null) : null,
      listPage: cp.listPage ?? 1,
      nameIndex: cp.nameIndex ?? 0,
      namePage: cp.namePage ?? 1,
      seedTotal: seedTerms().length,
    },
  };
}
