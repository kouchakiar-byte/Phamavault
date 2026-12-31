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

type Kind = "page" | "search" | "prefetch" | "download";
type Bucket = {
  recent: Map<string, number>;
  minute: Map<string, number>;
  times: number[];
  until: number;
  touched: number;
};
export type Traffic = { path: string; params: URLSearchParams; ip: string; guest?: string; prefetch: boolean };
const MINUTE = 60_000;
const secret = randomBytes(32);
const id = (value: string) => createHmac("sha256", secret).update(value).digest("hex").slice(0, 24);

// Flight headers can be stripped in Proxy. Browser fetch metadata is a hint
// for choosing a bounded budget, never an exemption or proof of identity.
export function backgroundRead(headers: Headers) {
  return headers.has("next-router-prefetch") || headers.has("next-router-segment-prefetch")
    || [headers.get("purpose"), headers.get("sec-purpose")].some(value => value?.includes("prefetch"))
    || (headers.get("sec-fetch-site") === "same-origin" && headers.get("sec-fetch-dest") === "empty");
}

const limits = {
  page:     { distinct10: 60, distinct60: 180, total10: 240, total60: 900 },
  prefetch: { distinct10: 240, distinct60: 480, total10: 600, total60: 1500 },
  search:   { distinct10: 35, distinct60: 110, total10: 180, total60: 300 },
  download: { distinct10: 24, distinct60: 75, total10: 180, total60: 300 },
};

// Keep the most recent visit to each target in chronological order.
// Each entry is removed once, without rebuilding two sets on every read.
function record(window: Map<string, number>, key: string, now: number, duration: number) {
  for (const [target, time] of window) {
    if (time > now - duration) break;
    window.delete(target);
  }
  window.delete(key);
  window.set(key, now);
}

export function createCollectionGuard(capacity = 8000) {
  const buckets = new Map<string, Bucket>();
  function count(key: string, kind: Kind, fingerprint: string, now: number, network: boolean): number {
    const b: Bucket = buckets.get(key) ?? { recent: new Map(), minute: new Map(), times: [], until: 0, touched: now };
    if (now < b.until) return Math.ceil((b.until - now) / 1000);
    buckets.delete(key);
    if (buckets.size >= capacity) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    buckets.set(key, b);
    b.touched = now;
    const scale = network ? 8 : 1;
    const rule = limits[kind];
    record(b.recent, fingerprint, now, 10_000);
    record(b.minute, fingerprint, now, MINUTE);
    const times = b.times;
    while (times.length && times[0] <= now - MINUTE) times.shift();
    times.push(now);
    const burst = times.length >= rule.total10 * scale && times[times.length - rule.total10 * scale] > now - 10_000;
    if (!burst && times.length <= rule.total60 * scale &&
        b.recent.size < rule.distinct10 * scale && b.minute.size < rule.distinct60 * scale) return 0;
    b.recent.clear();
    b.minute.clear();
    times.length = 0;
    const seconds = kind === "page" || kind === "prefetch" ? 5 : network ? 60 : 300;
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
    // API searches and downloads keep their own limits even with prefetch headers.
    const kind: Kind = path.startsWith("/api/free-handbooks") ? "download"
      : path.startsWith("/api/") ? "search" : r.prefetch ? "prefetch" : "page";
    const terms = ["q", "page", "scope", "cat", "type"].map(k => (r.params.get(k) ?? "").slice(0, 160).trim().toLowerCase());
    const fingerprint = id(JSON.stringify([path, ...terms]));
    const address = r.ip && r.ip !== "unknown" ? id(r.ip) : "";
    const visitor = r.guest ? "g:" + id(r.guest) : address ? "anon:" + address : "";
    if (visitor) {
      const wait = count(kind + ":" + visitor, kind, fingerprint, now, false);
      if (wait) return wait;
    }
    return address ? count(kind + ":net:" + address, kind, fingerprint, now, true) : 0;
  };
}

export const collectionGuard = createCollectionGuard();
