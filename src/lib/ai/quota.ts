import { databaseConfigured, db } from "@/lib/db";
import { aiLimits } from "./config";
import { actorKey, decideQuota, tehranDay, type QuotaReason, type Usage } from "./quota-rules";
import type { AiLimits } from "./types";

export { actorKey, decideQuota, tehranDay };
export type { QuotaReason, Usage };

type Mem = { day: string; rows: Map<string, Usage> };
const g = globalThis as unknown as { pvAiUse?: Mem };

function memoryBucket(actor: string): Usage {
  const day = tehranDay();
  if (!g.pvAiUse || g.pvAiUse.day !== day) g.pvAiUse = { day, rows: new Map() };
  let row = g.pvAiUse.rows.get(actor);
  if (!row) {
    row = { requests: 0, tokens: 0, costMicro: 0 };
    g.pvAiUse.rows.set(actor, row);
  }
  return row;
}

export type Reservation = {
  ok: true;
  remainingAfter: number;
  finish: (spent: { tokens: number; costMicro: number } | null) => Promise<void>;
};

async function reserveMemory(actor: string, limits: AiLimits, enforceCost: boolean): Promise<Reservation | { ok: false; reason: QuotaReason }> {
  const row = memoryBucket(actor);
  const decision = decideQuota(row, limits, enforceCost);
  if (decision !== "ok") return { ok: false, reason: decision };
  row.requests += 1;
  return {
    ok: true,
    remainingAfter: Math.max(0, limits.dailyRequests - row.requests),
    finish: async (spent) => {
      if (!spent) {
        row.requests = Math.max(0, row.requests - 1);
        return;
      }
      row.tokens += spent.tokens;
      row.costMicro += spent.costMicro;
    },
  };
}

async function reserveDb(actor: string, limits: AiLimits, enforceCost: boolean): Promise<Reservation | { ok: false; reason: QuotaReason }> {
  const day = tehranDay();
  const pool = await db();
  const { rows } = await pool.query<{ requests: number; tokens: number; cost_micro: string }>(
    "select requests, tokens, cost_micro from ai_usage where actor = $1 and day = $2",
    [actor, day],
  );
  const current: Usage = {
    requests: rows[0]?.requests ?? 0,
    tokens: rows[0]?.tokens ?? 0,
    costMicro: Number(rows[0]?.cost_micro ?? 0),
  };
  const decision = decideQuota(current, limits, enforceCost);
  if (decision !== "ok") return { ok: false, reason: decision };
  await pool.query(
    `insert into ai_usage (actor, day, requests, tokens, cost_micro) values ($1, $2, 1, 0, 0)
     on conflict (actor, day) do update set requests = ai_usage.requests + 1`,
    [actor, day],
  );
  return {
    ok: true,
    remainingAfter: Math.max(0, limits.dailyRequests - current.requests - 1),
    finish: async (spent) => {
      if (!spent) {
        await pool.query("update ai_usage set requests = greatest(requests - 1, 0) where actor = $1 and day = $2", [actor, day]);
        return;
      }
      await pool.query("update ai_usage set tokens = tokens + $3, cost_micro = cost_micro + $4 where actor = $1 and day = $2", [
        actor,
        day,
        spent.tokens,
        spent.costMicro,
      ]);
    },
  };
}

export async function reserveRequest(
  actor: string,
  enforceCost: boolean,
  limits: AiLimits = aiLimits(),
): Promise<Reservation | { ok: false; reason: QuotaReason }> {
  if (!databaseConfigured()) return reserveMemory(actor, limits, enforceCost);
  try {
    return await reserveDb(actor, limits, enforceCost);
  } catch (error) {
    console.error("ai quota", error instanceof Error ? error.name : "db");
    return reserveMemory(actor, limits, enforceCost);
  }
}

export type RequestLog = {
  actor: string;
  slot: string | null;
  fallback: boolean;
  status: string;
  inputTokens: number | null;
  outputTokens: number | null;
  latencyMs: number;
  attachments: number;
  detail: string | null;
};

export async function logRequest(row: RequestLog): Promise<void> {
  const detail = row.detail?.slice(0, 80) ?? null;
  if (!databaseConfigured()) {
    console.info(
      JSON.stringify({
        event: "ai_request",
        slot: row.slot,
        fallback: row.fallback,
        status: row.status,
        inputTokens: row.inputTokens,
        outputTokens: row.outputTokens,
        latencyMs: row.latencyMs,
        attachments: row.attachments,
        detail,
      }),
    );
    return;
  }
  try {
    await (await db()).query(
      `insert into ai_requests (actor, slot, fallback, status, input_tokens, output_tokens, latency_ms, attachments, detail)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [row.actor, row.slot, row.fallback, row.status, row.inputTokens, row.outputTokens, row.latencyMs, row.attachments, detail],
    );
  } catch (error) {
    console.error("ai log", error instanceof Error ? error.name : "db");
  }
}
