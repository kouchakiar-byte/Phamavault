import { createHmac, randomBytes } from "node:crypto";

// Only content reads compete for this budget. Never interfere with form
// submissions, sign-in, account management, billing or background jobs.
const DATA = /^\/api\/(search|iran-drugs|orange-book|suppliers|free-handbooks)(?:\/|$)/;
const PRIVATE = /^\/(?:fa|en)\/(?:admin|account|login|register|auth|pay|checkout|payment|profile|dashboard|rnd|reset-password|forgot-password|verify)(?:\/|$)/i;
export function contentRead(path: string, method: string) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (path.startsWith("/api/")) return DATA.test(path);
  return !PRIVATE.test(path) && (path === "/" || /^\/(fa|en)(\/|$)/.test(path));
}

type Hit = { time: number; fingerprint: string; kind: "search" | "page" | "prefetch" };
type Bucket = { hits: Hit[]; until: number; touched: number };
export type Traffic = { path: string; params: URLSearchParams; ip: string; guest?: string; prefetch: boolean };
const MINUTE = 60_000;
const secret = randomBytes(32);
const id = (value: string) => createHmac("sha256", secret).update(value).digest("hex").slice(0, 24);

/** One bounded sliding window per browser plus a looser shared network budget.
 * Keep only keyed digests in memory. Do not persist addresses or search text. */
export function createCollectionGuard(capacity = 8000) {
  const buckets = new Map<string, Bucket>();
  function count(key: string, hit: Hit, network: boolean): number {
    const now = hit.time;
    const b = buckets.get(key) ?? { hits: [], until: 0, touched: now };
    if (now < b.until) return Math.ceil((b.until - now) / 1000);
    buckets.delete(key);
    if (buckets.size >= capacity) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    buckets.set(key, b);
    b.touched = now;
    while (b.hits.length && b.hits[0].time <= now - MINUTE) b.hits.shift();
    b.hits.push(hit);
    const scale = network ? 5 : 1;
    let suspicious = b.hits.length > 300 * scale;
    if (!suspicious && b.hits.length >= 24 * scale) {
      const recent = new Set<string>();
      const distinct = new Set<string>();
      let burst = 0;
      for (const h of b.hits) {
        if (h.time > now - 10_000) burst++;
        if (h.kind !== hit.kind) continue;
        distinct.add(h.fingerprint);
        if (h.time > now - 10_000) recent.add(h.fingerprint);
      }
      // Next.js can preload many visible links without a single click.
      const [short, long] = hit.kind === "prefetch" ? [120, 240] : hit.kind === "search" ? [35, 110] : [24, 75];
      suspicious = recent.size >= short * scale || distinct.size >= long * scale || burst >= 180 * scale;
    }
    if (!suspicious) return 0;
    b.hits.length = 0;
    const seconds = network ? 60 : 300;
    b.until = now + seconds * 1000;
    return seconds;
  }

  let sweep = 0;
  return (r: Traffic, now = Date.now()): number => {
    if (now >= sweep) {
      sweep = now + MINUTE;
      for (const [key, b] of buckets) if (b.until <= now && b.touched <= now - MINUTE) buckets.delete(key);
    }
    const path = r.path.replace(/\/+$/, "").toLowerCase();
    const search = /\/search$/.test(path) || (path.startsWith("/api/") && !path.startsWith("/api/free-handbooks"));
    const terms = ["q", "page", "scope", "cat", "type"].map(k => (r.params.get(k) ?? "").slice(0, 160).trim().toLowerCase());
    const hit: Hit = {
      time: now,
      kind: search ? "search" : r.prefetch ? "prefetch" : "page",
      fingerprint: id(JSON.stringify([path, ...terms])),
    };
    const address = r.ip && r.ip !== "unknown" ? id(r.ip) : "";
    const visitor = r.guest ? "g:" + id(r.guest) : address ? "anon:" + address : "";
    if (visitor) {
      const wait = count(visitor, hit, false);
      if (wait) return wait;
    }
    return address ? count("net:" + address, hit, true) : 0;
  };
}

export const collectionGuard = createCollectionGuard();
