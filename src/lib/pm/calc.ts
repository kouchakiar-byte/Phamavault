/**
 * Pure calculations for the R&D project workspace: Jalali dates, the ICH Q1A(R2)
 * pull-point schedule, % w/w, RPN and the f1/f2 dissolution factors.
 * Dates use the arithmetic calendar from the approved design (no ICU dependency).
 */

export type YMD = { y: number; m: number; d: number };

const DAY = 86400000;

export function parseISO(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, m: mo, d };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const isoOf = (g: YMD) => `${g.y}-${pad2(g.m)}-${pad2(g.d)}`;

export function gregorianToJalali(gy: number, gm: number, gd: number): YMD {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gdm[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  if (days < 186) return { y: jy, m: 1 + Math.floor(days / 31), d: 1 + (days % 31) };
  return { y: jy, m: 7 + Math.floor((days - 186) / 30), d: 1 + ((days - 186) % 30) };
}

/** Gregorian date of a Jalali day, or null when that Jalali day does not exist. */
export function jalaliToGregorian(jy: number, jm: number, jd: number): YMD | null {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return null;
  if (jy < 1200 || jy > 1600 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  if (jm > 6 && jd > 30) return null;
  const target = jy * 10000 + jm * 100 + jd;
  // A Jalali year runs from late March of (jy + 621) to late March of the next year.
  let lo = Date.UTC(jy + 621, 2, 1);
  let hi = Date.UTC(jy + 622, 3, 1);
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / DAY / 2) * DAY;
    const g = ymdFromUtc(mid);
    const j = gregorianToJalali(g.y, g.m, g.d);
    const v = j.y * 10000 + j.m * 100 + j.d;
    if (v === target) return g;
    if (v < target) lo = mid + DAY;
    else hi = mid - DAY;
  }
  return null;
}

function ymdFromUtc(t: number): YMD {
  const dt = new Date(t);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/** Latin digits for Persian and Arabic ones, and a Persian decimal mark. */
export function latinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫]/g, ".");
}

/** 1405/9/25, 1405-09-25 or Persian digits → Gregorian YMD, or null. */
export function parseJalali(text: string): YMD | null {
  const s = latinDigits(text).trim();
  const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(s);
  if (!m) return null;
  return jalaliToGregorian(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function toJalaliString(iso: string): string {
  const g = parseISO(iso);
  if (!g) return "";
  const j = gregorianToJalali(g.y, g.m, g.d);
  return `${j.y}/${pad2(j.m)}/${pad2(j.d)}`;
}

export function addMonths(g: YMD, n: number): YMD {
  const total = g.y * 12 + (g.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { y, m, d: Math.min(g.d, dim) };
}

export function addDaysIso(iso: string, days: number): string {
  const g = parseISO(iso);
  if (!g) return iso;
  return isoOf(ymdFromUtc(Date.UTC(g.y, g.m - 1, g.d) + days * DAY));
}

export function dayNumber(g: YMD): number {
  return Math.floor(Date.UTC(g.y, g.m - 1, g.d) / DAY);
}

/** Whole days from `today` (YYYY-MM-DD) to `iso`. Negative when `iso` is earlier. */
export function daysBetween(today: string, iso: string): number | null {
  const a = parseISO(today);
  const b = parseISO(iso);
  if (!a || !b) return null;
  return dayNumber(b) - dayNumber(a);
}

export const LONG_TERM_MONTHS = [0, 3, 6, 9, 12, 18, 24, 36] as const;
export const ACCELERATED_MONTHS = [0, 3, 6] as const;

export type PullKind = "long" | "acc";
export type PullPoint = { kind: PullKind; month: number; date: string };

/** ICH Q1A(R2) pull points from a Gregorian start date. Month 0 is the start itself. */
export function stabilitySchedule(startIso: string, useLong: boolean, useAcc: boolean): PullPoint[] {
  const start = parseISO(startIso);
  if (!start) return [];
  const rows: PullPoint[] = [];
  if (useLong) for (const month of LONG_TERM_MONTHS) rows.push({ kind: "long", month, date: isoOf(addMonths(start, month)) });
  if (useAcc) for (const month of ACCELERATED_MONTHS) rows.push({ kind: "acc", month, date: isoOf(addMonths(start, month)) });
  return rows.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "long" ? -1 : 1));
}

export const pullKey = (kind: PullKind, month: number) => `${kind}-${month}`;

/** mg of one ingredient as a percent of the unit total. Empty or non-numeric mg is NaN. */
export function percentWw(mg: number, total: number): number {
  if (!Number.isFinite(mg) || !Number.isFinite(total) || total <= 0) return NaN;
  return (mg / total) * 100;
}

export function sumMg(values: readonly number[]): number {
  return values.reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0);
}

/** RPN = Severity × Occurrence × Detection. Scores outside 1–10 are rejected. */
export function rpn(s: number, o: number, d: number): number | null {
  if (![s, o, d].every((n) => Number.isInteger(n) && n >= 1 && n <= 10)) return null;
  return s * o * d;
}

export type RpnBand = "low" | "mid" | "high";

/**
 * Colour band for an RPN against workspace thresholds.
 * These thresholds are a local convention, not a regulatory limit.
 */
export function rpnBand(value: number, mid: number, high: number): RpnBand {
  if (value >= high) return "high";
  if (value >= mid) return "mid";
  return "low";
}

export type DissPoint = { t: number; r: number; x: number };

export type DissolutionResult = {
  n: number;
  f2: number;
  f1: number;
  /** Points with time > 0 used in the factors. */
  used: DissPoint[];
  /** How many used points have both profiles above 85%. */
  above85: number;
  atLeast3: boolean;
  singlePointAbove85: boolean;
};

/**
 * f2 and f1 from mean % dissolved. Time zero is excluded.
 * f2 = 50·log10([1 + (1/n)·Σ(R − T)²]^(−0.5)·100)
 * f1 = 100·Σ|R − T| / ΣR
 */
export function dissolutionFactors(points: readonly DissPoint[]): DissolutionResult | null {
  const used = points.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.r) && Number.isFinite(p.x) && p.t > 0);
  const n = used.length;
  if (n === 0) return null;
  const ssd = used.reduce((a, p) => a + (p.r - p.x) ** 2, 0);
  const f2 = 50 * Math.log10((1 + ssd / n) ** -0.5 * 100);
  const sumAbs = used.reduce((a, p) => a + Math.abs(p.r - p.x), 0);
  const sumR = used.reduce((a, p) => a + p.r, 0);
  const f1 = sumR > 0 ? (sumAbs / sumR) * 100 : NaN;
  const above85 = used.filter((p) => p.r > 85 && p.x > 85).length;
  return { n, f2, f1, used, above85, atLeast3: n >= 3, singlePointAbove85: above85 <= 1 };
}

export function parseNumber(raw: string): number {
  const v = Number(latinDigits(String(raw)).replace(/,/g, "").trim());
  return Number.isFinite(v) ? v : NaN;
}
