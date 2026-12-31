/*
 * Decisions for the Iran FDA snapshot, with no database and no network, so the
 * tests can pin them. The sync job in iran-drug-sync.ts follows these and does
 * not invent a second set of rules.
 */

/** A snapshot older than this is shown with a stale-price warning. */
export const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/** Pages of an empty-term listing before the sync stops and refuses to mark anything withdrawn. */
export const LIST_PAGE_CAP = 800;
/** Pages of one generic name. The register gives ten products a page, so this holds a large INN. */
export const NAME_PAGE_CAP = 60;

export type PageDecision = "next" | "end" | "stuck" | "empty";

export type SyncCheckpoint = {
  strategy: "discover-p1" | "discover-p2" | "list" | "names";
  listPage: number;
  nameIndex: number;
  namePage: number;
  /** A name or the full list hit its page cap, so this run must not mark IRCs withdrawn. */
  truncated: boolean;
};

export const initialCheckpoint = (): SyncCheckpoint => ({
  strategy: "discover-p1",
  listPage: 1,
  nameIndex: 0,
  namePage: 1,
  truncated: false,
});

const STRATEGIES = new Set<SyncCheckpoint["strategy"]>(["discover-p1", "discover-p2", "list", "names"]);

const whole = (value: unknown, fallback: number) => (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback);

/** A checkpoint read back from jsonb, with anything missing filled in. */
export function normalizeCheckpoint(value: unknown): SyncCheckpoint {
  const raw = value && typeof value === "object" ? (value as Partial<SyncCheckpoint>) : {};
  const strategy = STRATEGIES.has(raw.strategy as SyncCheckpoint["strategy"]) ? (raw.strategy as SyncCheckpoint["strategy"]) : "discover-p1";
  return {
    strategy,
    listPage: Math.max(1, whole(raw.listPage, 1)),
    nameIndex: whole(raw.nameIndex, 0),
    namePage: Math.max(1, whole(raw.namePage, 1)),
    truncated: Boolean(raw.truncated),
  };
}

/**
 * What one fetched page means. `seenBefore` is every IRC already stored for
 * this sync, not including this page. A short page ends the listing; a page
 * of IRCs already stored means the register is repeating itself.
 */
export function decidePage(products: { productCode: string }[], pageSize: number, seenBefore: ReadonlySet<string>): PageDecision {
  const codes = products.map((p) => p.productCode).filter(Boolean);
  if (!codes.length) return "empty";
  if (codes.every((code) => seenBefore.has(code))) return "stuck";
  if (codes.length < pageSize) return "end";
  return "next";
}

/** An empty-term request the register rejected as a query, rather than a dead connection. */
export function emptyListRejects(status: number): boolean {
  return status === 400 || status === 404 || status === 422;
}

export type ProbeOutcome = "fatal" | "names" | "list-more" | "list-done";

/**
 * The empty-term probe. A dead connection stops the sync. A rejected or
 * unreadable page, or a second page that repeats the first, means there is
 * no list-all, so the sync walks generic names instead.
 */
export function afterDiscoveryProbe(input: {
  ok: boolean;
  status: number | null;
  unreadable: boolean;
  decision: PageDecision | null;
}): ProbeOutcome {
  if (!input.ok) return input.status != null && emptyListRejects(input.status) ? "names" : "fatal";
  if (input.unreadable || !input.decision || input.decision === "empty" || input.decision === "stuck") return "names";
  if (input.decision === "end") return "list-done";
  return "list-more";
}

/** A page of a listing that is already known to page: advance, or this term (or the list) is finished. */
export function pageStep(decision: PageDecision): "next" | "stop" {
  return decision === "next" ? "next" : "stop";
}

export function overPageCap(page: number, cap: number): boolean {
  return page > cap;
}

/**
 * The date kept for a price. A later read of the same number does not move
 * it; a different number, or a first read, takes `now`.
 */
export function nextPriceReadAt(
  prev: { priceRial: number | null; priceReadAt: string | null } | null,
  priceRial: number | null,
  now: string,
): string {
  if (prev?.priceReadAt && prev.priceRial === priceRial) return prev.priceReadAt;
  return now;
}

/**
 * IRCs to mark withdrawn. A sync that did not finish, or that stopped early
 * on a page cap, marks nothing: the previous rows stay as they are.
 */
export function codesToWithdraw(
  existing: readonly { code: string; syncId: string | null }[],
  syncId: string,
  completed: boolean,
  truncated: boolean,
): string[] {
  if (!completed || truncated) return [];
  return existing.filter((row) => row.syncId !== syncId).map((row) => row.code);
}

/** No snapshot, or one older than 7 days. */
export function isStaleSnapshot(at: Date | null, now: number, windowMs = STALE_AFTER_MS): boolean {
  if (!at || Number.isNaN(at.getTime())) return true;
  return now - at.getTime() > windowMs;
}

/** Guard a desktop upload before advancing its cursor. A missing or partially
 * parsed set of cards is not evidence that the national register is empty. */
export function validDesktopPage(
  rows: { productCode: string; genericCode: string; titleFa: string; titleEn: string; brandOwner: string; licenseHolder: string; priceRial: number | null }[],
  text: string,
  limit: number,
): boolean {
  const cards = text.match(/صاحب\s*برند/g)?.length ?? 0;
  if (!rows.length) {
    return !cards && !/کد\s*ژنریک/.test(text) && /(یافت نشد|موردی یافت نگردید|نتیجه‌ای وجود ندارد|no results?|no records?)/i.test(text);
  }
  return rows.length <= limit && cards === rows.length && new Set(rows.map(d => d.productCode)).size === rows.length &&
    rows.every(d => /^\d{16}$/.test(d.productCode) && /^\d{1,12}$/.test(d.genericCode) &&
      !!(d.titleEn || d.titleFa) && !!d.brandOwner && !!d.licenseHolder &&
      (d.priceRial === null || (d.priceRial >= 0 && Number.isSafeInteger(d.priceRial))));
}
