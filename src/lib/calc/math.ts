/** Shared numeric helpers for the pharmaceutical calculators. Pure TypeScript, safe in the browser and in React Native. */

export const DASH = "–";

export const num = (s: string | undefined) => parseFloat(s ?? "");

/** Fixed decimals, or an en dash when the value is not a finite number. */
export const fixed = (x: number, digits = 2) => (Number.isFinite(x) ? x.toFixed(digits) : DASH);

/** Up to five significant figures without trailing zeros. */
export const sig = (x: number) => (Number.isFinite(x) ? String(Number(x.toPrecision(5))) : DASH);

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Sample standard deviation (n − 1). */
export function sd(xs: number[]) {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Parse a list of numbers typed with spaces, commas or new lines; Persian and Arabic digits are accepted. */
export function parseList(s: string | undefined): number[] {
  const latin = (s ?? "")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".");
  return latin
    .split(/[\s,;،]+/)
    .filter(Boolean)
    .map(Number);
}

export const validList = (xs: number[]) => xs.length > 0 && xs.every(Number.isFinite);

/** 1.2 × 10⁻⁶ style, for very small or large numbers. */
export function sci(x: number) {
  if (!Number.isFinite(x)) return DASH;
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 4) return sig(x);
  const m = x / 10 ** e;
  const sup = String(e).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
  return `${fixed(m, 2)} × 10${sup}`;
}

/** ln Γ(x), Lanczos approximation. */
function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let s = 1.000000000190015;
  for (const ci of c) s += ci / ++y;
  return -t + Math.log((2.5066282746310005 * s) / x);
}

function betacf(a: number, b: number, x: number): number {
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
  let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
    c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
    c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}

function incBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

function tCdf(t: number, df: number): number {
  const p = 0.5 * incBeta(df / 2, 0.5, df / (df + t * t));
  return t >= 0 ? 1 - p : p;
}

/** One-sided quantile t(p, df) by bisection. */
export function tQuantile(p: number, df: number): number {
  let lo = 0, hi = 1000;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function erf(x: number) {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

export const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

export type Locale = "fa" | "en";
export type Bi = { en: string; fa: string };
export type Values = Record<string, string>;
export type CalcResult = { label: Bi; value: string; hidden?: boolean };
export type CalcOutput = { results: CalcResult[]; message: string };

export const bi = (en: string, fa: string): Bi => ({ en, fa });
export const pick = (text: Bi, locale: Locale) => text[locale];

export const badInput = (locale: Locale) =>
  locale === "fa" ? "در همه خانه‌ها عدد معتبر وارد کنید." : "Enter valid numbers in every field.";
