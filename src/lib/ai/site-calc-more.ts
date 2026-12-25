/**
 * Additional deterministic calculators. Equations match the site tools in
 * src/components/calculators.tsx and src/components/calc/*.
 */

import { pedDrugs } from "@/content/pharmacy-tools";
import type { SiteCalculation } from "./site-calc.ts";

const RULES = `Authoritative calculation block from the PharmaVault calculators on this site.
Explain these figures. Do not recalculate them, round them differently, or add a limit that is not written here.
This block is not a numbered knowledge-base passage. Do not cite it as [n].
Say that the figures come from the site calculator named in the block.`;

function pack(title: string, lines: string[]): SiteCalculation {
  return { title, prompt: `${RULES}\n\n${title}\n${lines.join("\n")}` };
}

function num(raw: string): number {
  return Number(raw.replace(",", "."));
}

function list(blob: string): number[] {
  return blob
    .split(/[\s,،;]+/)
    .map(num)
    .filter((value) => Number.isFinite(value));
}

function sampleSd(xs: number[]): number {
  const mean = xs.reduce((sum, value) => sum + value, 0) / xs.length;
  return Math.sqrt(xs.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (xs.length - 1));
}

export function parseHlb(text: string): SiteCalculation | null {
  if (!/\bhlb\b|امولسیون/i.test(text)) return null;
  const lo = text.match(/(?:low(?:-hlb)?|hlb[_\s-]*low|پایین|span)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const hi = text.match(/(?:high(?:-hlb)?|hlb[_\s-]*high|بالا|tween)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const req = text.match(/(?:required|نیاز|موردنیاز|target)\s*(?:hlb)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const mass = text.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
  const pair = [...text.matchAll(/hlb\s*[:=]?\s*(\d+(?:[.,]\d+)?)/gi)].map((row) => num(row[1]));
  const low = lo ? num(lo[1]) : pair[0];
  const high = hi ? num(hi[1]) : pair[1];
  const required = req ? num(req[1]) : pair[2];
  if (!(high > low) || !Number.isFinite(required) || required < low || required > high) return null;
  const fraction = (required - low) / (high - low);
  const total = mass ? num(mass[1]) : 0;
  const lines = [
    `Low-HLB emulsifier: ${low}`,
    `High-HLB emulsifier: ${high}`,
    `Required HLB: ${required}`,
    `High-HLB fraction = (required − low) / (high − low) = ${fraction}`,
    `Low-HLB percent: ${(1 - fraction) * 100}%`,
    `High-HLB percent: ${fraction * 100}%`,
  ];
  if (total > 0) {
    lines.push(`Low-HLB mass: ${(1 - fraction) * total} g`);
    lines.push(`High-HLB mass: ${fraction * total} g`);
  }
  return pack("HLB blending (site calculator)", lines);
}

export function parseIso(text: string): SiteCalculation | null {
  if (!/isotonic|ایزوتون|معادل سدیم|e-?value|NaCl equivalent/i.test(text)) return null;
  const conc = text.match(/(\d+(?:[.,]\d+)?)\s*%/);
  const eDrug = text.match(/(?:\bE\b|معادل)\s*(?:of the drug|دارو)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const vol = text.match(/(\d+(?:[.,]\d+)?)\s*mL/i);
  const eAgent = text.match(/(?:agent|تنظیم‌کننده|NaCl)\s*(?:E)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  if (!conc || !eDrug || !vol) return null;
  const c = num(conc[1]);
  const e = num(eDrug[1]);
  const v = num(vol[1]);
  const ea = eAgent ? num(eAgent[1]) : 1;
  if (!(c >= 0) || !(e >= 0) || !(v > 0) || !(ea > 0)) return null;
  const need = 0.009 * v;
  const drug = (c / 100) * v * e;
  const add = (need - drug) / ea;
  return pack("Isotonicity by sodium chloride equivalent (site calculator)", [
    `Drug concentration: ${c}% w/v`,
    `E of the drug: ${e}`,
    `Volume: ${v} mL`,
    `E of the tonicity agent: ${ea}`,
    `NaCl for isotonicity alone = 0.009 × V = ${Number(need.toFixed(6))} g`,
    `NaCl equivalent of the drug = (c/100) × V × E = ${Number(drug.toFixed(6))} g`,
    `Tonicity agent to add = (0.009 × V − drug × E) / E_agent = ${Number(add.toFixed(6))} g`,
    add < 0 ? "The drug alone makes the solution hypertonic." : add === 0 ? "The solution is already isotonic." : "Agent mass is positive, so more tonicity agent is required.",
  ]);
}

export function parseBuf(text: string): SiteCalculation | null {
  if (!/henderson|hasselbalch|بافر|buffer|pKa/i.test(text)) return null;
  const pk = text.match(/pKa\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const ph = text.match(/\bpH\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const conc = text.match(/(\d+(?:[.,]\d+)?)\s*mM/i);
  const vol = text.match(/(\d+(?:[.,]\d+)?)\s*mL/i);
  if (!pk || !ph || !conc) return null;
  const pKa = num(pk[1]);
  const pH = num(ph[1]);
  const c = num(conc[1]);
  const v = vol ? num(vol[1]) : 0;
  if (![pKa, pH, c].every(Number.isFinite) || !(c >= 0)) return null;
  const ratio = 10 ** (pH - pKa);
  const base = (c * ratio) / (1 + ratio);
  const acid = c / (1 + ratio);
  const lines = [
    `pKa: ${pKa}`,
    `Target pH: ${pH}`,
    `Total buffer: ${c} mM`,
    `Base : acid ratio = 10^(pH − pKa) = ${ratio} : 1`,
    `Conjugate base: ${base} mM`,
    `Acid form: ${acid} mM`,
  ];
  if (v > 0) {
    lines.push(`Volume: ${v} mL`);
    lines.push(`Base amount: ${(base * v) / 1000} mmol`);
    lines.push(`Acid amount: ${(acid * v) / 1000} mmol`);
  }
  if (Math.abs(pH - pKa) > 1) lines.push("Target pH is more than 1 unit from the pKa, so buffer capacity will be weak.");
  return pack("Buffer design, Henderson–Hasselbalch (site calculator)", lines);
}

export function parseF2(text: string): SiteCalculation | null {
  if (!/\bf2\b|similarity factor|فاکتور تشابه|فاکتور تفاوت|\bf1\b/i.test(text)) return null;
  const ref = text.match(/(?:reference|مرجع|R)\s*[:=]?\s*((?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){2,}\d+(?:[.,]\d+)?)/i);
  const test = text.match(/(?:test|آزمون|T)\s*[:=]?\s*((?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){2,}\d+(?:[.,]\d+)?)/i);
  if (!ref || !test) return null;
  const r = list(ref[1]);
  const t = list(test[1]);
  if (r.length !== t.length || r.length < 3) return null;
  const n = r.length;
  const sum2 = r.reduce((sum, value, i) => sum + (value - t[i]) ** 2, 0);
  const f2 = 50 * Math.log10(100 / Math.sqrt(1 + sum2 / n));
  const f1 = (r.reduce((sum, value, i) => sum + Math.abs(value - t[i]), 0) / r.reduce((sum, value) => sum + value, 0)) * 100;
  return pack("Dissolution similarity factor f2 (site calculator)", [
    `Reference % dissolved: ${r.join(" ")}`,
    `Test % dissolved: ${t.join(" ")}`,
    `n: ${n}`,
    `f2 = 50 × log{[1 + (1/n) Σ(R − T)²]^−0.5 × 100} = ${f2}`,
    `f1 = ${f1}`,
    f2 >= 50 ? "Similar (f2 ≥ 50) on this site calculator." : "Not similar (f2 < 50) on this site calculator.",
    "f2 is not valid when more than one mean value is above 85% dissolved for a product.",
  ]);
}

export function parseUdu(text: string): SiteCalculation | null {
  if (!/content uniformity|یکنواختی محتوا|acceptance value|\bAV\b|USP\s*<905>/i.test(text)) return null;
  const blob = text.match(/(?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){9,}\d+(?:[.,]\d+)?/);
  if (!blob) return null;
  const xs = list(blob[0]);
  if (xs.length !== 10 && xs.length !== 30) return null;
  const mean = xs.reduce((sum, value) => sum + value, 0) / xs.length;
  const sd = sampleSd(xs);
  const M = mean < 98.5 ? 98.5 : mean > 101.5 ? 101.5 : mean;
  const k = xs.length === 10 ? 2.4 : 2.0;
  const av = Math.abs(M - mean) + k * sd;
  const l2ok = xs.length === 10 || xs.every((x) => x >= 0.75 * M && x <= 1.25 * M);
  return pack("Content uniformity acceptance value, USP <905> (site calculator)", [
    `n: ${xs.length}`,
    `Mean X̄: ${mean}%`,
    `Sample standard deviation s: ${sd}`,
    `Reference value M: ${M}%`,
    `k: ${k}`,
    `AV = |M − X̄| + k·s = ${av}`,
    av <= 15 && l2ok ? "Complies (AV ≤ L1 = 15.0) on the figures given." : xs.length === 10 ? "Not met at stage 1: test 20 more units." : "Does not comply.",
  ]);
}

export function parseKf(text: string): SiteCalculation | null {
  if (!/karl\s*fischer|کارل فیشر|\bKF\b|\bLOD\b|افت وزن/i.test(text)) return null;
  const sw = text.match(/(?:standard|استاندارد|water in the standard)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*mg/i);
  const sv = text.match(/(?:standard(?:isation)?(?: reagent)?|معرف استاندارد)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*mL/i);
  const w = text.match(/(?:sample(?: weight)?|وزن نمونه)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*mg/i);
  const vol = text.match(/(?:sample(?: reagent)?|معرف نمونه|consumed)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*mL/i);
  const w1 = text.match(/(?:before drying|پیش از خشک)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*g/i);
  const w2 = text.match(/(?:after drying|پس از خشک)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*g/i);
  const lines: string[] = [];
  if (sw && sv && w && vol) {
    const factor = num(sw[1]) / num(sv[1]);
    const water = ((num(vol[1]) * factor) / num(w[1])) * 100;
    lines.push(`Water equivalence factor F = water in standard / volume = ${factor} mg/mL`);
    lines.push(`Water content (KF) = V × F / W × 100 = ${water}%`);
  }
  if (w1 && w2 && num(w1[1]) > 0 && num(w2[1]) <= num(w1[1])) {
    lines.push(`Loss on drying = (W1 − W2) / W1 × 100 = ${((num(w1[1]) - num(w2[1])) / num(w1[1])) * 100}%`);
  }
  if (!lines.length) return null;
  return pack("Karl Fischer moisture and LOD (site calculator)", lines);
}

export function parseSst(text: string): SiteCalculation | null {
  if (!/system suitability|resolution|tailing|theoretical plate|plate count|USP\s*<621>/i.test(text)) return null;
  const t1 = text.match(/(?:t(?:R)?\s*1|retention(?: time)?(?: peak)? 1|زمان بازداری پیک 1)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const t2 = text.match(/(?:t(?:R)?\s*2|retention(?: time)?(?: peak)? 2|زمان بازداری پیک 2)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const w1 = text.match(/(?:W(?:h)?\s*1|half[- ]height(?: peak)? 1|پهنای پیک 1)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const w2 = text.match(/(?:W(?:h)?\s*2|half[- ]height(?: peak)? 2|پهنای پیک 2)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const w05 = text.match(/(?:W\s*0\.05|W₀.₀₅|5%\s*height)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const f = text.match(/(?:front(?: half-width)?|\bf\b)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const lines: string[] = [];
  if (t1 && t2 && w1 && w2 && num(t2[1]) > num(t1[1]) && num(w1[1]) > 0 && num(w2[1]) > 0) {
    const plates = 5.54 * (num(t2[1]) / num(w2[1])) ** 2;
    const rs = (1.18 * (num(t2[1]) - num(t1[1]))) / (num(w1[1]) + num(w2[1]));
    lines.push(`Plate count N = 5.54 (t_R / W_h)² = ${plates}`);
    lines.push(`Resolution Rs = 1.18 Δt_R / (W_h1 + W_h2) = ${rs}`);
  }
  if (w05 && f && num(w05[1]) > 0 && num(f[1]) > 0) {
    lines.push(`Tailing factor T = W_0.05 / 2f = ${num(w05[1]) / (2 * num(f[1]))}`);
  }
  if (!lines.length) return null;
  return pack("HPLC system suitability, USP <621> (site calculator)", lines);
}

export function parseLin(text: string): SiteCalculation | null {
  if (!/linearity|LOD|LOQ|حد تشخیص|حد اندازه|least squares|ICH Q2/i.test(text)) return null;
  const xs = text.match(/(?:x|concentration|غلظت)\s*[:=]?\s*((?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){2,}\d+(?:[.,]\d+)?)/i);
  const ys = text.match(/(?:y|response|پاسخ)\s*[:=]?\s*((?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){2,}\d+(?:[.,]\d+)?)/i);
  if (!xs || !ys) return null;
  const x = list(xs[1]);
  const y = list(ys[1]);
  if (x.length !== y.length || x.length < 3) return null;
  const mx = x.reduce((sum, value) => sum + value, 0) / x.length;
  const my = y.reduce((sum, value) => sum + value, 0) / y.length;
  const sxx = x.reduce((sum, value) => sum + (value - mx) ** 2, 0);
  const syy = y.reduce((sum, value) => sum + (value - my) ** 2, 0);
  const sxy = x.reduce((sum, value, i) => sum + (value - mx) * (y[i] - my), 0);
  if (!(sxx > 0) || !(syy > 0)) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const residual = Math.sqrt(y.reduce((sum, value, i) => sum + (value - (intercept + slope * x[i])) ** 2, 0) / (x.length - 2));
  const r = sxy / Math.sqrt(sxx * syy);
  if (!(slope !== 0)) return null;
  return pack("Linearity, LOD and LOQ, ICH Q2(R2) (site calculator)", [
    `x: ${x.join(" ")}`,
    `y: ${y.join(" ")}`,
    `Slope S: ${slope}`,
    `y-intercept: ${intercept}`,
    `Correlation coefficient r: ${r}`,
    `r²: ${r * r}`,
    `Residual standard deviation σ: ${residual}`,
    `LOD = 3.3σ / S = ${(3.3 * residual) / slope}`,
    `LOQ = 10σ / S = ${(10 * residual) / slope}`,
  ]);
}

export function parseKin(text: string): SiteCalculation | null {
  if (!/arrhenius|shelf[- ]life|t90|سینتیک پایداری|عمر قفسه/i.test(text)) return null;
  const k1 = text.match(/\bk(?:1|₁)?\s*[:=]?\s*(\d+(?:[.,]\d+)?(?:e[+-]?\d+)?)/i);
  const t1 = text.match(/T(?:1|₁)\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)/i);
  const t2 = text.match(/T(?:2|₂)\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)/i);
  const ea = text.match(/(?:Ea|activation)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const c0 = text.match(/(?:initial|اولیه|C0)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%?/i);
  const lim = text.match(/(?:limit|حد)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%?/i);
  if (!k1 || !t1 || !t2 || !ea) return null;
  const rate = num(k1[1]);
  const T1 = num(t1[1]) + 273.15;
  const T2 = num(t2[1]) + 273.15;
  const energy = num(ea[1]);
  if (!(rate > 0) || !(energy > 0) || !(T1 > 0) || !(T2 > 0)) return null;
  const k2 = rate * Math.exp(((energy * 1000) / 8.314) * (1 / T1 - 1 / T2));
  const first = !/zero order|مرتبه صفر/i.test(text);
  const start = c0 ? num(c0[1]) : 100;
  const limit = lim ? num(lim[1]) : 90;
  if (!(start > limit) || !(limit > 0)) return null;
  const life = (k: number) => (first ? Math.log(start / limit) / k : (start - limit) / k);
  return pack("Stability kinetics and Arrhenius shelf life (site calculator)", [
    `k1: ${rate} ${first ? "day⁻¹" : "%/day"}`,
    `T1: ${num(t1[1])} °C`,
    `T2: ${num(t2[1])} °C`,
    `Ea: ${energy} kJ/mol`,
    `k2 = k1 × exp[−Ea/R × (1/T2 − 1/T1)] = ${k2}`,
    `Time to the limit at T1: ${life(rate)} days`,
    `Time to the limit at T2 (estimated shelf life): ${life(k2)} days`,
    first ? `Half-life at T2: ${Math.LN2 / k2} days` : "Zero-order half-life is not reported.",
    first && limit === 90 && start === 100 ? `t90 at T2 = 0.105 / k2 = ${0.105 / k2} days` : "",
  ].filter(Boolean));
}

export function parseEli(text: string): SiteCalculation | null {
  if (!/endotoxin|اندوتوکسین|\bMVD\b|\bEL\b/i.test(text)) return null;
  const k = text.match(/\bK\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const dose = text.match(/(?:dose|دوز)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const mass = text.match(/(?:body mass|وزن)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*kg/i) ?? text.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  const lam = text.match(/(?:λ|lambda|lysate)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const conc = text.match(/(?:concentration|غلظت)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const parenteral = /parenteral|تزریق|injection/i.test(text);
  const K = k ? num(k[1]) : parenteral ? 5 : NaN;
  if (!(K > 0) || !dose || !mass || !lam) return null;
  const M = num(dose[1]) / num(mass[1]);
  const el = K / M;
  const C = conc ? num(conc[1]) : 1;
  const mvd = (el * C) / num(lam[1]);
  return pack("Bacterial endotoxin limit and MVD, USP <85> (site calculator)", [
    `K: ${K} EU/kg`,
    `Maximum dose per kg per hour M: ${M}`,
    `Endotoxin limit EL = K / M = ${el}`,
    `Lysate sensitivity λ: ${num(lam[1])} EU/mL`,
    `Concentration C: ${C}`,
    `MVD = EL × C / λ = ${mvd}`,
  ]);
}

export function parseSalt(text: string): SiteCalculation | null {
  if (!/salt factor|ضریب نمک|نمک به|salt to weigh|MW salt|وزن مولکولی نمک/i.test(text)) return null;
  const sf = text.match(/(?:salt factor|ضریب نمک|SF)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const ms = text.match(/(?:MW salt|salt MW|وزن مولکولی نمک)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const mb = text.match(/(?:MW base|base MW|وزن مولکولی باز|وزن مولکولی base)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const n = text.match(/\bn\s*[:=]?\s*(\d+)/i);
  const amt = text.match(/(\d+(?:[.,]\d+)?)\s*mg\b/i);
  const assay = text.match(/(?:assay|خلوص)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  let factor = sf ? num(sf[1]) : NaN;
  if (!(factor > 0) && ms && mb) {
    const stoich = n ? num(n[1]) : 1;
    if (stoich > 0) factor = num(ms[1]) / (stoich * num(mb[1]));
  }
  if (!(factor > 0) || !amt) return null;
  const dose = num(amt[1]);
  const assayPct = assay ? num(assay[1]) : 100;
  if (!(dose > 0) || !(assayPct > 0)) return null;
  const weigh = dose * factor * (100 / assayPct);
  return pack("Salt ↔ base conversion (site calculator)", [
    `Salt factor: ${factor}`,
    `Active moiety: ${dose} mg`,
    `Assay: ${assayPct}%`,
    `Salt to weigh = base × SF × (100 / assay) = ${weigh} mg`,
    "LOD and overage were not applied unless the question stated them.",
  ]);
}

export function parsePediatric(text: string): SiteCalculation | null {
  if (!/pediatric|paediatric|کودک|استامینوفن|پاراستامول|paracetamol|acetaminophen|ibuprofen|ایبوپروفن/i.test(text)) return null;
  const kg = text.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|کیلو)/i);
  if (!kg) return null;
  const weight = num(kg[1]);
  if (!(weight > 0) || weight > 80) return null;
  const drug = /ibuprofen|ایبوپروفن/i.test(text) ? pedDrugs.find((item) => item.key === "ibuprofen") : pedDrugs.find((item) => item.key === "paracetamol");
  if (!drug) return null;
  const lo = Math.min(drug.perDose[0] * weight, drug.maxPerDoseMg);
  const hi = Math.min(drug.perDose[1] * weight, drug.maxPerDoseMg);
  const day = Math.min(drug.maxPerKgDay * weight, drug.maxPerDoseMg * drug.maxDoses);
  return pack("Children's oral dose by weight (site calculator)", [
    `Medicine: ${drug.name.en}`,
    `Weight used: ${weight} kg`,
    `Usual range: ${drug.perDose[0]}–${drug.perDose[1]} mg/kg per dose`,
    `Each dose: ${lo}–${hi} mg`,
    `Maximum per dose: ${drug.maxPerDoseMg} mg`,
    `24-hour maximum: ${day} mg`,
    `Interval: ${drug.interval.en}`,
    `Maximum doses in 24 hours: ${drug.maxDoses}`,
    "These figures are the site calculator ranges for pharmacists. They are not a dose for a named patient.",
  ]);
}

export function solveMore(text: string): SiteCalculation | null {
  return (
    parseHlb(text) ??
    parseIso(text) ??
    parseBuf(text) ??
    parseF2(text) ??
    parseUdu(text) ??
    parseKf(text) ??
    parseSst(text) ??
    parseLin(text) ??
    parseKin(text) ??
    parseEli(text) ??
    parseSalt(text) ??
    parsePediatric(text)
  );
}
