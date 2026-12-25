import { solveMore } from "./site-calc-more.ts";

/**
 * Plain arithmetic answered with the same equations as the site calculators.
 * The model may explain this block. It may not replace the figures.
 * Sample standard deviation uses divisor n − 1, as in src/components/calc/ui.tsx.
 * Carr and Hausner class bounds are the USP <1174> bounds in src/components/calc/formulation.tsx.
 */

export type SiteCalculation = { title: string; prompt: string };

const RULES = `Authoritative calculation block from the PharmaVault calculators on this site.
Explain these figures. Do not recalculate them, round them differently, or add a limit that is not written here.
This block is not a numbered knowledge-base passage. Do not cite it as [n].
Say that the figures come from the site calculator named in the block.`;

const CARR_BOUNDS = [10, 15, 20, 25, 31, 37];
const HAUSNER_BOUNDS = [1.11, 1.18, 1.25, 1.34, 1.45, 1.59];
const FLOW = ["Excellent", "Good", "Fair", "Passable", "Poor", "Very poor", "Very, very poor"];

function pack(title: string, lines: string[]): SiteCalculation {
  return { title, prompt: `${RULES}\n\n${title}\n${lines.join("\n")}` };
}

function num(raw: string): number {
  return Number(raw.replace(",", "."));
}

function flowClass(value: number, bounds: number[]): string {
  const index = bounds.findIndex((bound) => value <= bound);
  return FLOW[index === -1 ? bounds.length : index];
}

function fold(text: string): string {
  return text
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\u200c/g, " ");
}

function parseFlow(text: string): SiteCalculation | null {
  if (!/hausner|carr|شاخص کار|دانسیته/i.test(text)) return null;
  const bulk = text.match(/(?:bulk density|دانسیته\s*توده)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  const tapped = text.match(/(?:tapped density|دانسیته\s*ضربه\s*ای|دانسیته\s*پس از ضربه)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  if (!bulk || !tapped) return null;
  const b = num(bulk[1]);
  const t = num(tapped[1]);
  if (!(b > 0) || !(t > 0) || t < b || b > 5 || t > 5) return null;
  const carr = (100 * (t - b)) / t;
  const hausner = t / b;
  const hausnerShown = Number(hausner.toFixed(2));
  return pack("Powder flow (site calculator, USP <1174> class bounds)", [
    `Bulk density: ${b} g/mL`,
    `Tapped density: ${t} g/mL`,
    `Carr index = 100 × (tapped − bulk) / tapped = ${carr}%`,
    `Carr class: ${flowClass(carr, CARR_BOUNDS)}`,
    `Hausner ratio = tapped / bulk = ${hausner}`,
    `Hausner class, from the ratio rounded to 2 decimals (${hausnerShown}): ${flowClass(hausnerShown, HAUSNER_BOUNDS)}`,
    "Class bounds match the powder-flow calculator on this site. No other limit is stated here.",
  ]);
}

function sampleSd(xs: number[]): number {
  const mean = xs.reduce((sum, value) => sum + value, 0) / xs.length;
  return Math.sqrt(xs.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (xs.length - 1));
}

function parseRsd(text: string): SiteCalculation | null {
  if (!/\brsd\b|انحراف معیار نسبی|ضریب تغییرات/i.test(text)) return null;
  const blob = text.match(/(?:\d+(?:[.,]\d+)?(?:\s*[,،;]\s*|\s+)){2,}\d+(?:[.,]\d+)?/);
  if (!blob) return null;
  const xs = blob[0]
    .split(/[\s,،;]+/)
    .map(num)
    .filter((value) => Number.isFinite(value));
  if (xs.length < 3) return null;
  const mean = xs.reduce((sum, value) => sum + value, 0) / xs.length;
  if (!(mean !== 0)) return null;
  const sd = sampleSd(xs);
  const rsd = (sd / Math.abs(mean)) * 100;
  return pack("Mean and RSD (site calculator)", [
    `n: ${xs.length}`,
    `values: ${xs.join(" ")}`,
    `mean: ${mean}`,
    `sample standard deviation, divisor n − 1: ${sd}`,
    `RSD: ${rsd}%`,
    "This is the sample standard deviation used by the site calculators. No pharmacopoeial limit is applied unless the question also names one that a supplied passage states.",
  ]);
}

function parseDilution(text: string): SiteCalculation | null {
  if (!/dilut|رقیق|رقت/i.test(text)) return null;
  const match =
    text.match(/(\d+(?:[.,]\d+)?)\s*mL(?:\s+of)?(?:\s+a)?\s+(\d+(?:[.,]\d+)?)\s*(?:%|درصد)[\s\S]{0,80}?(\d+(?:[.,]\d+)?)\s*mL/i) ??
    text.match(/(\d+(?:[.,]\d+)?)\s*میلی\s*لیتر[\s\S]{0,40}?(\d+(?:[.,]\d+)?)\s*(?:%|درصد)[\s\S]{0,80}?(\d+(?:[.,]\d+)?)\s*میلی\s*لیتر/);
  if (!match) return null;
  const v1 = num(match[1]);
  const c1 = num(match[2]);
  const v2 = num(match[3]);
  if (!(v1 > 0) || !(v2 > 0) || !(c1 > 0)) return null;
  const c2 = (c1 * v1) / v2;
  return pack("Dilution (C1 × V1 = C2 × V2)", [
    `C1: ${c1}%`,
    `V1: ${v1} mL`,
    `V2: ${v2} mL`,
    `C2 = C1 × V1 / V2 = ${c2}%`,
  ]);
}

function parsePotency(text: string): SiteCalculation | null {
  if (/lod|salt factor|ضریب نمک|overage|اورج|رطوبت/i.test(text)) return null;
  const potency = text.match(/(?:potency|assay|خلوص|قدرت)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:%|درصد)/i);
  const target = text.match(/(\d+(?:[.,]\d+)?)\s*mg\b/i);
  if (!potency || !target) return null;
  const assay = num(potency[1]);
  const mg = num(target[1]);
  if (!(assay > 0) || assay > 100 || !(mg > 0)) return null;
  const weigh = mg * (100 / assay);
  return pack("As-is potency correction (site salt calculator, salt factor 1)", [
    `target: ${mg} mg`,
    `assay: ${assay}%`,
    `amount to weigh: ${weigh} mg`,
    "Equation used: amount = target × (100 / assay), with salt factor 1, LOD 0 and overage 0.",
    "Water of hydration and overage were not in the question, so they were not applied.",
  ]);
}

function parsePercent(text: string): SiteCalculation | null {
  if (!/w\/w|چند درصد|what percent|درصد وزنی/i.test(text)) return null;
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*mg\b[\s\S]{0,48}?(\d+(?:[.,]\d+)?)\s*mg\b/i);
  if (!match) return null;
  const part = num(match[1]);
  const whole = num(match[2]);
  if (!(part > 0) || !(whole > 0)) return null;
  const pct = (100 * part) / whole;
  return pack("Percent w/w", [`part: ${part} mg`, `whole: ${whole} mg`, `% w/w = 100 × part / whole = ${pct}`]);
}

const MASS: Record<string, number> = {
  µg: 0.001,
  μg: 0.001,
  ug: 0.001,
  "میکرو گرم": 0.001,
  mg: 1,
  "میلی گرم": 1,
  g: 1000,
  گرم: 1000,
  kg: 1_000_000,
  "کیلو گرم": 1_000_000,
};
const VOL: Record<string, number> = { ml: 1, "میلی لیتر": 1, l: 1000, لیتر: 1000 };

function unitFactor(raw: string): { kind: "mass" | "vol"; factor: number; label: string } | null {
  const key = raw.toLowerCase().replace(/\s+/g, " ").trim();
  if (key in MASS) return { kind: "mass", factor: MASS[key], label: raw };
  if (key in VOL) return { kind: "vol", factor: VOL[key], label: raw };
  return null;
}

function parseConversion(text: string): SiteCalculation | null {
  const match = text.match(
    /(\d+(?:[.,]\d+)?)\s*(میکرو\s*گرم|میلی\s*گرم|کیلو\s*گرم|میلی\s*لیتر|µg|μg|ug|mg|kg|mL|گرم|لیتر|g|L)\s+(?:را\s+)?(?:به|to)\s+(میکرو\s*گرم|میلی\s*گرم|کیلو\s*گرم|میلی\s*لیتر|µg|μg|ug|mg|kg|mL|گرم|لیتر|g|L)/i,
  );
  if (!match) return null;
  const from = unitFactor(match[2]);
  const to = unitFactor(match[3]);
  if (!from || !to || from.kind !== to.kind) return null;
  const value = num(match[1]);
  if (!(value >= 0)) return null;
  const converted = (value * from.factor) / to.factor;
  return pack("Unit conversion", [`${value} ${from.label} = ${converted} ${to.label}`, "Factor: the SI relation between the two units. No assay correction was applied."]);
}

/** The first calculation the question states completely. Null when the numbers are not enough. */
export function solveCalculation(text: string): SiteCalculation | null {
  const folded = fold(text);
  return (
    parseFlow(folded) ??
    parseRsd(folded) ??
    parseDilution(folded) ??
    parsePotency(folded) ??
    parsePercent(folded) ??
    parseConversion(folded) ??
    solveMore(folded)
  );
}
