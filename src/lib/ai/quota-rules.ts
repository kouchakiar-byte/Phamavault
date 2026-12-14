import { createHash } from "node:crypto";
import type { AiLimits } from "./types";

export type Usage = { requests: number; tokens: number; costMicro: number };
export type QuotaReason = "requests" | "tokens" | "cost";

/** Calendar day in Asia/Tehran, as YYYY-MM-DD with English digits. */
export function tehranDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function actorKey(userId: string | null, ip: string): string {
  if (userId) return `u:${userId}`;
  return `ip:${createHash("sha256").update(`pv-ai:${ip}`).digest("hex").slice(0, 32)}`;
}

export function decideQuota(usage: Usage, limits: Pick<AiLimits, "dailyRequests" | "dailyTokens" | "dailyUsdMicro">, enforceCost: boolean): QuotaReason | "ok" {
  if (usage.requests >= limits.dailyRequests) return "requests";
  if (usage.tokens >= limits.dailyTokens) return "tokens";
  if (enforceCost && limits.dailyUsdMicro > 0 && usage.costMicro >= limits.dailyUsdMicro) return "cost";
  return "ok";
}
