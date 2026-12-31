/*
 * Fills the licensed-product snapshot from the Iran FDA register. Runs inside
 * the app process (the register answers on the national network, which is
 * where this server lives). One request every 4 seconds, never in parallel.
 * A failed run keeps every row already stored. Resume continues the same run,
 * so a finished run can still tell which IRCs it saw. Server only.
 */

import type { Pool, PoolClient } from "pg";
import { databaseConfigured, db, transaction } from "./db";
import { seedTerms } from "./drug-names";
import { fetchRegister, saveIranProducts, supplementIranName, type IranDrug } from "./iran-drugs";
import { NFI_ORIGIN, NFI_PAGE_SIZE } from "./nfi-api";
import {
  afterDiscoveryProbe,
  decidePage,
  initialCheckpoint,
  LIST_PAGE_CAP,
  NAME_PAGE_CAP,
  normalizeCheckpoint,
  overPageCap,
  type SyncCheckpoint,
} from "./iran-drug-sync-logic";
import { diagnose } from "./irc-http";

const PACE_MS = 4_000;
const FRESH_MS = 90_000;
const NIGHTLY_NAMES = 40;
const CAP_NOTE = "Stopped at the page cap, so no product was marked withdrawn. Resume continues from the same point.";

type Sql = Pool | PoolClient;

type Pull =
  | { ok: true; drugs: IranDrug[]; last: boolean; unreadable: boolean }
  | { ok: false; status: number | null; error: unknown };

type Run = { cp: SyncCheckpoint };

let nextAt = 0;
let paceTail: Promise<void> = Promise.resolve();

/** One register request at a time, at least 4 seconds after the previous one. */
function pace(): Promise<void> {
  const run = paceTail.then(async () => {
    const wait = Math.max(0, nextAt - Date.now());
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    nextAt = Date.now() + PACE_MS;
  });
  paceTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

let fullInflight = false;
let nightlyInflight = false;

/** Starts a full snapshot, or continues the unfinished one. Returns "busy" when a run is already live. */
export async function requestIranDrugSync(): Promise<"started" | "busy"> {
  if (!databaseConfigured() || fullInflight || nightlyInflight) return "busy";
  fullInflight = true;
  try {
    const claimed = await claimFull();
    if (claimed === "busy" || claimed === "idle") {
      fullInflight = false;
      return "busy";
    }
    void runFull(claimed.id, claimed.checkpoint).finally(() => {
      fullInflight = false;
    });
    return "started";
  } catch (error) {
    fullInflight = false;
    throw error;
  }
}

async function claimFull(resumeOnly = false): Promise<{ id: string; checkpoint: SyncCheckpoint } | "busy" | "idle"> {
  return transaction(async (client) => {
    await client.query("select pg_advisory_xact_lock(hashtext('iran-drug-full-sync'))");
    const { rows } = await client.query<{ id: string; status: string; heartbeat_at: Date; checkpoint: unknown }>(
      `select id::text, status, heartbeat_at, checkpoint
       from iran_drug_sync where kind = 'full' order by id desc limit 1 for update`,
    );
    const row = rows[0];
    const fresh = Boolean(row && row.status === "running" && Date.now() - new Date(row.heartbeat_at).getTime() < FRESH_MS);
    if (fresh) return "busy";
    // A home checkpoint is advanced only by its paired computer. A manual
    // server restart may supersede an abandoned home session, never inherit it.
    if (row?.status === "running" && (row.checkpoint as { home?: string } | null)?.home) {
      if (resumeOnly) return "busy";
      await client.query("update iran_drug_sync set status='failed', finished_at=now() where id=$1", [row.id]);
      row.status = "superseded";
    }
    if (row && (row.status === "failed" || row.status === "running")) {
      const cp = normalizeCheckpoint(row.checkpoint);
      await client.query(
        `update iran_drug_sync set status = 'running', heartbeat_at = now(), finished_at = null, error = null, strategy = $2 where id = $1`,
        [row.id, cp.strategy],
      );
      return { id: row.id, checkpoint: cp };
    }
    if (resumeOnly) return "idle";
    const cp = initialCheckpoint();
    const inserted = await client.query<{ id: string }>(
      `insert into iran_drug_sync (status, kind, strategy, checkpoint) values ('running', 'full', $1, $2::jsonb) returning id::text`,
      [cp.strategy, JSON.stringify(cp)],
    );
    return { id: inserted.rows[0].id, checkpoint: cp };
  });
}

async function loadSeen(id: string): Promise<Set<string>> {
  const { rows } = await (await db()).query<{ product_code: string }>(
    "select product_code from iran_drug_products where last_sync_id = $1",
    [id],
  );
  return new Set(rows.map((row) => row.product_code));
}

async function runFull(id: string, start: SyncCheckpoint): Promise<void> {
  const state: Run = { cp: start };
  try {
    const seen = await loadSeen(id);
    console.log(`iran drug sync ${id} from ${state.cp.strategy}`);
    if (state.cp.strategy === "discover-p1" || state.cp.strategy === "discover-p2") {
      const outcome = await discover(id, state, seen);
      if (outcome !== "continue") return;
    }
    if (state.cp.strategy === "list") {
      if (!(await runList(id, state, seen))) return;
      await complete(id, state.cp);
      return;
    }
    if (state.cp.strategy === "names") {
      if (!(await runNames(id, state, seen))) return;
      await complete(id, state.cp);
    }
  } catch (error) {
    await fail(id, state.cp, error);
  }
}

async function discover(id: string, state: Run, seen: Set<string>): Promise<"failed" | "done" | "continue"> {
  if (state.cp.strategy === "discover-p1") {
    const outcome = await probe(id, state, seen, "", 1);
    if (outcome === "failed" || outcome === "done") return outcome;
    if (outcome === "continue") return "continue";
  }
  if (state.cp.strategy === "discover-p2") {
    const outcome = await probe(id, state, seen, "", 2);
    if (outcome === "list-more" || outcome === "continue") return "continue";
    return outcome;
  }
  return "continue";
}

/** One empty-term page. "continue" means the name walk should start. */
async function probe(id: string, state: Run, seen: Set<string>, term: string, page: number): Promise<"failed" | "done" | "continue" | "list-more"> {
  const pulled = await pull(id, state, term, page);
  const decision = pulled.ok ? decidePage(pulled.drugs, NFI_PAGE_SIZE, seen) : null;
  const outcome = afterDiscoveryProbe({
    ok: pulled.ok,
    status: pulled.ok ? null : pulled.status,
    unreadable: pulled.ok && pulled.unreadable,
    decision,
  });
  if (outcome === "fatal") {
    await fail(id, state.cp, pulled.ok ? new Error("register page could not be read") : pulled.error);
    return "failed";
  }
  if (outcome === "names") {
    state.cp = { ...state.cp, strategy: "names", nameIndex: 0, namePage: 1 };
    await saveCheckpoint(id, state.cp);
    return "continue";
  }
  const next: SyncCheckpoint =
    outcome === "list-done"
      ? { ...state.cp, strategy: "list", listPage: page }
      : page === 1
        ? { ...state.cp, strategy: "discover-p2", listPage: 2 }
        : { ...state.cp, strategy: "list", listPage: page + 1 };
  await commitPage(id, state, pulled.ok ? pulled.drugs : [], next, seen, true, outcome === "list-done");
  return outcome === "list-done" ? "done" : "list-more";
}

async function runList(id: string, state: Run, seen: Set<string>): Promise<boolean> {
  while (!overPageCap(state.cp.listPage, LIST_PAGE_CAP)) {
    const page = state.cp.listPage;
    const pulled = await pull(id, state, "", page);
    if (!pulled.ok) {
      await fail(id, state.cp, pulled.error);
      return false;
    }
    if (pulled.unreadable) {
      await fail(id, state.cp, new Error("register page could not be read"));
      return false;
    }
    const decision = decidePage(pulled.drugs, NFI_PAGE_SIZE, seen);
    if (decision === "stuck") {
      await fail(id, state.cp, new Error("register repeated a page; keeping the previous snapshot"));
      return false;
    }
    if (decision === "empty") return true;
    const next = { ...state.cp, strategy: "list" as const, listPage: page + 1 };
    await commitPage(id, state, pulled.drugs, next, seen, true, false);
    if (decision === "end") return true;
  }
  state.cp = { ...state.cp, truncated: true };
  await saveCheckpoint(id, state.cp);
  return true;
}

async function runNames(id: string, state: Run, seen: Set<string>): Promise<boolean> {
  const names = seedTerms();
  while (state.cp.nameIndex < names.length) {
    const term = names[state.cp.nameIndex];
    const result = await readName(id, state, seen, term, true);
    if (result === "failed") return false;
  }
  return true;
}

/** Every page of one generic name. The checkpoint moves to the next name when the name is done. */
async function readName(id: string, state: Run, seen: Set<string>, term: string, tagSync: boolean): Promise<"ok" | "failed"> {
  let found = 0;
  // Repeats are judged within this name: a combination was often stored under another name already.
  const own = new Set<string>();
  while (!overPageCap(state.cp.namePage, NAME_PAGE_CAP)) {
    const page = state.cp.namePage;
    const pulled = await pull(id, state, term, page);
    if (!pulled.ok) {
      await fail(id, state.cp, pulled.error);
      return "failed";
    }
    if (pulled.unreadable) {
      await fail(id, state.cp, new Error(`register page for ${term} could not be read`));
      return "failed";
    }
    // An unreadable record on a full page does not make it the last page.
    const read = decidePage(pulled.drugs, NFI_PAGE_SIZE, own);
    const decision = pulled.last ? (read === "next" ? "end" : read) : read === "end" ? "next" : read;
    if (decision === "empty" || decision === "stuck") break;
    for (const drug of pulled.drugs) own.add(drug.productCode);
    found += pulled.drugs.filter((drug) => drug.productCode && !seen.has(drug.productCode)).length;
    const stop = decision === "end";
    const next: SyncCheckpoint = stop
      ? { ...state.cp, nameIndex: state.cp.nameIndex + 1, namePage: 1 }
      : { ...state.cp, namePage: page + 1 };
    await commitPage(id, state, pulled.drugs, next, seen, tagSync, false);
    if (stop) {
      await rememberTerm(term, found, tagSync ? id : null);
      return "ok";
    }
  }
  if (overPageCap(state.cp.namePage, NAME_PAGE_CAP)) state.cp = { ...state.cp, truncated: true };
  const next = { ...state.cp, nameIndex: state.cp.nameIndex + 1, namePage: 1 };
  await transaction(async (client) => {
    await rememberTerm(term, found, tagSync ? id : null, client);
    await writeCheckpoint(client, id, next);
  });
  state.cp = next;
  return "ok";
}

async function pull(id: string, state: Run, term: string, page: number): Promise<Pull> {
  for (let attempt = 0; ; attempt++) {
    await touch(id, state.cp);
    await pace();
    try {
      const { drugs, last } = await fetchRegister(term, page);
      return { ok: true, drugs, last, unreadable: false };
    } catch (error) {
      const { status, code } = (error ?? {}) as { status?: unknown; code?: string };
      const transient = [502, 503, 504].includes(Number(status)) ||
        ["ETIMEDOUT", "ECONNRESET", "EAI_AGAIN"].includes(code ?? "");
      if (attempt === 0 && transient) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        continue;
      }
      return { ok: false, status: typeof status === "number" ? status : null, error };
    }
  }
}

async function commitPage(
  id: string,
  state: Run,
  drugs: IranDrug[],
  next: SyncCheckpoint,
  seen: Set<string>,
  tagSync: boolean,
  finish: boolean,
): Promise<void> {
  await transaction(async (client) => {
    await saveIranProducts(client, drugs, { syncId: tagSync ? id : null, seenAt: null });
    if (finish) await finishRow(client, id, next);
    else await writeCheckpoint(client, id, next);
  });
  for (const drug of drugs) if (drug.productCode) seen.add(drug.productCode);
  state.cp = next;
}

async function complete(id: string, cp: SyncCheckpoint): Promise<void> {
  await transaction(async (client) => {
    await finishRow(client, id, cp);
  });
  console.log(`iran drug sync ${id} completed${cp.truncated ? " (truncated)" : ""}`);
}

async function finishRow(client: Sql, id: string, cp: SyncCheckpoint): Promise<void> {
  // A seed-name crawl cannot establish withdrawal from the national register.
  if (!cp.truncated && cp.strategy === "list") {
    await client.query(
      `update iran_drug_products set withdrawn_at = coalesce(withdrawn_at, now())
       where last_sync_id is distinct from $1::bigint`,
      [id],
    );
  }
  await client.query(
    `update iran_drug_sync
       set status = 'completed', finished_at = coalesce(finished_at, now()), heartbeat_at = now(),
           checkpoint = $2::jsonb, strategy = $3, error = $4,
           product_count = (select count(*)::int from iran_drug_products where last_sync_id = $1::bigint and withdrawn_at is null)
     where id = $1`,
    [id, JSON.stringify(cp), cp.strategy, cp.truncated ? CAP_NOTE : null],
  );
}

async function saveCheckpoint(id: string, cp: SyncCheckpoint): Promise<void> {
  const pool = await db();
  await writeCheckpoint(pool, id, cp);
}

async function writeCheckpoint(sql: Sql, id: string, cp: SyncCheckpoint): Promise<void> {
  await sql.query(
    `update iran_drug_sync
       set checkpoint = $2::jsonb, strategy = $3, heartbeat_at = now(),
           product_count = (select count(*)::int from iran_drug_products where last_sync_id = $1::bigint)
     where id = $1`,
    [id, JSON.stringify(cp), cp.strategy],
  );
}

async function touch(id: string, cp: SyncCheckpoint): Promise<void> {
  await (await db()).query(
    `update iran_drug_sync set heartbeat_at = now(), checkpoint = $2::jsonb, strategy = $3 where id = $1 and status = 'running'`,
    [id, JSON.stringify(cp), cp.strategy],
  );
}

async function rememberTerm(
  term: string,
  products: number,
  syncId: string | null,
  sql?: Sql,
): Promise<void> {
  const q = sql ?? (await db());
  await q.query(
    `insert into iran_drug_terms (term, fetched_at, products, last_sync_id) values ($1, now(), $2, $3::bigint)
     on conflict (term) do update set fetched_at = now(), products = excluded.products,
       last_sync_id = coalesce(excluded.last_sync_id, iran_drug_terms.last_sync_id)`,
    [term, products, syncId],
  );
}

async function fail(id: string, cp: SyncCheckpoint, error: unknown): Promise<void> {
  // An NFI page is partial. Keep the IRC checkpoint and never run withdrawal on it.
  const diagnostic = await describeFailure(error);
  let saved = 0;
  let unavailable = false;
  try {
    const catalogue = seedTerms();
    const start = (Math.floor(Date.now() / 86400000) * 3) % Math.max(1, catalogue.length);
    const rotating = catalogue.slice(start).concat(catalogue.slice(0, start)).slice(0, 3);
    for (const name of new Set(["epinephrine", "clopidogrel", "metformin", ...rotating])) {
      await pace();
      saved += await supplementIranName(name);
    }
  } catch {
    unavailable = true;
  }
  const text = diagnostic + "\nTTAC partial refresh: " + saved + " saved" + (unavailable ? " (interrupted)" : "");
  console.error(`iran drug sync ${id} stopped`, text);
  await (await db())
    .query(
      `update iran_drug_sync
         set status = 'failed', finished_at = now(), heartbeat_at = now(), error = $2, checkpoint = $3::jsonb, strategy = $4
       where id = $1 and status = 'running'`,
      [id, text, JSON.stringify(cp), cp.strategy],
    )
    .catch((writeError) => console.error("iran drug sync failure was not stored", writeError));
}

async function describeFailure(error: unknown): Promise<string> {
  const status = (error as { status?: number })?.status;
  const code = (error as { code?: string })?.code;
  const message = error instanceof Error ? error.message : String(error);
  const lines = [`${status ? `HTTP ${status}` : (code ?? "error")}: ${message}`];
  try {
    lines.push(...(await diagnose(new URL(NFI_ORIGIN).hostname)));
  } catch (diagnoseError) {
    lines.push(`diagnose failed: ${diagnoseError instanceof Error ? diagnoseError.message : String(diagnoseError)}`);
  }
  return lines.join("\n").slice(0, 4000);
}

/**
 * Re-reads the generic names whose prices were read longest ago. Stops at the
 * first error. An unfinished full sync takes priority over nightly name updates.
 */
export async function refreshOldestIranNames(limit = NIGHTLY_NAMES): Promise<number> {
  if (!databaseConfigured() || fullInflight || nightlyInflight) return 0;
  nightlyInflight = true;
  try {
    return await refreshOldest(limit);
  } finally {
    nightlyInflight = false;
  }
}

async function refreshOldest(limit: number): Promise<number> {
  const pool = await db();
  // Under the same lock as a manual start, resume only a failed or abandoned run.
  // Never create a full scan on the daily clock or compete with a fresh worker.
  const pending = await claimFull(true);
  if (pending === "busy") return 0;
  if (pending !== "idle") {
    await runFull(pending.id, pending.checkpoint);
    return 0;
  }
  const terms = await oldestTerms(limit);
  if (!terms.length) return 0;
  const inserted = await pool.query<{ id: string }>(
    `insert into iran_drug_sync (status, kind, strategy, checkpoint) values ('running', 'nightly', 'names', '{}') returning id::text`,
  );
  const id = inserted.rows[0].id;
  const state: Run = { cp: { ...initialCheckpoint(), strategy: "names" } };
  let done = 0;
  try {
    for (const term of terms) {
      state.cp = { ...state.cp, nameIndex: done, namePage: 1, strategy: "names" };
      const seen = new Set<string>();
      const result = await readName(id, state, seen, term, false);
      if (result === "failed") return done;
      done++;
    }
    await pool.query(
      `update iran_drug_sync set status = 'completed', finished_at = now(), heartbeat_at = now(), product_count = $2, error = null where id = $1`,
      [id, done],
    );
    return done;
  } catch (error) {
    await fail(id, state.cp, error);
    return done;
  }
}

async function oldestTerms(limit: number): Promise<string[]> {
  const { rows } = await (await db()).query<{ term: string }>(
    `select term from iran_drug_terms where term <> '' order by fetched_at asc nulls first limit $1`,
    [limit],
  );
  const out = rows.map((row) => row.term);
  if (out.length >= limit) return out;
  const have = new Set(out);
  for (const term of seedTerms()) {
    if (out.length >= limit) break;
    if (!have.has(term)) out.push(term);
  }
  return out;
}
