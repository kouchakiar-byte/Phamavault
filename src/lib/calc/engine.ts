/**
 * Offline pharmaceutical calculator engine.
 * Formulas match the web calculators in src/components/calculators.tsx and src/components/calc/.
 */
import { samplingPlan } from "../gmp-scientific";
import { q3cSolvents, q3dClass, q3dElements } from "../ich-limits";
import { evaluateKineticLal } from "../lal-scientific";
import { parseMeasurementList } from "../measurement-list";
import { assessResidualSolvents } from "../residual-solvents";
import { weightOrFormula } from "../formula";
import {
  DASH, badInput, bi, fixed, mean, num, parseList, phi, pick, sci, sd, sig, tQuantile, validList,
  type Bi, type CalcOutput, type CalcResult, type Locale, type Values,
} from "./math";

export type SaltLookup = {
  en: string;
  n: number;
  w: number;
  ms: number;
  mb: number;
};

const WATER = 2 * 1.008 + 15.999;

const r = (label: Bi, value: string, hidden = false): CalcResult => ({ label, value, hidden });

function out(results: CalcResult[], message = ""): CalcOutput {
  return { results, message };
}

const solutes = [
  { name: "—", mw: 0, n: 0 },
  { name: "Sodium chloride, NaCl", mw: 58.44, n: 2 },
  { name: "Potassium chloride, KCl", mw: 74.55, n: 2 },
  { name: "Calcium chloride dihydrate, CaCl₂·2H₂O", mw: 147.01, n: 3 },
  { name: "Magnesium sulfate heptahydrate, MgSO₄·7H₂O", mw: 246.47, n: 2 },
  { name: "Sodium bicarbonate, NaHCO₃", mw: 84.01, n: 2 },
  { name: "Sodium acetate trihydrate", mw: 136.08, n: 2 },
  { name: "Sodium lactate", mw: 112.06, n: 2 },
  { name: "Potassium dihydrogen phosphate, KH₂PO₄", mw: 136.09, n: 2 },
  { name: "Dextrose monohydrate", mw: 198.17, n: 1 },
  { name: "Dextrose, anhydrous", mw: 180.16, n: 1 },
  { name: "Mannitol", mw: 182.17, n: 1 },
  { name: "Glycerol", mw: 92.09, n: 1 },
];

const vitaminForms = [
  { group: "Vitamin A", name: "Retinol", k: 3333.3333 },
  { group: "Vitamin A", name: "Retinyl acetate", k: 2906.9767 },
  { group: "Vitamin A", name: "Retinyl palmitate", k: 1818.1818 },
  { group: "Vitamin A", name: "Beta-carotene (supplement)", k: 1666.6667 },
  { group: "Vitamin D", name: "Cholecalciferol (D3)", k: 40000 },
  { group: "Vitamin D", name: "Ergocalciferol (D2)", k: 40000 },
  { group: "Vitamin E", name: "dl-α-Tocopheryl acetate", k: 1.0 },
  { group: "Vitamin E", name: "dl-α-Tocopherol", k: 1.1 },
  { group: "Vitamin E", name: "dl-α-Tocopheryl acid succinate", k: 0.89 },
  { group: "Vitamin E", name: "d-α-Tocopheryl acetate", k: 1.36 },
  { group: "Vitamin E", name: "d-α-Tocopherol", k: 1.49 },
  { group: "Vitamin E", name: "d-α-Tocopheryl acid succinate", k: 1.21 },
];

const flowClasses: Bi[] = [
  bi("Excellent", "عالی"), bi("Good", "خوب"), bi("Fair", "متوسط"), bi("Passable", "قابل قبول"),
  bi("Poor", "ضعیف"), bi("Very poor", "بسیار ضعیف"), bi("Very, very poor", "بسیار بسیار ضعیف"),
];
const classOf = (x: number, bounds: number[]) => {
  const i = bounds.findIndex((b) => x <= b);
  return flowClasses[i === -1 ? bounds.length : i];
};

const capsuleSizes: [string, number][] = [
  ["000", 1.37], ["00el", 1.02], ["00", 0.91], ["0el", 0.78], ["0", 0.68],
  ["1", 0.5], ["2", 0.37], ["3", 0.3], ["4", 0.21], ["5", 0.13],
];

function ionicStrength(acid: number, base: number, zAcid: number) {
  const zBase = zAcid - 1;
  return 0.5 * (acid * (zAcid ** 2 + Math.abs(zAcid)) + base * (zBase ** 2 + Math.abs(zBase)));
}

function tolerance(form: string, avg: number): number | null {
  if (form === "tab") return avg <= 80 ? 10 : avg < 250 ? 7.5 : 5;
  if (form === "cap") return avg < 300 ? 10 : 7.5;
  if (form === "par") return avg > 40 ? 10 : null;
  return 5;
}

const ibw = (heightCm: number, sex: string) => (sex === "f" ? 45.5 : 50) + 2.3 * (heightCm / 2.54 - 60);
const adjusted = (w: number, ideal: number) => (w > 1.2 * ideal ? ideal + 0.4 * (w - ideal) : w);
function gStage(egfr: number) {
  if (egfr >= 90) return "G1";
  if (egfr >= 60) return "G2";
  if (egfr >= 45) return "G3a";
  if (egfr >= 30) return "G3b";
  if (egfr >= 15) return "G4";
  return "G5";
}

const speciesKm: Record<string, number> = {
  mouse: 3, hamster: 5, rat: 6, ferret: 7, guinea: 8, rabbit: 12, dog: 20, monkey: 12,
  marmoset: 6, squirrel: 7, baboon: 20, micropig: 27, minipig: 35,
};

export type RunOptions = { salts?: SaltLookup[] };

export function runCalculator(key: string, v: Values, locale: Locale, options: RunOptions = {}): CalcOutput {
  const bad = badInput(locale);
  switch (key) {
    case "pot": return runPot(v, locale, bad);
    case "asy": return runAsy(v, bad);
    case "salt": return runSalt(v, locale, bad, options.salts);
    case "bat": return runBat(v, bad);
    case "hlb": return runHlb(v, locale, bad);
    case "flow": return runFlow(v, locale, bad);
    case "caps": return runCaps(v, locale, bad);
    case "tab": return runTab(v, bad);
    case "coat": return runCoat(v, bad);
    case "sup": return runSup(v, locale, bad);
    case "wv": return runWv(v, locale);
    case "fri": return runFri(v, locale, bad);
    case "moist": return runMoist(v, bad);
    case "maco": return runMaco(v, locale, bad);
    case "yld": return runYld(v, locale, bad);
    case "samp": return runSamp(v, bad);
    case "iso": return runIso(v, locale, bad);
    case "fpd": return runFpd(v, locale, bad);
    case "osm": return runOsm(v, bad);
    case "buf": return runBuf(v, locale, bad);
    case "bcap": return runBcap(v, locale, bad);
    case "dil": return runDil(v, locale, bad);
    case "conc": return runConc(v, bad);
    case "meq": return runMeq(v, bad);
    case "vit": return runVit(v, bad);
    case "kin": return runKin(v, locale, bad);
    case "mkt": return runMkt(v, bad);
    case "q1e": return runQ1e(v, locale, bad);
    case "hplc": return runHplc(v, bad);
    case "imp": return runImp(v, locale, bad);
    case "uv": return runUv(v, bad);
    case "tit": return runTit(v, bad);
    case "kf": return runKf(v, bad);
    case "sst": return runSst(v, bad);
    case "lin": return runLin(v, locale, bad);
    case "std": return runStd(v, bad);
    case "rot": return runRot(v, locale, bad);
    case "q3c": return runQ3c(v, locale, bad);
    case "q3d": return runQ3d(v, locale, bad);
    case "nitro": return runNitro(v, locale, bad);
    case "lodq": return runLodq(v, locale, bad);
    case "cpk": return runCpk(v, locale, bad);
    case "diss": return runDiss(v, bad);
    case "f2": return runF2(v, locale);
    case "udu": return runUdu(v, locale);
    case "eli": return runEli(v, locale, bad);
    case "lal": return runLal(v, locale);
    case "gel": return runGel(v, locale, bad);
    case "f0": return runF0(v, bad);
    case "sal": return runSal(v, locale, bad);
    case "ach": return runAch(v, bad);
    case "cfu": return runCfu(v, locale, bad);
    case "bsa": return runBsa(v, locale, bad);
    case "crcl": return runCrcl(v, bad);
    case "inf": return runInf(v, bad);
    case "pk": return runPk(v, bad);
    case "hed": return runHed(v, bad);
    default:
      return out([], bad);
  }
}

function runPot(v: Values, locale: Locale, bad: string): CalcOutput {
  const mode = v["p-mode"], dried = v["p-basis"] === "dried";
  const lc = num(v["p-lc"]), pot = num(v["p-pot"]), w = num(v["p-w"]), rs = num(v["p-rs"]), units = num(v["p-units"]);
  const mws = num(v["p-mws"]), mwb = num(v["p-mwb"]);
  const unit = mode === "pct" ? "%" : mode === "ugmg" ? "µg/mg" : "IU/mg";
  let sf = DASH, asIs = DASH, perUnit = DASH, batch = DASH, comp = DASH, msg = "";
  const ok = lc >= 0 && pot > 0 && units >= 0 && (!dried || (w >= 0 && rs >= 0 && w + rs < 100)) && (mode !== "pct" || (mws > 0 && mwb > 0));
  if (!ok) msg = bad;
  else {
    const p = dried ? (pot * (100 - w - rs)) / 100 : pot;
    const factor = mode === "pct" ? mws / mwb : 1;
    const mg = mode === "pct" ? (lc * factor * 100) / p : mode === "ugmg" ? (lc * 1000) / p : lc / p;
    sf = fixed(factor, 4);
    asIs = `${sig(p)} ${unit}`;
    perUnit = `${fixed(mg, 3)} mg`;
    batch = `${fixed((mg * units) / 1e6, 3)} kg`;
    if (mode !== "iumg") comp = `${fixed(mg - lc * factor, 3)} mg`;
    if (mode === "pct" && pot > 102)
      msg = pick(bi("An assay above 102% is unusual; check the certificate of analysis.", "Assay بالاتر از 102% غیرمعمول است؛ برگه آنالیز را بررسی کنید."), locale);
  }
  return out([
    r(bi("Salt factor (SF)", "ضریب نمک (SF)"), sf, mode !== "pct"),
    r(bi("As-is potency", "Potency بر پایه as is"), asIs),
    r(bi("Quantity to dispense per unit", "مقدار توزین در هر واحد"), perUnit),
    r(bi("Quantity per batch", "مقدار در هر بچ"), batch),
    r(bi("Reduce the diluent per unit by (vs. the claimed form at 100%)", "کاهش پرکننده در هر واحد (نسبت به فرم ادعای برچسب با خلوص 100%)"), comp, mode === "iumg"),
  ], msg);
}

function runAsy(v: Values, bad: string): CalcOutput {
  const dried = v["a-basis"] === "dried";
  const lc = num(v["a-lc"]), mws = num(v["a-mws"]), mwb = num(v["a-mwb"]), assay = num(v["a-assay"]), lod = num(v["a-lod"]), units = num(v["a-units"]);
  const ok = lc >= 0 && mws > 0 && mwb > 0 && assay > 0 && units >= 0 && (!dried || (lod >= 0 && lod < 100));
  const fSalt = mws / mwb, fAssay = 100 / assay, fLod = dried ? 100 / (100 - lod) : 1;
  const f = fSalt * fAssay * fLod;
  return out([
    r(bi("Salt factor (MW salt ÷ MW base)", "ضریب نمک (وزن مولکولی نمک ÷ باز)"), ok ? fixed(fSalt, 4) : DASH),
    r(bi("Assay factor (100 ÷ assay)", "ضریب Assay (100 ÷ Assay)"), ok ? fixed(fAssay, 4) : DASH),
    r(bi("Water/LOD factor [100 ÷ (100 − LOD)]", "ضریب رطوبت [100 ÷ (100 − LOD)]"), ok ? fixed(fLod, 4) : DASH),
    r(bi("Total correction factor F", "فاکتور اصلاح کل F"), ok ? fixed(f, 4) : DASH),
    r(bi("Quantity to weigh per unit", "مقدار توزین در هر واحد"), ok ? `${fixed(lc * f, 3)} mg` : DASH),
    r(bi("Quantity per batch", "مقدار در هر بچ"), ok ? `${fixed((lc * f * units) / 1e6, 4)} kg` : DASH),
    r(bi("Reduce the diluent per unit by (vs. the salt at 100%)", "کاهش پرکننده در هر واحد (نسبت به مقدار نمک با خلوص 100%)"), ok ? `${fixed(lc * f - lc * fSalt, 3)} mg` : DASH),
  ], ok ? "" : bad);
}

function runSalt(v: Values, locale: Locale, bad: string, salts?: SaltLookup[]): CalcOutput {
  const custom = v["sl-id"] === "custom" || !salts;
  const row = !custom && salts ? salts.find((item) => item.en === v["sl-id"]) : undefined;
  const hw = custom ? 0 : num(v["sl-hw"]);
  const ms = custom ? weightOrFormula(v["sl-cms"] ?? "") : row ? row.ms + (hw - row.w) * WATER : NaN;
  const mb = custom ? weightOrFormula(v["sl-cmb"] ?? "") : (row?.mb ?? NaN);
  const n = custom ? num(v["sl-cn"]) : (row?.n ?? NaN);
  const toSalt = v["sl-dir"] !== "s2b";
  const dried = v["sl-basis"] === "dried";
  const amt = num(v["sl-amt"]), assay = num(v["sl-assay"]), lod = num(v["sl-lod"]), ov = num(v["sl-ov"]);
  const ok =
    ms > 0 && mb > 0 && n > 0 && Number.isInteger(n) && hw >= 0 && hw <= 20 && amt >= 0 && assay > 0 && assay <= 110 &&
    (!dried || (lod >= 0 && lod < 100)) && (!toSalt || ov >= 0);
  const sf = ms / (n * mb);
  const fAssay = 100 / assay;
  const fWater = dried ? 100 / (100 - lod) : 1;
  const pure = toSalt ? amt * sf : amt / sf;
  const result = toSalt ? amt * sf * fAssay * fWater * (1 + ov / 100) : (amt * (assay / 100)) / fWater / sf;
  return out([
    r(bi("MW of the salt (g/mol)", "وزن مولکولی نمک (g/mol)"), ms > 0 ? fixed(ms, 3) : DASH),
    r(bi("MW of the active moiety (g/mol)", "وزن مولکولی Base (g/mol)"), mb > 0 ? fixed(mb, 3) : DASH),
    r(bi("Active moiety per formula unit (n)", "تعداد Base در هر واحد فرمولی (n)"), n > 0 ? String(n) : DASH),
    r(bi("Salt factor SF = MW salt ÷ (n × MW base)", "ضریب نمک SF = MW salt ÷ (n × MW base)"), ok ? fixed(sf, 4) : DASH),
    r(bi("Base content of the pure salt (%)", "درصد Base در نمک خالص (%)"), ok ? `${fixed(100 / sf, 2)}%` : DASH),
    r(toSalt ? bi("Salt at 100% purity", "مقدار نمک با خلوص 100%") : bi("Active moiety if the salt were 100% pure", "معادل Base با فرض خلوص 100%"), ok ? `${fixed(pure, 3)} mg` : DASH),
    r(bi("Assay factor (100 ÷ Assay)", "ضریب Assay (100 ÷ Assay)"), ok ? fixed(fAssay, 4) : DASH),
    r(bi("Water/LOD factor [100 ÷ (100 − LOD)]", "ضریب رطوبت [100 ÷ (100 − LOD)]"), ok ? fixed(fWater, 4) : DASH, !dried),
    r(toSalt ? bi("Salt to weigh", "مقدار نمک برای توزین") : bi("Active moiety delivered", "معادل Base"), ok ? `${fixed(result, 3)} mg` : DASH),
  ], ok ? "" : (!salts && !custom ? pick(bi("Loading the salt table…", "در حال بارگذاری جدول نمک‌ها…"), locale) : bad));
}

function runBat(v: Values, bad: string): CalcOutput {
  const units = num(v["x-units"]), ov = num(v["x-ov"]);
  const parsed = parseList(v["x-mg"]);
  const ok = units > 0 && ov >= 0 && parsed.length > 0 && parsed.every((x) => x >= 0);
  const sum = parsed.reduce((s, x) => s + (x >= 0 ? x : 0), 0);
  const scale = units * (1 + ov / 100);
  return out([
    r(bi("Unit weight", "وزن هر واحد"), ok ? `${fixed(sum, 1)} mg` : DASH),
    r(bi("Batch weight", "وزن بچ"), ok ? `${fixed((sum * scale) / 1e6, 3)} kg` : DASH),
  ], ok ? "" : bad);
}

function runHlb(v: Values, locale: Locale, bad: string): CalcOutput {
  const lo = num(v["h-lo"]), hi = num(v["h-hi"]), req = num(v["h-req"]), m = num(v["h-mass"]);
  let plo = DASH, phi = DASH, msg = "";
  if (!(hi > lo) || !Number.isFinite(req) || !(m >= 0)) msg = bad;
  else if (req < lo || req > hi)
    msg = pick(bi("The required HLB must lie between the two emulsifiers.", "HLB موردنیاز باید بین HLB دو امولسیون‌کننده باشد."), locale);
  else {
    const b = (req - lo) / (hi - lo);
    plo = `${fixed((1 - b) * 100, 1)}%  ·  ${fixed((1 - b) * m)} g`;
    phi = `${fixed(b * 100, 1)}%  ·  ${fixed(b * m)} g`;
  }
  return out([
    r(bi("Low-HLB emulsifier", "امولسیون‌کننده HLB پایین"), plo),
    r(bi("High-HLB emulsifier", "امولسیون‌کننده HLB بالا"), phi),
  ], msg);
}

function runFlow(v: Values, locale: Locale, bad: string): CalcOutput {
  const m = num(v["fl-m"]), v0 = num(v["fl-v0"]), vf = num(v["fl-vf"]), h = num(v["fl-h"]), rad = num(v["fl-r"]);
  let bulk = DASH, tapped = DASH, ci = DASH, hr = DASH, angle = DASH, msg = "";
  if (!(m > 0) || !(v0 > 0) || !(vf > 0) || vf > v0) msg = bad;
  else {
    const c = (100 * (v0 - vf)) / v0;
    bulk = `${fixed(m / v0, 3)} g/mL`;
    tapped = `${fixed(m / vf, 3)} g/mL`;
    ci = `${fixed(c, 1)}%  ·  ${classOf(c, [10, 15, 20, 25, 31, 37])[locale]}`;
    hr = `${fixed(v0 / vf, 2)}  ·  ${classOf(Number((v0 / vf).toFixed(2)), [1.11, 1.18, 1.25, 1.34, 1.45, 1.59])[locale]}`;
  }
  if (h > 0 && rad > 0) {
    const deg = (Math.atan(h / rad) * 180) / Math.PI;
    angle = `${fixed(deg, 1)}°  ·  ${classOf(deg, [30, 35, 40, 45, 55, 65])[locale]}`;
  }
  return out([
    r(bi("Bulk density", "دانسیته توده"), bulk),
    r(bi("Tapped density", "دانسیته پس از ضربه"), tapped),
    r(bi("Carr (compressibility) index", "شاخص Carr (تراکم‌پذیری)"), ci),
    r(bi("Hausner ratio", "نسبت Hausner"), hr),
    r(bi("Angle of repose", "زاویه سکون"), angle),
  ], msg);
}

function runCaps(v: Values, locale: Locale, bad: string): CalcOutput {
  const fill = num(v["cp-fill"]), rho = num(v["cp-rho"]);
  const ok = fill > 0 && rho > 0;
  const need = ok ? fill / 1000 / rho : NaN;
  const fits = capsuleSizes.filter(([, vol]) => vol >= need);
  const best = fits[fits.length - 1];
  let msg = ok ? "" : bad;
  if (ok && !best)
    msg = pick(bi("The fill volume exceeds size 000; increase the density (e.g. by granulation) or split the dose.", "حجم پرکردن از اندازه 000 بیشتر است؛ دانسیته را افزایش دهید (مثلاً با گرانوله کردن) یا دوز را تقسیم کنید."), locale);
  return out([
    r(bi("Fill volume needed", "حجم موردنیاز"), ok ? `${fixed(need, 3)} mL` : DASH),
    r(bi("Smallest suitable size", "کوچک‌ترین اندازه مناسب"), best ? best[0] : DASH),
    r(bi("Body volume filled", "درصد پر شدن بدنه"), best ? `${fixed((need / best[1]) * 100, 1)}%` : DASH),
  ], msg);
}

function runTab(v: Values, bad: string): CalcOutput {
  const f = num(v["tb-f"]), d = num(v["tb-d"]), t = num(v["tb-t"]), w = num(v["tb-w"]), rho = num(v["tb-rho"]);
  let sigma = DASH, app = DASH, sf = DASH, por = DASH, msg = "";
  if (!(f > 0) || !(d > 0) || !(t > 0)) msg = bad;
  else {
    sigma = `${fixed((2 * f) / (Math.PI * d * t), 2)} MPa`;
    if (w > 0 && rho > 0) {
      const volCm3 = (Math.PI * (d / 2) ** 2 * t) / 1000;
      const a = w / 1000 / volCm3;
      app = `${fixed(a, 3)} g/cm³`;
      sf = fixed(a / rho, 3);
      por = `${fixed((1 - a / rho) * 100, 1)}%`;
    }
  }
  return out([
    r(bi("Tensile strength", "استحکام کششی"), sigma),
    r(bi("Apparent density", "دانسیته ظاهری"), app),
    r(bi("Solid fraction", "کسر جامد"), sf),
    r(bi("Porosity", "تخلخل"), por),
  ], msg);
}

function runCoat(v: Values, bad: string): CalcOutput {
  const b = num(v["co-b"]), wg = num(v["co-wg"]), sol = num(v["co-sol"]), eff = num(v["co-eff"]), rate = num(v["co-rate"]);
  let applied = DASH, sprayed = DASH, susp = DASH, solvent = DASH, coated = DASH, time = DASH, msg = "";
  if (!(b > 0) || !(wg >= 0) || !(sol > 0 && sol <= 100) || !(eff > 0 && eff <= 100)) msg = bad;
  else {
    const a = (b * wg) / 100, s = a / (eff / 100), total = s / (sol / 100);
    applied = `${fixed(a, 3)} kg`;
    sprayed = `${fixed(s, 3)} kg`;
    susp = `${fixed(total, 2)} kg`;
    solvent = `${fixed(total - s, 2)} kg`;
    coated = `${fixed(b + a, 2)} kg`;
    if (rate > 0) time = `${fixed((total * 1000) / rate, 0)} min`;
  }
  return out([
    r(bi("Dry coating on the tablets", "روکش خشک روی قرص‌ها"), applied),
    r(bi("Solids to spray", "جامد موردنیاز برای اسپری"), sprayed),
    r(bi("Coating suspension to prepare", "سوسپانسیون موردنیاز"), susp),
    r(bi("Of which water or solvent", "سهم آب یا حلال"), solvent),
    r(bi("Coated batch weight", "وزن بچ روکش‌شده"), coated),
    r(bi("Spray time", "زمان اسپری"), time),
  ], msg);
}

function runSup(v: Values, locale: Locale, bad: string): CalcOutput {
  const cap = num(v["s-cap"]), dose = num(v["s-dose"]) / 1000, dv = num(v["s-dv"]), n = num(v["s-n"]), ov = num(v["s-ov"]);
  let per = DASH, base = DASH, drug = DASH, msg = "";
  if (!(cap > 0) || !(dose >= 0) || !(dv > 0) || !(n > 0) || !(ov >= 0)) msg = bad;
  else {
    const p = cap - dose / dv, k = n * (1 + ov / 100);
    if (p <= 0) msg = pick(bi("The drug dose is larger than the mould can hold.", "مقدار دارو از ظرفیت قالب بیشتر است."), locale);
    else {
      per = `${fixed(p, 3)} g`;
      base = `${fixed(p * k)} g`;
      drug = `${fixed(dose * k, 3)} g`;
    }
  }
  return out([
    r(bi("Base per suppository", "پایه در هر شیاف"), per),
    r(bi("Total base", "کل پایه"), base),
    r(bi("Total drug", "کل دارو"), drug),
  ], msg);
}

function runWv(v: Values, locale: Locale): CalcOutput {
  const xs = parseList(v["wv-x"]);
  const ok = validList(xs) && xs.length === 20 && xs.every((x) => x > 0);
  let avg = DASH, range = DASH, rsd = DASH, tol = DASH, out1 = DASH, out2 = DASH, verdict = DASH;
  let msg = ok ? "" : pick(bi("Enter the masses of exactly 20 units.", "وزن دقیقاً 20 واحد را وارد کنید."), locale);
  if (ok) {
    const m = mean(xs);
    const devs = xs.map((x) => ((x - m) / m) * 100);
    const t = tolerance(v["wv-form"], m);
    avg = `${fixed(m, 2)} mg`;
    range = `${fixed(Math.min(...devs), 2)}% … +${fixed(Math.max(...devs), 2)}%`;
    rsd = `${fixed((sd(xs) / m) * 100, 2)}%`;
    if (t === null) msg = pick(bi("Ph. Eur. 2.9.5 gives no limit for this average mass.", "فارماکوپه اروپا برای این میانگین وزن حدی تعیین نکرده است."), locale);
    else {
      const n1 = devs.filter((d) => Math.abs(d) > t).length, n2 = devs.filter((d) => Math.abs(d) > 2 * t).length;
      tol = `±${t}%  ·  ±${2 * t}%`;
      out1 = String(n1);
      out2 = String(n2);
      verdict = pick(n1 <= 2 && n2 === 0 ? bi("Complies", "منطبق") : bi("Does not comply", "منطبق نیست"), locale);
    }
  }
  return out([
    r(bi("Average mass", "میانگین وزن"), avg),
    r(bi("Deviation range", "محدوده انحراف"), range),
    r(bi("RSD", "RSD"), rsd),
    r(bi("Permitted deviation (1× · 2×)", "انحراف مجاز (یک‌برابر · دوبرابر)"), tol),
    r(bi("Units outside 1× (max 2)", "واحدهای خارج از حد یک‌برابر (حداکثر 2)"), out1),
    r(bi("Units outside 2× (none allowed)", "واحدهای خارج از حد دوبرابر (هیچ)"), out2),
    r(bi("Conclusion", "نتیجه"), verdict),
  ], msg);
}

function runFri(v: Values, locale: Locale, bad: string): CalcOutput {
  const w1 = num(v["fr-w1"]), w2 = num(v["fr-w2"]), m = num(v["fr-m"]);
  const ok = w1 > 0 && w2 >= 0 && w2 <= w1;
  const loss = ok ? ((w1 - w2) / w1) * 100 : NaN;
  const sample = m > 0 ? (m <= 650 ? `${Math.round(6500 / m)} ${pick(bi("tablets (≈ 6.5 g)", "قرص (حدود 6.5 گرم)"), locale)}` : pick(bi("10 tablets", "10 قرص"), locale)) : DASH;
  return out([
    r(bi("Sample to test", "نمونه آزمون"), sample),
    r(bi("Mass loss", "کاهش وزن"), ok ? `${fixed(loss, 2)}%` : DASH),
    r(bi("Conclusion (≤ 1.0%)", "نتیجه (≤ 1.0%)"), ok ? pick(loss <= 1 ? bi("Acceptable", "قابل قبول") : bi("Above 1.0%: repeat twice and use the mean of three", "بیش از 1.0%: دو بار تکرار و میانگین سه آزمون"), locale) : DASH),
  ], ok ? "" : bad);
}

function runMoist(v: Values, bad: string): CalcOutput {
  const m = num(v["mo-m"]), x0 = num(v["mo-x0"]), xt = num(v["mo-xt"]);
  const ok = m > 0 && x0 >= 0 && x0 < 100 && xt >= 0 && xt < 100;
  const dry = ok ? m * (1 - x0 / 100) : NaN;
  const final = ok ? dry / (1 - xt / 100) : NaN;
  const delta = final - m;
  return out([
    r(bi("Dry solids", "ماده خشک"), ok ? `${fixed(dry, 3)} kg` : DASH),
    r(bi("Mass at the target moisture", "وزن در رطوبت هدف"), ok ? `${fixed(final, 3)} kg` : DASH),
    r(delta >= 0 ? bi("Water to add", "آب لازم برای افزودن") : bi("Water to remove by drying", "آبی که باید با خشک کردن حذف شود"), ok ? `${fixed(Math.abs(delta), 3)} kg` : DASH),
    r(bi("Moisture on dry basis: now → target", "رطوبت بر پایه وزن خشک: فعلی ← هدف"), ok ? `${fixed((x0 / (100 - x0)) * 100, 2)}% → ${fixed((xt / (100 - xt)) * 100, 2)}%` : DASH),
  ], ok ? "" : bad);
}

function runMaco(v: Values, locale: Locale, bad: string): CalcOutput {
  const pde = num(v["ma-pde"]), std = num(v["ma-std"]), sf = num(v["ma-sf"]), mbs = num(v["ma-mbs"]), mdd = num(v["ma-mdd"]);
  const area = num(v["ma-area"]), swab = num(v["ma-swab"]), vext = num(v["ma-vext"]), rec = num(v["ma-rec"]), rinse = num(v["ma-rinse"]);
  const okB = mbs > 0 && mdd > 0;
  const mbsMg = mbs * 1e6;
  const hbel = okB && pde > 0 ? (pde * mbsMg) / mdd : NaN;
  const dose = okB && std > 0 && sf > 0 ? (std * mbsMg) / (sf * mdd) : NaN;
  const ppm = mbs > 0 ? 10 * mbs : NaN;
  const all = [hbel, dose, ppm].filter(Number.isFinite);
  const maco = all.length ? Math.min(...all) : NaN;
  const okS = Number.isFinite(maco) && area > 0 && swab > 0 && swab <= area;
  const perSwab = okS ? (maco * 1000 * swab) / area : NaN;
  const mg = (x: number) => (Number.isFinite(x) ? `${sig(x)} mg` : DASH);
  const which = maco === hbel ? "HBEL" : maco === dose ? pick(bi("dose-based", "بر پایه دوز"), locale) : "10 ppm";
  return out([
    r(bi("MACO, health-based (PDE)", "MACO بر پایه سلامت (PDE)"), mg(hbel)),
    r(bi("MACO, 1/SF of the therapeutic dose", "MACO بر پایه کسری از دوز درمانی"), mg(dose)),
    r(bi("MACO, 10 ppm in product B", "MACO بر پایه 10 ppm در محصول B"), mg(ppm)),
    r(bi("MACO used (lowest)", "MACO مبنا (کمترین)"), Number.isFinite(maco) ? `${sig(maco)} mg  ·  ${which}` : DASH),
    r(bi("Limit per swab", "حد هر Swab"), okS ? `${sig(perSwab)} µg` : DASH),
    r(bi("Limit in the swab solution", "حد در محلول استخراج Swab"), okS && vext > 0 ? `${sig(perSwab / vext)} µg/mL` : DASH),
    r(bi("Same, corrected for recovery", "همان حد، اصلاح‌شده برای Recovery"), okS && vext > 0 && rec > 0 && rec <= 100 ? `${sig(((perSwab / vext) * rec) / 100)} µg/mL` : DASH),
    r(bi("Limit in the final rinse", "حد در آب شست‌وشوی نهایی"), Number.isFinite(maco) && rinse > 0 ? `${sig((maco * 1000) / (rinse * 1000))} µg/mL` : DASH),
  ], okB ? "" : bad);
}

function runYld(v: Values, locale: Locale, bad: string): CalcOutput {
  const th = num(v["yd-th"]), good = num(v["yd-good"]), qc = num(v["yd-qc"]), rej = num(v["yd-rej"]), loss = num(v["yd-loss"]);
  const ymin = num(v["yd-ymin"]), rmin = num(v["yd-rmin"]), rmax = num(v["yd-rmax"]);
  const ok = th > 0 && [good, qc, rej, loss].every((x) => x >= 0);
  let yld = DASH, rec = DASH, gap = DASH, verdict = DASH;
  if (ok) {
    const y = (good / th) * 100, recov = ((good + qc + rej + loss) / th) * 100;
    yld = `${fixed(y, 2)}%`;
    rec = `${fixed(recov, 2)}%`;
    gap = sig(th - (good + qc + rej + loss));
    const yOk = !Number.isFinite(ymin) || y >= ymin;
    const rOk = (!Number.isFinite(rmin) || recov >= rmin) && (!Number.isFinite(rmax) || recov <= rmax);
    verdict = pick(yOk && rOk ? bi("Within limits", "در محدوده مجاز") : bi("Outside limits: raise a deviation and investigate", "خارج از محدوده: انحراف ثبت و بررسی شود"), locale);
  }
  return out([
    r(bi("Actual yield", "بازده واقعی"), yld),
    r(bi("Reconciliation", "تطبیق مقادیر (Reconciliation)"), rec),
    r(bi("Unaccounted quantity", "مقدار نامشخص"), gap),
    r(bi("Conclusion", "نتیجه"), verdict),
  ], ok ? "" : bad);
}

function runSamp(v: Values, bad: string): CalcOutput {
  const plan = samplingPlan(Number(v["sp-n"]));
  const display = (value: number | undefined) => value === undefined ? DASH : String(value);
  return out([
    r(bi("n plan: containers sampled and identified (n)", "طرح n: تعداد ظروف نمونه‌برداری و آزمون شناسایی (n)"), display(plan?.nIdentity)),
    r(bi("p plan: containers sampled and identified (all N containers)", "طرح p: نمونه‌برداری و آزمون شناسایی (تمام N ظرف)"), display(plan?.pIdentity)),
    r(bi("p plan: final pooled samples (p)", "طرح p: نمونه‌های مرکب نهایی (p)"), display(plan?.pComposite)),
    r(bi("r plan: containers sampled and identified (all N containers)", "طرح r: نمونه‌برداری و آزمون شناسایی (تمام N ظرف)"), display(plan?.rIdentity)),
    r(bi("r plan: individual samples for full testing (r)", "طرح r: نمونه‌های مجزا برای آزمون کامل (r)"), display(plan?.rIndividual)),
  ], plan ? "" : bad);
}

function runIso(v: Values, locale: Locale, bad: string): CalcOutput {
  const c = num(v["i-c"]), e = num(v["i-e"]), vol = num(v["i-v"]), ea = num(v["i-ea"]);
  let need = DASH, drug = DASH, add = DASH, msg = "";
  if (!(c >= 0) || !(e >= 0) || !(vol > 0) || !(ea > 0)) msg = bad;
  else {
    const n = 0.009 * vol, d = (c / 100) * vol * e, a = (n - d) / ea;
    need = `${fixed(n, 3)} g`;
    drug = `${fixed(d, 3)} g`;
    add = a > 0 ? `${fixed(a, 3)} g` : "0 g";
    if (a < 0) msg = pick(bi("The drug alone makes the solution hypertonic.", "دارو به‌تنهایی محلول را هیپرتونیک می‌کند."), locale);
    else if (a === 0) msg = pick(bi("The solution is already isotonic.", "محلول هم‌اکنون ایزوتونیک است."), locale);
  }
  return out([
    r(bi("NaCl for isotonicity alone", "NaCl لازم بدون دارو"), need),
    r(bi("NaCl equivalent of the drug", "معادل NaCl دارو"), drug),
    r(bi("Tonicity agent to add", "مقدار ماده تنظیم‌کننده"), add),
  ], msg);
}

function runFpd(v: Values, locale: Locale, bad: string): CalcOutput {
  const c = num(v["fp-c"]), d1 = num(v["fp-d1"]), vol = num(v["fp-v"]), b = num(v["fp-b"]);
  let a = DASH, pct = DASH, grams = DASH, msg = "";
  if (!(c >= 0) || !(d1 >= 0) || !(vol > 0) || !(b > 0)) msg = bad;
  else {
    const dep = c * d1, w = (0.52 - dep) / b;
    a = `${fixed(dep, 3)} °C`;
    if (w <= 0) {
      pct = "0%";
      grams = "0 g";
      msg = pick(bi("The drug alone depresses the freezing point by 0.52 °C or more: the solution is isotonic or hypertonic.", "دارو به‌تنهایی نقطه انجماد را 0.52 درجه یا بیشتر پایین می‌آورد: محلول ایزوتونیک یا هیپرتونیک است."), locale);
    } else {
      pct = `${fixed(w, 3)}% w/v`;
      grams = `${fixed((w * vol) / 100, 3)} g`;
    }
  }
  return out([
    r(bi("Depression caused by the drug (a)", "کاهش نقطه انجماد ناشی از دارو (a)"), a),
    r(bi("Agent concentration needed", "غلظت لازم ماده تنظیم‌کننده"), pct),
    r(bi("Agent to add", "مقدار ماده تنظیم‌کننده"), grams),
  ], msg);
}

function runOsm(v: Values, bad: string): CalcOutput {
  const rows = [1, 2, 3, 4];
  const parts = rows.map((row) => {
    const s = solutes[Number(v[`os-s${row}`])] ?? solutes[0];
    const c = num(v[`os-c${row}`]);
    return s.mw > 0 && c >= 0 ? (c / s.mw) * s.n * 1000 : s.mw > 0 ? NaN : 0;
  });
  const ok = parts.every(Number.isFinite);
  const total = parts.reduce((a, b) => a + b, 0);
  return out([
    ...rows.map((row, i) => r(bi(`Solute ${row}`, `ماده ${row}`), ok ? `${fixed(parts[i], 1)} mOsm/L` : DASH, !(Number(v[`os-s${row}`]) > 0))),
    r(bi("Total osmolarity (calculated)", "اسمولاریته کل (محاسبه‌ای)"), ok ? `${fixed(total, 1)} mOsm/L` : DASH),
  ], ok ? "" : bad);
}

function runBuf(v: Values, locale: Locale, bad: string): CalcOutput {
  const pk = num(v["b-pka"]), ph = num(v["b-ph"]), c = num(v["b-c"]), vol = num(v["b-v"]);
  const za = num(v["b-za"]), mwa = num(v["b-mwa"]), mwb = num(v["b-mwb"]);
  let ratio = DASH, base = DASH, acid = DASH, gBase = DASH, gAcid = DASH, ionic = DASH, msg = "";
  if (![pk, ph, za].every(Number.isFinite) || !(c >= 0) || !(vol >= 0) || !(mwa > 0) || !(mwb > 0)) msg = bad;
  else {
    const ratioN = Math.pow(10, ph - pk), b = (c * ratioN) / (1 + ratioN), a = c / (1 + ratioN);
    const mmolB = (b * vol) / 1000, mmolA = (a * vol) / 1000;
    ratio = `${fixed(ratioN, 3)} : 1`;
    base = `${fixed(b)} mM  ·  ${fixed(mmolB)} mmol`;
    acid = `${fixed(a)} mM  ·  ${fixed(mmolA)} mmol`;
    gBase = `${fixed((mmolB * mwb) / 1000, 3)} g`;
    gAcid = `${fixed((mmolA * mwa) / 1000, 3)} g`;
    ionic = `${fixed(ionicStrength(a, b, za))} mM`;
    if (Math.abs(ph - pk) > 1)
      msg = pick(bi("Target pH is more than 1 unit from the pKa, so buffer capacity will be weak.", "pH هدف بیش از 1 واحد با pKa فاصله دارد و ظرفیت بافری ضعیف خواهد بود."), locale);
  }
  return out([
    r(bi("Base : acid ratio", "نسبت باز به اسید"), ratio),
    r(bi("Conjugate base (salt form)", "باز مزدوج (فرم نمکی)"), base),
    r(bi("Acid form", "فرم اسیدی"), acid),
    r(bi("Base form to weigh", "مقدار توزین فرم بازی"), gBase),
    r(bi("Acid form to weigh", "مقدار توزین فرم اسیدی"), gAcid),
    r(bi("Ionic strength", "قدرت یونی"), ionic),
  ], msg);
}

function runBcap(v: Values, locale: Locale, bad: string): CalcOutput {
  const pk = num(v["c-pka"]), ph = num(v["c-ph"]), c = num(v["c-c"]), vol = num(v["c-v"]);
  const addB = num(v["c-base"]), addA = num(v["c-acid"]);
  let beta = DASH, betaMax = DASH, rel = DASH, newPh = DASH, shift = DASH, msg = "";
  if (![pk, ph].every(Number.isFinite) || !(c > 0) || !(vol > 0) || !(addB >= 0) || !(addA >= 0)) msg = bad;
  else {
    const ka = Math.pow(10, -pk), h = Math.pow(10, -ph);
    const b = (2.303 * c * ka * h) / (ka + h) ** 2;
    beta = `${fixed(b, 2)} mM/pH`;
    betaMax = `${fixed(0.576 * c, 2)} mM/pH`;
    rel = `${fixed((b / (0.576 * c)) * 100, 1)}%`;
    const ratio = Math.pow(10, ph - pk);
    const total = (c * vol) / 1000;
    const base = (total * ratio) / (1 + ratio) + addB - addA;
    const acid = total / (1 + ratio) - addB + addA;
    if (base <= 0 || acid <= 0)
      msg = pick(bi("The added acid or base exceeds the buffer: one form is used up and the pH is no longer buffered.", "اسید یا باز افزوده‌شده از ظرفیت بافر بیشتر است: یکی از دو فرم به‌طور کامل مصرف شده و pH دیگر بافری نیست."), locale);
    else {
      const p = pk + Math.log10(base / acid);
      newPh = fixed(p, 2);
      shift = `${p - ph >= 0 ? "+" : ""}${fixed(p - ph, 2)}`;
    }
  }
  return out([
    r(bi("Buffer capacity β at this pH", "ظرفیت بافری β در این pH"), beta),
    r(bi("Maximum capacity (pH = pKa)", "حداکثر ظرفیت (pH = pKa)"), betaMax),
    r(bi("Share of maximum", "درصد از حداکثر"), rel),
    r(bi("pH after the addition", "pH پس از افزودن"), newPh),
    r(bi("pH change", "تغییر pH"), shift),
  ], msg);
}

function runDil(v: Values, locale: Locale, bad: string): CalcOutput {
  const hi = num(v["d-hi"]), lo = num(v["d-lo"]), t = num(v["d-t"]), q = num(v["d-q"]);
  let ahi = DASH, alo = DASH, ratio = DASH, msg = "";
  if (!(hi > lo) || !(lo >= 0) || !Number.isFinite(t) || !(q >= 0)) msg = bad;
  else if (t < lo || t > hi) msg = pick(bi("The target must lie between the two strengths.", "غلظت هدف باید بین دو غلظت باشد."), locale);
  else {
    const a = (q * (t - lo)) / (hi - lo);
    ahi = fixed(a);
    alo = fixed(q - a);
    ratio = `${fixed(t - lo, 2)} : ${fixed(hi - t, 2)}`;
  }
  return out([
    r(bi("Higher-strength portion", "سهم غلظت بالاتر"), ahi),
    r(bi("Lower-strength portion", "سهم غلظت پایین‌تر"), alo),
    r(bi("Ratio (high : low)", "نسبت (بالا : پایین)"), ratio),
  ], msg);
}

function runConc(v: Values, bad: string): CalcOutput {
  const x = num(v["cn-x"]), mw = num(v["cn-mw"]), unit = v["cn-unit"];
  const needsMw = unit === "molar" || unit === "mm";
  let mgml = NaN;
  if (x > 0) {
    if (unit === "pct") mgml = x * 10;
    else if (unit === "mgml") mgml = x;
    else if (unit === "ugml" || unit === "ppm") mgml = x / 1000;
    else if (unit === "molar" && mw > 0) mgml = x * mw;
    else if (unit === "mm" && mw > 0) mgml = (x * mw) / 1000;
    else if (unit === "ratio") mgml = 1000 / x;
  }
  const ok = Number.isFinite(mgml);
  const show = (f: (m: number) => string) => (ok ? f(mgml) : DASH);
  return out([
    r(bi("% w/v", "% w/v"), show((m) => `${sig(m / 10)}%`)),
    r(bi("mg/mL", "mg/mL"), show((m) => sig(m))),
    r(bi("µg/mL = ppm (w/v)", "µg/mL = ppm (w/v)"), show((m) => sig(m * 1000))),
    r(bi("mmol/L", "mmol/L"), mw > 0 ? show((m) => sig((m / mw) * 1000)) : DASH),
    r(bi("Ratio strength", "نسبت قدرت"), show((m) => `1 : ${sig(1000 / m)}`)),
  ], x > 0 && (!needsMw || mw > 0) ? "" : bad);
}

function runMeq(v: Values, bad: string): CalcOutput {
  const mw = num(v["m-mw"]), val = num(v["m-val"]), a = num(v["m-amt"]), unit = v["m-unit"];
  let mg = DASH, mmolOut = DASH, meq = DASH, msg = "";
  if (!(mw > 0) || !(val > 0) || !(a >= 0)) msg = bad;
  else {
    const mmol = unit === "mg" ? a / mw : unit === "mmol" ? a : a / val;
    mg = `${fixed(mmol * mw)} mg`;
    mmolOut = `${fixed(mmol, 3)} mmol`;
    meq = `${fixed(mmol * val, 3)} mEq`;
  }
  return out([
    r(bi("Mass", "جرم"), mg),
    r(bi("Millimoles", "میلی‌مول"), mmolOut),
    r(bi("Milliequivalents", "میلی‌اکی‌والان"), meq),
  ], msg);
}

function runVit(v: Values, bad: string): CalcOutput {
  const form = vitaminForms[Number(v["v-form"])] ?? vitaminForms[0];
  const k = form.k, a = num(v["v-amt"]), unit = v["v-unit"], isA = form.group === "Vitamin A";
  let iuOut = DASH, mcg = DASH, mgOut = DASH, rae = DASH, factor = DASH, msg = "";
  if (!(a >= 0)) msg = bad;
  else {
    const mg = unit === "IU" ? a / k : unit === "µg" ? a / 1000 : unit === "mg" ? a : a * 1000;
    const iu = mg * k;
    iuOut = `${sig(iu)} IU`;
    mcg = `${sig(mg * 1000)} µg`;
    mgOut = `${sig(mg)} mg`;
    rae = `${sig(iu * 0.3)} µg RAE`;
    factor = k >= 100 ? `1 IU = ${sig(1000 / k)} µg` : `1 mg = ${sig(k)} IU`;
  }
  return out([
    r(bi("International units", "واحد بین‌المللی"), iuOut),
    r(bi("Micrograms", "میکروگرم"), mcg),
    r(bi("Milligrams", "میلی‌گرم"), mgOut),
    r(bi("Retinol activity equivalents", "معادل فعالیت رتینول"), rae, !isA),
    r(bi("Factor used", "ضریب استفاده‌شده"), factor),
  ], msg);
}

function runKin(v: Values, locale: Locale, bad: string): CalcOutput {
  const first = v["kn-ord"] !== "0";
  const k1 = num(v["kn-k"]), t1 = num(v["kn-t1"]), ea = num(v["kn-ea"]), t2 = num(v["kn-t2"]), c0 = num(v["kn-c0"]), lim = num(v["kn-lim"]);
  let k2s = DASH, life1 = DASH, life2 = DASH, half = DASH, msg = "";
  if (!(k1 > 0) || !(ea > 0) || !(t1 > -273.15) || !(t2 > -273.15) || !(c0 > lim) || !(lim > 0)) msg = bad;
  else {
    const T1 = t1 + 273.15, T2 = t2 + 273.15;
    const k2 = k1 * Math.exp(((ea * 1000) / 8.314) * (1 / T1 - 1 / T2));
    const life = (k: number) => (first ? Math.log(c0 / lim) / k : (c0 - lim) / k);
    const fmt = (d: number) => `${fixed(d, 1)} ${pick(bi("days", "روز"), locale)}  ·  ${fixed(d / 30.44, 1)} ${pick(bi("months", "ماه"), locale)}`;
    k2s = `${sig(k2)} ${first ? "day⁻¹" : "%/day"}`;
    life1 = fmt(life(k1));
    life2 = fmt(life(k2));
    if (first) half = fmt(Math.LN2 / k2);
  }
  return out([
    r(bi("Rate constant at T₂", "ثابت سرعت در T₂"), k2s),
    r(bi("Time to the limit at T₁", "زمان رسیدن به حد در T₁"), life1),
    r(bi("Time to the limit at T₂ (estimated shelf life)", "زمان رسیدن به حد در T₂ (عمر قفسه‌ای تخمینی)"), life2),
    r(bi("Half-life at T₂", "نیمه‌عمر در T₂"), half, !first),
  ], msg);
}

function runMkt(v: Values, bad: string): CalcOutput {
  const ts = parseList(v["mk-t"]);
  const dH = num(v["mk-h"]) * 1000;
  const ok = validList(ts) && dH > 0 && ts.every((t) => t > -273.15);
  let mkt = NaN;
  if (ok) {
    const k = dH / 8.3144;
    const avg = mean(ts.map((t) => Math.exp(-k / (t + 273.15))));
    mkt = k / -Math.log(avg) - 273.15;
  }
  return out([
    r(bi("Readings", "تعداد قرائت"), ok ? String(ts.length) : DASH),
    r(bi("Arithmetic mean", "میانگین حسابی"), ok ? `${fixed(mean(ts), 2)} °C` : DASH),
    r(bi("Highest reading", "بیشترین دما"), ok ? `${fixed(Math.max(...ts), 1)} °C` : DASH),
    r(bi("Mean kinetic temperature", "دمای سینتیکی میانگین"), ok ? `${fixed(mkt, 2)} °C` : DASH),
  ], ok ? "" : bad);
}

function runQ1e(v: Values, locale: Locale, bad: string): CalcOutput {
  const xs = parseList(v["q1-t"]), ys = parseList(v["q1-y"]);
  const spec = num(v["q1-spec"]);
  const down = v["q1-dir"] !== "up";
  const ok = validList(xs) && validList(ys) && xs.length === ys.length && xs.length >= 3 && xs.every((x) => x >= 0) && Number.isFinite(spec);
  let line = DASH, r2 = DASH, tval = DASH, at0 = DASH, life = DASH, cap = DASH;
  let msg = ok ? "" : pick(bi("Enter at least three time points and the same number of results, and the acceptance limit.", "دست‌کم سه نقطه زمانی، به همان تعداد نتیجه و حد پذیرش را وارد کنید."), locale);
  if (ok) {
    const n = xs.length, mx = mean(xs), my = mean(ys);
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    const syy = ys.reduce((a, y) => a + (y - my) ** 2, 0);
    const sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
    if (!(sxx > 0)) msg = bad;
    else {
      const b = sxy / sxx, a = my - b * mx;
      const s = Math.sqrt(ys.reduce((acc, y, i) => acc + (y - (a + b * xs[i])) ** 2, 0) / (n - 2));
      const t = tQuantile(0.95, n - 2);
      const bound = (x: number) => a + b * x + (down ? -1 : 1) * t * s * Math.sqrt(1 / n + (x - mx) ** 2 / sxx);
      const fails = (x: number) => (down ? bound(x) < spec : bound(x) > spec);
      const X = Math.max(...xs);
      const horizon = Math.max(60, 5 * X);
      line = `y = ${sig(a)} ${b < 0 ? "−" : "+"} ${sig(Math.abs(b))}·t`;
      r2 = syy > 0 ? fixed((sxy * sxy) / (sxx * syy), 4) : DASH;
      tval = `${fixed(t, 3)}  (df = ${n - 2})`;
      at0 = fixed(bound(0), 2);
      if (fails(0)) life = pick(bi("Limit crossed at time zero", "حد در زمان صفر رد شده است"), locale);
      else {
        let x = 0;
        while (x < horizon && !fails(x + 0.01)) x += 0.01;
        life = x >= horizon ? `> ${horizon} ${pick(bi("months", "ماه"), locale)}` : `${fixed(x, 1)} ${pick(bi("months", "ماه"), locale)}`;
      }
      cap = `${sig(Math.min(2 * X, X + 12))} ${pick(bi("months", "ماه"), locale)}`;
    }
  }
  return out([
    r(bi("Regression line", "خط رگرسیون"), line),
    r(bi("r²", "r²"), r2),
    r(bi("t (one-sided 95%)", "t (یک‌طرفه 95%)"), tval),
    r(bi("Confidence limit at time zero", "حد اطمینان در زمان صفر"), at0),
    r(bi("Shelf life supported by the data", "عمر قفسه‌ای پشتیبانی‌شده با داده‌ها"), life),
    r(bi("Extrapolation ceiling: min(2X, X + 12)", "سقف برون‌یابی: min(2X, X + 12)"), cap),
  ], msg);
}

function runHplc(v: Values, bad: string): CalcOutput {
  const au = num(v["hp-au"]), as = num(v["hp-as"]), ws = num(v["hp-ws"]), vs = num(v["hp-vs"]), p = num(v["hp-p"]);
  const wu = num(v["hp-wu"]), vu = num(v["hp-vu"]), avg = num(v["hp-avg"]), lc = num(v["hp-lc"]);
  let cs = DASH, cu = DASH, perUnit = DASH, pct = DASH, msg = "";
  if (![au, as, ws, vs, p, wu, vu, avg, lc].every((x) => x > 0)) msg = bad;
  else {
    const cStd = (ws * p) / 100 / vs, cSmp = (au / as) * cStd, mg = ((cSmp * vu) / wu) * avg;
    cs = `${sig(cStd)} mg/mL`;
    cu = `${sig(cSmp)} mg/mL`;
    perUnit = `${fixed(mg, 2)} mg`;
    pct = `${fixed((mg / lc) * 100, 1)}%`;
  }
  return out([
    r(bi("Standard concentration", "غلظت استاندارد"), cs),
    r(bi("Sample concentration found", "غلظت یافت‌شده نمونه"), cu),
    r(bi("Content per unit", "مقدار در هر واحد"), perUnit),
    r(bi("Assay (% of label claim)", "Assay (% ادعای برچسب)"), pct),
  ], msg);
}

function runImp(v: Values, locale: Locale, bad: string): CalcOutput {
  const ai = num(v["im-ai"]), as = num(v["im-as"]), cs = num(v["im-cs"]), cu = num(v["im-cu"]), rrf = num(v["im-rrf"]), lim = num(v["im-lim"]);
  let pct = DASH, verdict = DASH, msg = "";
  if (!(ai >= 0) || ![as, cs, cu, rrf].every((x) => x > 0)) msg = bad;
  else {
    const x = (ai / as) * (cs / cu) * (1 / rrf) * 100;
    pct = `${fixed(x, 3)}%`;
    if (lim > 0) verdict = pick(x <= lim ? bi("Within the limit", "در محدوده حد") : bi("Exceeds the limit", "بیش از حد"), locale);
  }
  return out([
    r(bi("Impurity (% of the active)", "ناخالصی (% نسبت به ماده مؤثره)"), pct),
    r(bi("Against the limit", "مقایسه با حد"), verdict),
  ], msg);
}

function runUv(v: Values, bad: string): CalcOutput {
  const a = num(v["uv-a"]), a1 = num(v["uv-a1"]), b = num(v["uv-b"]), vol = num(v["uv-v"]), exp = num(v["uv-exp"]), mw = num(v["uv-mw"]);
  let c = DASH, found = DASH, pct = DASH, eps = DASH, msg = "";
  if (!(a >= 0) || !(a1 > 0) || !(b > 0)) msg = bad;
  else {
    const mgml = (a / (a1 * b)) * 10;
    c = `${sig(mgml * 1000)} µg/mL`;
    if (vol > 0) {
      found = `${fixed(mgml * vol, 2)} mg`;
      if (exp > 0) pct = `${fixed(((mgml * vol) / exp) * 100, 1)}%`;
    }
    if (mw > 0) eps = `${fixed((a1 * mw) / 10, 0)} L·mol⁻¹·cm⁻¹`;
  }
  return out([
    r(bi("Concentration in the cell", "غلظت در کووت (Cell)"), c),
    r(bi("Amount found", "مقدار یافت‌شده"), found),
    r(bi("% of expected", "درصد از مقدار مورد انتظار"), pct),
    r(bi("Molar absorptivity ε", "ضریب جذب مولی ε"), eps),
  ], msg);
}

function runTit(v: Values, bad: string): CalcOutput {
  const back = v["ti-mode"] === "back";
  const w = num(v["ti-w"]), vs = num(v["ti-v"]), vb = num(v["ti-vb"]), m = num(v["ti-m"]), mn = num(v["ti-mn"]), e = num(v["ti-e"]), lod = num(v["ti-lod"]);
  let net = DASH, asIs = DASH, dried = DASH, msg = "";
  if (!(w > 0) || !(vs >= 0) || !(vb >= 0) || !(m > 0) || !(mn > 0) || !(e > 0) || !(lod >= 0 && lod < 100)) msg = bad;
  else {
    const vn = back ? vb - vs : vs - vb;
    if (!(vn > 0)) msg = bad;
    else {
      const x = ((vn * (m / mn) * e) / w) * 100;
      net = `${fixed(vn, 2)} mL`;
      asIs = `${fixed(x, 2)}%`;
      if (lod > 0) dried = `${fixed(x / (1 - lod / 100), 2)}%`;
    }
  }
  return out([
    r(bi("Net titrant volume", "حجم خالص تیترانت"), net),
    r(bi("Assay, as is", "Assay، as is"), asIs),
    r(bi("Assay, dried basis", "Assay، بر پایه خشک"), dried, !(lod > 0)),
  ], msg);
}

function runKf(v: Values, bad: string): CalcOutput {
  const sw = num(v["kf-sw"]), sv = num(v["kf-sv"]), w = num(v["kf-w"]), vol = num(v["kf-v"]), w1 = num(v["kf-w1"]), w2 = num(v["kf-w2"]);
  const okKf = sw > 0 && sv > 0 && w > 0 && vol >= 0;
  const f = okKf ? sw / sv : NaN;
  const okLod = w1 > 0 && w2 >= 0 && w2 <= w1;
  return out([
    r(bi("Water equivalence factor F", "ضریب هم‌ارزی آب F"), okKf ? `${fixed(f, 3)} mg/mL` : DASH),
    r(bi("Water content (KF)", "مقدار آب (KF)"), okKf ? `${fixed(((vol * f) / w) * 100, 2)}%` : DASH),
    r(bi("Loss on drying", "افت وزن در خشک کردن"), okLod ? `${fixed(((w1 - w2) / w1) * 100, 2)}%` : DASH),
  ], okKf || okLod ? "" : bad);
}

function runSst(v: Values, bad: string): CalcOutput {
  const t1 = num(v["ss-t1"]), t2 = num(v["ss-t2"]), w1 = num(v["ss-w1"]), w2 = num(v["ss-w2"]), w05 = num(v["ss-w05"]), f = num(v["ss-f"]);
  const areas = parseList(v["ss-areas"]);
  const okPeaks = t1 > 0 && t2 > t1 && w1 > 0 && w2 > 0;
  const okAreas = validList(areas) && areas.length >= 2;
  return out([
    r(bi("Plate count N (peak 2)", "Plate count N (پیک 2)"), okPeaks ? fixed(5.54 * (t2 / w2) ** 2, 0) : DASH),
    r(bi("Resolution Rs", "Resolution (Rs)"), okPeaks ? fixed((1.18 * (t2 - t1)) / (w1 + w2), 2) : DASH),
    r(bi("Tailing (symmetry) factor T", "Tailing factor (T)"), w05 > 0 && f > 0 ? fixed(w05 / (2 * f), 2) : DASH),
    r(bi("Mean area", "میانگین سطح"), okAreas ? fixed(mean(areas), 0) : DASH),
    r(bi("%RSD of areas", "%RSD سطح پیک‌ها"), okAreas ? `${fixed((sd(areas) / mean(areas)) * 100, 2)}%  (n = ${areas.length})` : DASH),
  ], okPeaks || okAreas ? "" : bad);
}

function runLin(v: Values, locale: Locale, bad: string): CalcOutput {
  const xs = parseList(v["ln-x"]), ys = parseList(v["ln-y"]);
  const ok = validList(xs) && validList(ys) && xs.length === ys.length && xs.length >= 3;
  let slope = DASH, icpt = DASH, rcoef = DASH, r2 = DASH, sres = DASH, lod = DASH, loq = DASH;
  let msg = ok ? "" : pick(bi("Enter at least three x values and the same number of y values.", "دست‌کم سه مقدار x و به همان تعداد مقدار y وارد کنید."), locale);
  if (ok) {
    const mx = mean(xs), my = mean(ys);
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    const syy = ys.reduce((a, y) => a + (y - my) ** 2, 0);
    const sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
    if (!(sxx > 0)) msg = bad;
    else {
      const b = sxy / sxx, a = my - b * mx;
      const s = Math.sqrt(ys.reduce((acc, y, i) => acc + (y - (a + b * xs[i])) ** 2, 0) / (xs.length - 2));
      const rr = sxy / Math.sqrt(sxx * syy);
      slope = sig(b); icpt = sig(a); rcoef = rr.toFixed(6); r2 = (rr * rr).toFixed(6); sres = sig(s);
      lod = sig((3.3 * s) / b); loq = sig((10 * s) / b);
    }
  }
  return out([
    r(bi("Slope S", "شیب S"), slope),
    r(bi("y-intercept", "عرض از مبدأ"), icpt),
    r(bi("Correlation coefficient r", "ضریب همبستگی r"), rcoef),
    r(bi("r²", "r²"), r2),
    r(bi("Residual standard deviation σ", "انحراف معیار باقیمانده σ"), sres),
    r(bi("LOD (x units)", "LOD (واحد x)"), lod),
    r(bi("LOQ (x units)", "LOQ (واحد x)"), loq),
  ], msg);
}

function runStd(v: Values, bad: string): CalcOutput {
  const e = num(v["sd-e"]), nom = num(v["sd-nom"]), w = num(v["sd-w"]), p = num(v["sd-p"]), vol = num(v["sd-v"]), blank = num(v["sd-b"]);
  const ok = e > 0 && nom > 0 && w > 0 && p > 0 && p <= 100 && vol > blank && blank >= 0;
  const M = ok ? (w * (p / 100)) / ((vol - blank) * e) : NaN;
  const reps = parseList(v["sd-rep"]);
  const okR = validList(reps) && reps.length >= 2 && reps.every((x) => x > 0);
  return out([
    r(bi("Molarity", "مولاریته"), ok ? `${fixed(M, 5)} M` : DASH),
    r(bi("Factor f = M / M nominal", "ضریب f (نسبت M به M اسمی)"), ok ? fixed(M / nom, 4) : DASH),
    r(bi("Replicates: mean", "تکرارها: میانگین"), okR ? `${fixed(mean(reps), 5)} M` : DASH, !okR),
    r(bi("Replicates: RSD", "تکرارها: RSD"), okR ? `${fixed((sd(reps) / mean(reps)) * 100, 3)}%` : DASH, !okR),
  ], ok ? "" : bad);
}

function runRot(v: Values, locale: Locale, bad: string): CalcOutput {
  const neat = v["ro-mode"] === "neat";
  const a = num(v["ro-a"]) - (num(v["ro-ab"]) || 0), l = num(v["ro-l"]);
  const w = num(v["ro-w"]), vol = num(v["ro-vol"]), lod = num(v["ro-lod"]) || 0, rho = num(v["ro-rho"]);
  const lo = num(v["ro-min"]), hi = num(v["ro-max"]);
  const c = !neat && w > 0 && vol > 0 && lod >= 0 && lod < 100 ? (w * (1 - lod / 100) * 100) / vol : NaN;
  const ok = Number.isFinite(a) && l > 0 && (neat ? rho > 0 : c > 0);
  const spec = ok ? (neat ? a / (l * rho) : (100 * a) / (l * c)) : NaN;
  const hasRange = Number.isFinite(lo) && Number.isFinite(hi) && hi >= lo;
  return out([
    r(bi("Concentration c (g/100 mL)", "غلظت c (گرم در 100 میلی‌لیتر)"), Number.isFinite(c) ? fixed(c, 4) : DASH, neat),
    r(bi("Specific optical rotation [α]", "چرخش نوری ویژه [α]"), ok ? `${spec >= 0 ? "+" : "−"}${fixed(Math.abs(spec), 2)}°` : DASH),
    r(bi("Conclusion", "نتیجه"), ok && hasRange ? pick(spec >= lo && spec <= hi ? bi("Within the range", "در محدوده") : bi("Outside the range", "خارج از محدوده"), locale) : DASH),
  ], ok ? "" : bad);
}

function runQ3c(v: Values, locale: Locale, bad: string): CalcOutput {
  const pde = Number(v["rs-pde"]), dose = Number(v["rs-dose"]);
  const masses = parseMeasurementList(v["rs-m"]), ppms = parseMeasurementList(v["rs-ppm"]);
  const ok = Number.isFinite(pde) && pde > 0;
  const doseOk = Number.isFinite(dose) && dose > 0;
  const assessment = assessResidualSolvents({ pde, dose, masses, ppms });
  const complete = assessment.status === "within" || assessment.status === "exceeds";
  const conclusions = {
    invalid: bi("Invalid input: enter a positive daily dose, PDE and masses, and nonnegative concentrations.", "ورودی نامعتبر: دوز روزانه، PDE و جرم‌های مثبت و غلظت‌های نامنفی وارد کنید."),
    "not-entered": bi("Not assessed: enter data for all components.", "ارزیابی نشده: داده‌های همه اجزا را وارد کنید."),
    unpaired: bi("Incomplete: provide one concentration for every component mass.", "ناقص: برای جرم هر جزء یک غلظت وارد کنید."),
    "mass-exceeds-dose": bi("Invalid: total component mass exceeds the daily dose.", "نامعتبر: مجموع جرم اجزا از دوز روزانه بیشتر است."),
    incomplete: bi("Incomplete: component mass is below the daily dose; cannot establish compliance.", "ناقص: مجموع جرم اجزا کمتر از دوز روزانه است؛ انطباق قابل اثبات نیست."),
    "incomplete-exceeds": bi("Incomplete: entered subtotal already exceeds the PDE.", "ناقص: دریافت محاسبه‌شده از اجزای واردشده به تنهایی بیش از PDE است."),
    within: bi("Calculated total within PDE for the entered data", "مجموع محاسبه‌شده برای داده‌های واردشده در محدوده PDE است"),
    exceeds: bi("Calculated total exceeds PDE", "مجموع محاسبه‌شده بیش از PDE است"),
  };
  return out([
    r(bi("Option 1 reference limit (10 g/day)", "حد مرجع روش 1 (10 گرم در روز)"), ok ? `${sig(pde * 100)} ppm` : DASH),
    r(bi("Option 1 applicability", "کاربرد روش 1"), !ok || !doseOk ? pick(bi("Enter a valid PDE and daily dose", "PDE و دوز روزانه معتبر وارد کنید"), locale)
      : assessment.option1Applicable
        ? pick(bi("Dose is at most 10 g/day; each component must meet the limit", "دوز حداکثر 10 گرم در روز است؛ هر جزء باید در محدوده حد باشد"), locale)
        : pick(bi("Dose exceeds 10 g/day; Option 1 alone is insufficient", "دوز بیشتر از 10 گرم در روز است؛ روش 1 به تنهایی کافی نیست"), locale)),
    r(bi("Limit for this daily dose", "حد برای این دوز روزانه"), ok && doseOk ? `${sig((1000 * pde) / dose)} ppm` : DASH),
    r(bi("Option 2: sum of entered component masses", "روش 2: مجموع جرم اجزای واردشده"), assessment.componentMass === null ? DASH : `${sig(assessment.componentMass)} / ${sig(dose)} g/day`, assessment.componentMass === null),
    r(complete ? bi("Option 2: calculated total daily intake", "روش 2: دریافت روزانه کل محاسبه‌شده") : bi("Option 2: subtotal from entered components", "روش 2: دریافت روزانه از اجزای واردشده"), assessment.intake === null ? DASH : `${sig(assessment.intake)} mg/day`, assessment.intake === null),
    r(bi("Option 2: conclusion", "روش 2: نتیجه"), pick(conclusions[assessment.status], locale)),
  ], ok && doseOk ? "" : bad);
}

function runQ3d(v: Values, locale: Locale, bad: string): CalcOutput {
  const row = q3dElements.find((e) => e[0] === v["q3-el"]);
  const pde = row ? row[v["q3-route"] === "par" ? 4 : v["q3-route"] === "inh" ? 5 : 3] : NaN;
  const dose = num(v["q3-dose"]), c = num(v["q3-c"]);
  const ok = pde > 0 && dose > 0;
  const limit = ok ? pde / dose : NaN;
  const hasC = ok && c >= 0;
  const share = hasC ? ((c * dose) / pde) * 100 : NaN;
  return out([
    r(bi("PDE", "PDE"), ok ? `${pde} µg/day` : DASH),
    r(bi("Permitted concentration", "غلظت مجاز"), ok ? `${sig(limit)} µg/g` : DASH),
    r(bi("Control threshold (30% of PDE)", "آستانه کنترل (30% PDE)"), ok ? `${sig(0.3 * limit)} µg/g` : DASH),
    r(bi("Daily intake", "دریافت روزانه"), hasC ? `${sig(c * dose)} µg/day  ·  ${fixed(share, 1)}% PDE` : DASH),
    r(bi("Conclusion", "نتیجه"), hasC ? pick(share <= 30 ? bi("Below the control threshold", "کمتر از آستانه کنترل") : share <= 100 ? bi("Within the PDE: additional controls needed", "در محدوده PDE: کنترل بیشتر لازم است") : bi("Exceeds the PDE", "بیش از PDE"), locale) : DASH),
  ], ok ? "" : bad);
}

function runNitro(v: Values, locale: Locale, bad: string): CalcOutput {
  const ai = num(v["ni-ai"]), mdd = num(v["ni-mdd"]), c = num(v["ni-c"]);
  const ok = ai > 0 && mdd > 0;
  const limit = ok ? ai / mdd : NaN;
  const hasC = ok && c >= 0;
  const intake = hasC ? c * mdd : NaN;
  return out([
    r(bi("Limit", "حد مجاز"), ok ? `${sig(limit)} ppm  ·  ${sig(limit * 1000)} ppb` : DASH),
    r(bi("Daily intake at the measured level", "دریافت روزانه در مقدار اندازه‌گیری‌شده"), hasC ? `${sig(intake)} ng/day  ·  ${fixed((intake / ai) * 100, 1)}% AI` : DASH),
    r(bi("Conclusion", "نتیجه"), hasC ? pick(intake <= ai ? bi("Within the AI", "در محدوده AI") : bi("Exceeds the AI", "بیش از AI"), locale) : DASH),
  ], ok ? "" : bad);
}

function runLodq(v: Values, locale: Locale, bad: string): CalcOutput {
  const x = parseList(v["lq-x"]), y = parseList(v["lq-y"]);
  const ok = x.length >= 3 && x.length === y.length && [...x, ...y].every(Number.isFinite);
  let slope = DASH, icpt = DASH, sigma = DASH, lod = DASH, loq = DASH, r2 = DASH;
  let msg = ok ? "" : pick(bi("Enter at least 3 concentrations and the same number of responses.", "حداقل 3 غلظت و به همان تعداد پاسخ وارد کنید."), locale);
  if (ok) {
    const n = x.length, mx = mean(x), my = mean(y);
    const sxx = x.reduce((a, xi) => a + (xi - mx) ** 2, 0);
    const sxy = x.reduce((a, xi, i) => a + (xi - mx) * (y[i] - my), 0);
    const syy = y.reduce((a, yi) => a + (yi - my) ** 2, 0);
    if (!(sxx > 0)) msg = bad;
    else {
      const b = sxy / sxx, a = my - b * mx;
      const ssr = y.reduce((acc, yi, i) => acc + (yi - (a + b * x[i])) ** 2, 0);
      const syx = Math.sqrt(ssr / (n - 2));
      const sa = syx * Math.sqrt(1 / n + mx ** 2 / sxx);
      const s = v["lq-basis"] === "int" ? sa : syx;
      slope = sig(b); icpt = sig(a); sigma = sig(s);
      r2 = syy > 0 ? fixed(1 - ssr / syy, 5) : DASH;
      if (b === 0) msg = bad;
      else {
        lod = sig((3.3 * s) / Math.abs(b));
        loq = sig((10 * s) / Math.abs(b));
        if ((10 * s) / Math.abs(b) > Math.min(...x) * 3)
          msg = pick(bi("The LOQ is far above the lowest standard; use a calibration range close to the expected limit.", "LOQ بسیار بالاتر از کمترین استاندارد است؛ منحنی کالیبراسیون را در محدوده نزدیک به حد موردانتظار تهیه کنید."), locale);
      }
    }
  }
  return out([
    r(bi("Slope (S)", "شیب (S)"), slope),
    r(bi("Intercept", "عرض از مبدأ"), icpt),
    r(bi("σ", "σ"), sigma),
    r(bi("r²", "r²"), r2),
    r(bi("LOD = 3.3σ ÷ S", "LOD = 3.3σ ÷ S"), lod),
    r(bi("LOQ = 10σ ÷ S", "LOQ = 10σ ÷ S"), loq),
  ], msg);
}

function runCpk(v: Values, locale: Locale, bad: string): CalcOutput {
  const xs = parseList(v["ck-x"]);
  const lsl = num(v["ck-lsl"]), usl = num(v["ck-usl"]);
  const hasL = Number.isFinite(lsl), hasU = Number.isFinite(usl);
  const ok = xs.length >= 2 && xs.every(Number.isFinite) && (hasL || hasU) && (!(hasL && hasU) || usl > lsl);
  let m = DASH, s = DASH, cp = DASH, cpu = DASH, cpl = DASH, cpk = DASH, ppm = DASH, verdict = DASH;
  let msg = ok ? "" : bad;
  if (ok) {
    const x = mean(xs), sdv = sd(xs);
    m = sig(x); s = sig(sdv);
    if (!(sdv > 0)) msg = pick(bi("All values are equal, so process performance indices cannot be calculated.", "همه مقادیر برابرند و شاخص عملکرد فرایند محاسبه‌پذیر نیست."), locale);
    else {
      const u = hasU ? (usl - x) / (3 * sdv) : Infinity;
      const l = hasL ? (x - lsl) / (3 * sdv) : Infinity;
      const k = Math.min(u, l);
      if (hasL && hasU) cp = fixed((usl - lsl) / (6 * sdv), 2);
      if (hasU) cpu = fixed(u, 2);
      if (hasL) cpl = fixed(l, 2);
      cpk = fixed(k, 2);
      const outP = (hasU ? 1 - phi((usl - x) / sdv) : 0) + (hasL ? phi((lsl - x) / sdv) : 0);
      ppm = outP * 1e6 < 0.01 ? "< 0.01 ppm" : `${sig(outP * 1e6)} ppm`;
      verdict = pick(k >= 1.33 ? bi("Ppk ≥ 1.33 (above common reference)", "Ppk ≥ 1.33 (بالاتر از مرجع متداول)") : k >= 1 ? bi("1.00 ≤ Ppk < 1.33 (review performance)", "1.00 ≤ Ppk < 1.33 (عملکرد بررسی شود)") : bi("Ppk < 1.00 (investigate performance)", "Ppk < 1.00 (عملکرد بررسی شود)"), locale);
      if (xs.length < 25)
        msg = pick(bi("Fewer than 25 results give a wide confidence interval on Ppk; treat the value as an estimate.", "با کمتر از 25 نتیجه، بازه اطمینان Ppk پهن است و عدد به‌دست‌آمده فقط تخمین است."), locale);
    }
  }
  return out([
    r(bi("Mean", "میانگین"), m),
    r(bi("Overall sample SD (n − 1)", "انحراف معیار کل نمونه (n − 1)"), s),
    r(bi("Pp (spread only)", "Pp (فقط پراکندگی)"), cp),
    r(bi("Ppu (upper)", "Ppu (سمت بالا)"), cpu),
    r(bi("Ppl (lower)", "Ppl (سمت پایین)"), cpl),
    r(bi("Ppk", "Ppk"), cpk),
    r(bi("Normal-assumption OOS estimate", "تخمین OOS با فرض توزیع نرمال"), ppm),
    r(bi("Reference comparison (unrounded Ppk; not capability)", "مقایسه با مرجع (Ppk گردنشده؛ نه اثبات توانایی)"), verdict),
  ], msg);
}

function runDiss(v: Values, bad: string): CalcOutput {
  const lc = num(v["ds-lc"]), vol = num(v["ds-v"]), s = num(v["ds-s"]), replaced = v["ds-rep"] !== "no";
  const times = parseList(v["ds-t"]), cs = parseList(v["ds-c"]);
  const ok = lc > 0 && vol > 0 && s >= 0 && validList(cs) && (times.length === 0 || (validList(times) && times.length === cs.length));
  const released = ok
    ? cs.map((c, n) => {
        const removed = s * cs.slice(0, n).reduce((a, b) => a + b, 0);
        const volume = replaced ? vol : vol - n * s;
        return ((c * volume + removed) / lc) * 100;
      })
    : [];
  const extras = ok ? cs.map((c, i) => r(bi(`Released at ${times[i] ?? i + 1} min`, `آزادشده در ${times[i] ?? i + 1} دقیقه`), `${fixed(released[i], 1)}%`)) : [];
  return out([
    r(bi("Time points", "تعداد زمان‌ها"), ok ? String(cs.length) : DASH),
    r(bi("Last time point released", "آزادشده در آخرین زمان"), ok ? `${fixed(released[released.length - 1], 1)}%` : DASH),
    ...extras,
  ], ok ? "" : bad);
}

function runF2(v: Values, locale: Locale): CalcOutput {
  const ref = parseList(v["f2-r"]), test = parseList(v["f2-t"]);
  const ok = validList(ref) && validList(test) && ref.length === test.length && ref.length >= 3;
  let f2 = DASH, f1 = DASH, verdict = DASH, warn = "";
  if (ok) {
    if (ref.filter((x) => x > 85).length > 1 || test.filter((x) => x > 85).length > 1)
      warn = pick(bi("More than one mean value above 85% dissolved for a product: f2 is not valid here. Use the points up to and including the first one above 85%.", "برای یک فرآورده بیش از یک میانگین بالای 85% انحلال وجود دارد و f2 در این حالت معتبر نیست. فقط نقاط تا اولین نقطه بالای 85% (همراه با خود آن) را وارد کنید."), locale);
    const n = ref.length;
    const sum2 = ref.reduce((a, x, i) => a + (x - test[i]) ** 2, 0);
    const val = 50 * Math.log10(100 / Math.sqrt(1 + sum2 / n));
    const sumAbs = ref.reduce((a, x, i) => a + Math.abs(x - test[i]), 0);
    f2 = fixed(val, 1);
    f1 = fixed((sumAbs / ref.reduce((a, b) => a + b, 0)) * 100, 1);
    verdict = pick(val >= 50 ? bi("Similar (f2 ≥ 50)", "مشابه (f2 ≥ 50)") : bi("Not similar (f2 < 50)", "غیرمشابه (f2 < 50)"), locale);
  }
  return out([
    r(bi("Similarity factor f2", "فاکتور تشابه f2"), f2),
    r(bi("Difference factor f1", "فاکتور تفاوت f1"), f1),
    r(bi("Conclusion", "نتیجه"), verdict),
  ], ok ? warn : pick(bi("Enter at least three paired time points.", "دست‌کم سه زمان جفت‌شده وارد کنید."), locale));
}

function runUdu(v: Values, locale: Locale): CalcOutput {
  const xs = parseList(v["ud-x"]);
  const n = xs.length;
  const ok = validList(xs) && (n === 10 || n === 30);
  let mx = DASH, s = DASH, mRef = DASH, av = DASH, verdict = DASH;
  if (ok) {
    const m = mean(xs), sdev = sd(xs);
    const M = m < 98.5 ? 98.5 : m > 101.5 ? 101.5 : m;
    const k = n === 10 ? 2.4 : 2.0;
    const value = Math.abs(M - m) + k * sdev;
    const l2ok = n === 10 || xs.every((x) => x >= 0.75 * M && x <= 1.25 * M);
    mx = `${fixed(m, 2)}%`;
    s = fixed(sdev, 2);
    mRef = `${fixed(M, 1)}%  ·  k = ${k}`;
    av = fixed(value, 1);
    verdict = pick(value <= 15 && l2ok ? bi("Complies (AV ≤ L1 = 15.0)", "منطبق (AV ≤ L1 = 15.0)") : n === 10 ? bi("Not met at stage 1: test 20 more units", "معیار مرحله اول احراز نشد: 20 واحد دیگر آزمون شود") : bi("Does not comply", "منطبق نیست"), locale);
  }
  return out([
    r(bi("Mean X̄", "میانگین X̄"), mx),
    r(bi("Standard deviation s", "انحراف معیار s"), s),
    r(bi("Reference value M", "مقدار مرجع M"), mRef),
    r(bi("Acceptance value AV", "مقدار پذیرش AV"), av),
    r(bi("Conclusion", "نتیجه"), verdict),
  ], ok ? "" : pick(bi("Enter the results of exactly 10 or 30 units.", "نتیجه دقیقاً 10 یا 30 واحد را وارد کنید."), locale));
}

function runEli(v: Values, locale: Locale, bad: string): CalcOutput {
  const route = v["el-route"], unit = v["el-unit"];
  const radio = route === "rad" || route === "radit";
  const K = route === "par" ? 5 : route === "it" ? 0.2 : num(v["el-k"]);
  const dose = num(v["el-dose"]), mass = num(v["el-mass"]), V = num(v["el-v"]), lam = num(v["el-lam"]);
  const C = radio || unit === "mL" ? 1 : num(v["el-c"]);
  const u = radio ? "mL" : unit;
  let M = NaN, el = NaN, mvc = NaN;
  if (radio) {
    if (V > 0) el = (route === "rad" ? 175 : 14) / V;
  } else if (K > 0 && dose > 0 && mass > 0) {
    M = dose / mass;
    el = K / M;
  }
  if (Number.isFinite(el) && lam > 0) mvc = lam / el;
  const ok = Number.isFinite(el) && lam > 0 && C > 0;
  const mvd = ok ? (el * C) / lam : NaN;
  const twoFold = ok && mvd >= 1 ? 2 ** Math.floor(Math.log2(mvd)) : NaN;
  return out([
    r(bi("K", "K"), radio ? DASH : K > 0 ? `${sig(K)} EU/kg` : DASH, radio),
    r(bi("Maximum dose per kg per hour M", "حداکثر دوز به ازای هر کیلوگرم در ساعت M"), Number.isFinite(M) ? `${sig(M)} ${u}/kg/h` : DASH, radio),
    r(bi("Endotoxin limit", "حد اندوتوکسین"), Number.isFinite(el) ? `${sig(el)} EU/${u}` : DASH),
    r(bi("Maximum valid dilution (MVD)", "حداکثر رقت معتبر (MVD)"), ok ? `1 : ${Math.floor(mvd)}` : DASH),
    r(bi("Largest two-fold dilution within the MVD", "بزرگ‌ترین رقت دوبرابری در محدوده MVD"), Number.isFinite(twoFold) ? `1 : ${twoFold}` : DASH),
    r(bi("Minimum valid concentration (MVC)", "حداقل غلظت معتبر (MVC)"), Number.isFinite(mvc) ? `${sig(mvc)} ${u}/mL` : DASH),
  ], Number.isFinite(el) && lam > 0 && C > 0
    ? mvd < 1 ? pick(bi("MVD below 1: the method is not sensitive enough; use a more sensitive lysate.", "MVD کمتر از 1 است: روش به اندازه کافی حساس نیست؛ از لیزات حساس‌تر استفاده کنید."), locale) : ""
    : bad);
}

function runLal(v: Values, locale: Locale): CalcOutput {
  const evaluation = evaluateKineticLal({
    standardConcentrations: parseMeasurementList(v["la-c"]),
    standardTimes: parseMeasurementList(v["la-t"]),
    sampleTime: num(v["la-ts"]),
    spikedTime: num(v["la-tp"]),
    spike: num(v["la-sp"]),
    dilution: num(v["la-d"]),
    limit: num(v["la-lim"]),
    negativeControl: v["la-control"],
  });
  const { slope, intercept, correlation, sample, product, recovery, recoveryLowerBound, mvd, status } = evaluation;
  const showConcentration = (c: typeof sample) =>
    c ? `${c.range === "below" ? "< " : c.range === "above" ? "> " : ""}${sig(c.value)} EU/mL` : DASH;
  const conclusions = {
    invalidCurve: bi("Not established: check the standards, negative slope and correlation", "تأیید نشده: استانداردها، شیب منفی و همبستگی را بررسی کنید"),
    invalidInputs: bi("Incomplete or invalid inputs; enter all test values", "ورودی ناقص یا نامعتبر؛ همه مقادیر آزمون را وارد کنید"),
    numericalError: bi("Numerical result unavailable; check inputs", "نتیجه عددی قابل محاسبه نیست؛ ورودی‌ها را بررسی کنید"),
    sampleAboveRange: bi("Inconclusive: sample above the calibration range", "نتیجه نامشخص: نمونه بالاتر از دامنه کالیبراسیون"),
    beyondMvd: bi("Inconclusive: dilution exceeds MVD; conformance not established", "نتیجه نامشخص: رقت بیش از MVD؛ انطباق تأیید نشده"),
    ppcOutOfRange: bi("Inconclusive: PPC outside the calibration range", "نتیجه نامشخص: PPC خارج از دامنه کالیبراسیون"),
    invalidRecovery: bi("Test invalid: check spike recovery / interference", "آزمون نامعتبر: بازیافت اسپایک / تداخل را بررسی کنید"),
    recoveryUncertain: bi("Inconclusive: below-range background makes PPC recovery uncertain", "نتیجه نامشخص: زمینه کم‌مقدار نمونه، بازیافت PPC را نامطمئن می‌کند"),
    controlPending: bi("Pending: document the negative control result", "در انتظار: نتیجه کنترل منفی را مستند کنید"),
    controlFailed: bi("Test invalid: negative control does not meet the criterion", "آزمون نامعتبر: کنترل منفی با معیار منطبق نیست"),
    noLimit: bi("Entered controls meet criteria; product limit / MVD not checked", "کنترل‌های واردشده منطبق؛ حد فرآورده / MVD بررسی نشده"),
    belowLimit: bi("Below the entered product limit; confirm approved method and specification", "کمتر از حد واردشده فرآورده؛ روش و مشخصات مصوب را تأیید کنید"),
    atLimit: bi("At the entered limit; check the approved acceptance criterion", "روی حد واردشده؛ معیار پذیرش مصوب را بررسی کنید"),
    aboveLimit: bi("Exceeds the entered product limit", "بیش از حد واردشده فرآورده"),
  };
  return out([
    r(bi("Slope b (log T vs log C)", "شیب b (log T در برابر log C)"), slope !== undefined && intercept !== undefined ? `${fixed(slope, 4)}  ·  a = ${fixed(intercept, 4)}` : DASH),
    r(bi("|r| (≥ 0.980)", "ضریب همبستگی |r| ≥ 0.980"), correlation !== undefined ? `${fixed(Math.abs(correlation), 4)}  ${Math.abs(correlation) >= 0.98 ? "✓" : "✗"}` : DASH),
    r(bi("Maximum valid dilution (MVD)", "حداکثر رقت معتبر (MVD)"), mvd !== undefined ? `1 : ${sig(mvd)}` : DASH),
    r(bi("Endotoxin in the diluted sample", "اندوتوکسین در نمونه رقیق‌شده"), showConcentration(sample)),
    r(bi("Endotoxin in the product", "اندوتوکسین در فرآورده"), showConcentration(product)),
    r(bi("Spike recovery (50–200%)", "بازیافت اسپایک (50 تا 200%)"), recovery === undefined ? DASH : recoveryLowerBound === undefined ? `${sig(recovery)}%` : `${sig(recoveryLowerBound)}–${sig(recovery)}%`),
    r(bi("Conclusion", "نتیجه"), pick(conclusions[status], locale)),
  ]);
}

function runGel(v: Values, locale: Locale, bad: string): CalcOutput {
  const lam = num(v["ge-lam"]), d = num(v["ge-d"]);
  const w = parseList(v["ge-w"]), p = parseList(v["ge-p"]);
  const okW = lam > 0 && validList(w) && w.every((x) => x > 0);
  const okP = lam > 0 && validList(p) && p.every((x) => x > 0);
  const within = (g: number) => g >= 0.5 * lam && g <= 2 * lam;
  const geoMean = (xs: number[]) => 10 ** mean(xs.map(Math.log10));
  const gw = okW ? geoMean(w) : NaN, gp = okP ? geoMean(p) : NaN;
  return out([
    r(bi("Acceptable range (0.5λ–2λ)", "محدوده قابل قبول (0.5λ تا 2λ)"), lam > 0 ? `${sig(0.5 * lam)} – ${sig(2 * lam)} EU/mL` : DASH),
    r(bi("Geometric mean end-point, water", "میانگین هندسی نقطه پایانی، آب"), okW ? `${sig(gw)} EU/mL` : DASH),
    r(bi("Labelled sensitivity", "حساسیت برچسب"), okW ? pick(within(gw) ? bi("Confirmed", "تأیید شد") : bi("Not confirmed", "تأیید نشد"), locale) : DASH),
    r(bi("Geometric mean end-point, product", "میانگین هندسی نقطه پایانی، فرآورده"), okP ? `${sig(gp)} EU/mL` : DASH, !okP),
    r(bi("Interfering factors", "عوامل تداخل‌کننده"), okP ? pick(within(gp) ? bi("No interference at this dilution", "در این رقت تداخلی ندارد") : bi("Interferes: dilute further or treat", "تداخل دارد: بیشتر رقیق یا عمل‌آوری کنید"), locale) : DASH, !okP),
    r(bi("Negative limit test means endotoxin below", "منفی بودن آزمون حدی یعنی اندوتوکسین کمتر از"), lam > 0 && d >= 1 ? `${sig(lam * d)} EU/mL` : DASH),
  ], okW ? "" : bad);
}

function runF0(v: Values, bad: string): CalcOutput {
  const temps = parseList(v["f0-t"]);
  const dt = num(v["f0-dt"]), z = num(v["f0-z"]), ref = num(v["f0-ref"]);
  const ok = validList(temps) && dt > 0 && z > 0 && Number.isFinite(ref);
  const rates = ok ? temps.map((t) => 10 ** ((t - ref) / z)) : [];
  const rect = ok ? dt * rates.reduce((a, b) => a + b, 0) : NaN;
  const trap = ok && rates.length > 1 ? dt * rates.slice(1).reduce((a, l, i) => a + (l + rates[i]) / 2, 0) : NaN;
  return out([
    r(bi("Readings", "تعداد قرائت"), ok ? String(temps.length) : DASH),
    r(bi("Maximum temperature", "حداکثر دما"), ok ? `${fixed(Math.max(...temps), 1)} °C` : DASH),
    r(bi("F₀ (sum of lethal rates × Δt)", "F₀ (مجموع نرخ کشندگی × Δt)"), ok ? `${fixed(rect, 2)} min` : DASH),
    r(bi("F₀ (trapezoidal rule)", "F₀ (قاعده ذوزنقه)"), Number.isFinite(trap) ? `${fixed(trap, 2)} min` : DASH),
  ], ok ? "" : bad);
}

function runSal(v: Values, locale: Locale, bad: string): CalcOutput {
  const n0 = num(v["sa-n0"]), n = num(v["sa-n"]), t = num(v["sa-t"]);
  const D = num(v["sa-d"]), F = num(v["sa-f"]), b = num(v["sa-b"]);
  const okD = n0 > n && n > 0 && t > 0;
  const okS = D > 0 && F >= 0 && b > 0;
  const lr = okS ? F / D : NaN;
  const logNF = okS ? Math.log10(b) - lr : NaN;
  return out([
    r(bi("D-value from the test", "مقدار D آزمون"), okD ? `${fixed(t / (Math.log10(n0) - Math.log10(n)), 2)} min` : DASH),
    r(bi("Log reduction F/D", "کاهش لگاریتمی F/D"), okS ? fixed(lr, 2) : DASH),
    r(bi("Probability of a non-sterile unit (SAL)", "احتمال واحد غیراستریل (SAL)"), okS ? sci(10 ** logNF) : DASH),
    r(bi("SAL ≤ 10⁻⁶", "SAL ≤ 10⁻⁶"), okS ? pick(logNF <= -6 ? bi("Achieved", "حاصل شد") : bi("Not achieved", "حاصل نشد"), locale) : DASH),
    r(bi("F needed for SAL 10⁻⁶", "F لازم برای SAL 10⁻⁶"), okS ? `${fixed(D * (Math.log10(b) + 6), 1)} min` : DASH),
  ], okD || okS ? "" : bad);
}

function runAch(v: Values, bad: string): CalcOutput {
  const l = num(v["ac-l"]), w = num(v["ac-w"]), h = num(v["ac-h"]), q0 = num(v["ac-q"]);
  const q = v["ac-unit"] === "cfm" ? q0 * 1.69901 : q0;
  const ok = l > 0 && w > 0 && h > 0 && q > 0;
  const vol = l * w * h, ach = q / vol;
  return out([
    r(bi("Room volume", "حجم اتاق"), ok ? `${fixed(vol, 1)} m³` : DASH),
    r(bi("Supply air flow", "دبی هوای ورودی"), ok ? `${fixed(q, 0)} m³/h` : DASH),
    r(bi("Air changes per hour (ACH)", "تعداد تعویض هوا در ساعت (ACH)"), ok ? fixed(ach, 1) : DASH),
    r(bi("Theoretical 100:1 recovery time", "زمان بازیابی نظری 100 به 1"), ok ? `${fixed((60 * Math.log(100)) / ach, 1)} min` : DASH),
  ], ok ? "" : bad);
}

function runCfu(v: Values, locale: Locale, bad: string): CalcOutput {
  const counts = parseList(v["cf-counts"]);
  const dil = num(v["cf-dil"]), vol = num(v["cf-vol"]), e = Number(v["cf-lim"]);
  const tamc = v["cf-type"] === "tamc";
  const ok = validList(counts) && counts.every((c) => c >= 0) && dil >= 1 && vol > 0;
  const cfu = ok ? (mean(counts) * dil) / vol : NaN;
  const max = 2 * 10 ** e;
  const cap = tamc ? 250 : 50;
  const over = ok && counts.some((c) => c > cap);
  return out([
    r(bi("Mean colonies per plate", "میانگین کلنی در هر پلیت"), ok ? fixed(mean(counts), 1) : DASH),
    r(bi("Count", "شمارش"), ok ? `${sig(cfu)} cfu/${v["cf-unit"]}` : DASH),
    r(bi("Maximum acceptable count", "حداکثر شمارش قابل قبول"), `${max} cfu/${v["cf-unit"]}`),
    r(bi("Conclusion", "نتیجه"), ok ? pick(cfu <= max ? bi("Complies", "منطبق") : bi("Does not comply", "منطبق نیست"), locale) : DASH),
  ], !ok ? bad : over ? pick(bi(`A plate has more than ${cap} colonies: use a higher dilution.`, `پلیتی بیش از ${cap} کلنی دارد: از رقت بالاتر استفاده کنید.`), locale) : "");
}

function runBsa(v: Values, locale: Locale, bad: string): CalcOutput {
  const h = num(v["bs-h"]), w = num(v["bs-w"]);
  const ok = h > 0 && w > 0;
  const bmi = ok ? w / (h / 100) ** 2 : NaN;
  const category = !ok ? DASH : pick(bmi < 18.5 ? bi("underweight", "کم‌وزن") : bmi < 25 ? bi("normal", "طبیعی") : bmi < 30 ? bi("overweight", "اضافه‌وزن") : bi("obese", "چاق"), locale);
  const ideal = ok ? ibw(h, v["bs-sex"]) : NaN;
  return out([
    r(bi("BSA, Mosteller", "سطح بدن، موستلر"), ok ? `${fixed(Math.sqrt((h * w) / 3600), 2)} m²` : DASH),
    r(bi("BSA, DuBois", "سطح بدن، دوبوآ"), ok ? `${fixed(0.007184 * w ** 0.425 * h ** 0.725, 2)} m²` : DASH),
    r(bi("BSA, Haycock", "سطح بدن، هایکاک"), ok ? `${fixed(0.024265 * w ** 0.5378 * h ** 0.3964, 2)} m²` : DASH),
    r(bi("BMI", "شاخص توده بدنی (BMI)"), ok ? `${fixed(bmi, 1)} kg/m²  ·  ${category}` : DASH),
    r(bi("Ideal body weight (Devine)", "وزن ایده‌آل (دیواین)"), ok && ideal > 0 ? `${fixed(ideal, 1)} kg` : DASH),
    r(bi("Adjusted body weight", "وزن اصلاح‌شده"), ok && ideal > 0 ? `${fixed(adjusted(w, ideal), 1)} kg` : DASH),
  ], ok ? "" : bad);
}

function runCrcl(v: Values, bad: string): CalcOutput {
  const age = num(v["cr-age"]), w = num(v["cr-w"]), h = num(v["cr-h"]);
  const female = v["cr-sex"] === "f";
  const scrIn = num(v["cr-scr"]);
  const scr = v["cr-unit"] === "umol" ? scrIn / 88.4 : scrIn;
  const ok = age >= 18 && age < 140 && w > 0 && scr > 0;
  const ideal = h > 0 ? ibw(h, v["cr-sex"]) : NaN;
  const basis = v["cr-wt"];
  const weight = basis === "ideal" ? ideal : basis === "adjusted" ? adjusted(w, ideal) : w;
  const cg = ok && weight > 0 ? (((140 - age) * weight) / (72 * scr)) * (female ? 0.85 : 1) : NaN;
  const k = female ? 0.7 : 0.9, a = female ? -0.241 : -0.302;
  const egfr = ok ? 142 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -1.2 * 0.9938 ** age * (female ? 1.012 : 1) : NaN;
  return out([
    r(bi("Serum creatinine", "کراتینین سرم"), scr > 0 ? `${fixed(scr, 2)} mg/dL  ·  ${fixed(scr * 88.4, 0)} µmol/L` : DASH),
    r(bi("Weight used", "وزن به‌کاررفته"), weight > 0 ? `${fixed(weight, 1)} kg` : DASH),
    r(bi("CrCl, Cockcroft–Gault", "کلیرانس کراتینین، کاکرافت–گالت"), Number.isFinite(cg) ? `${fixed(cg, 0)} mL/min` : DASH),
    r(bi("eGFR, CKD-EPI 2021", "eGFR، CKD-EPI 2021"), Number.isFinite(egfr) ? `${fixed(egfr, 0)} mL/min/1.73 m²  ·  ${gStage(egfr)}` : DASH),
  ], ok && (basis === "actual" || h > 0) ? "" : bad);
}

function runInf(v: Values, bad: string): CalcOutput {
  const mode = v["in-mode"];
  const amt = num(v["in-amt"]), vol = num(v["in-vol"]), rate = num(v["in-rate"]), w = num(v["in-w"]), df = num(v["in-df"]);
  const units = mode === "uh";
  const ok = amt > 0 && vol > 0 && rate > 0 && (mode !== "mcgkgmin" || w > 0);
  const conc = ok ? amt / vol : NaN;
  const perHour = mode === "mcgkgmin" ? (rate * w * 60) / 1000 : rate;
  const mlh = ok ? perHour / conc : NaN;
  const hours = ok ? vol / mlh : NaN;
  const minutes = Math.round(hours * 60);
  const hm = Number.isFinite(hours) ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min` : DASH;
  const u = units ? "units" : "mg";
  return out([
    r(bi("Concentration", "غلظت"), ok ? (units ? `${sig(conc)} units/mL` : `${sig(conc)} mg/mL  ·  ${sig(conc * 1000)} µg/mL`) : DASH),
    r(bi("Dose per hour", "دوز در ساعت"), ok ? `${sig(perHour)} ${u}/h` : DASH, mode !== "mcgkgmin"),
    r(bi("Infusion rate", "سرعت انفوزیون"), ok ? `${fixed(mlh, 1)} mL/h` : DASH),
    r(bi("Drip rate", "سرعت قطره"), ok && df > 0 ? `${fixed((mlh * df) / 60, 0)} drops/min` : DASH),
    r(bi("Time to infuse the bag", "زمان تخلیه کیسه"), hm),
  ], ok ? "" : bad);
}

function runPk(v: Values, bad: string): CalcOutput {
  const c1 = num(v["pk-c1"]), t1 = num(v["pk-t1"]), c2 = num(v["pk-c2"]), t2 = num(v["pk-t2"]);
  const vd = num(v["pk-vd"]), f = num(v["pk-f"]), d = num(v["pk-d"]), tau = num(v["pk-tau"]), ct = num(v["pk-ct"]);
  const ok = c1 > c2 && c2 > 0 && t2 > t1;
  const k = ok ? Math.log(c1 / c2) / (t2 - t1) : NaN;
  const half = Math.LN2 / k;
  const okV = ok && vd > 0;
  const cl = okV ? k * vd : NaN;
  const okD = okV && f > 0 && f <= 1 && d > 0 && tau > 0;
  const okT = okV && f > 0 && f <= 1 && ct > 0;
  return out([
    r(bi("Elimination rate constant k", "ثابت سرعت حذف k"), ok ? `${fixed(k, 4)} h⁻¹` : DASH),
    r(bi("Half-life t½", "نیمه‌عمر t½"), ok ? `${fixed(half, 2)} h` : DASH),
    r(bi("Clearance CL = k·Vd", "کلیرانس (CL = k·Vd)"), okV ? `${fixed(cl, 2)} L/h` : DASH),
    r(bi("Time to ~90% of steady state", "زمان رسیدن به حدود 90% حالت پایدار"), ok ? `${fixed(3.32 * half, 1)} h` : DASH),
    r(bi("Accumulation factor R", "ضریب تجمع R"), ok && tau > 0 ? fixed(1 / (1 - Math.exp(-k * tau)), 2) : DASH),
    r(bi("Average steady-state concentration", "غلظت میانگین حالت پایدار"), okD ? `${fixed((f * d) / (cl * tau), 2)} mg/L` : DASH),
    r(bi("Loading dose for the target", "دوز بارگیری برای غلظت هدف"), okT ? `${sig((ct * vd) / f)} mg` : DASH),
    r(bi("Maintenance dose for the target", "دوز نگهدارنده برای غلظت هدف"), okT && tau > 0 ? `${sig((ct * cl * tau) / f)} mg / ${sig(tau)} h` : DASH),
  ], ok ? "" : bad);
}

function runHed(v: Values, bad: string): CalcOutput {
  const km = speciesKm[v["hd-sp"]] ?? NaN;
  const dose = num(v["hd-dose"]), sf = num(v["hd-sf"]), bw = num(v["hd-bw"]);
  const ok = km > 0 && dose > 0;
  const hed = ok ? (dose * km) / 37 : NaN;
  const okS = ok && sf >= 1;
  return out([
    r(bi("Divide the animal dose by", "دوز حیوانی تقسیم بر"), ok ? fixed(37 / km, 1) : DASH),
    r(bi("HED", "دوز معادل انسانی (HED)"), ok ? `${sig(hed)} mg/kg${bw > 0 ? `  ·  ${sig(hed * bw)} mg` : ""}` : DASH),
    r(bi("MRSD = HED ÷ safety factor", "MRSD (HED تقسیم بر ضریب اطمینان)"), okS ? `${sig(hed / sf)} mg/kg${bw > 0 ? `  ·  ${sig((hed / sf) * bw)} mg` : ""}` : DASH),
  ], ok ? "" : bad);
}

export { q3cSolvents, q3dClass, q3dElements, solutes, vitaminForms };
