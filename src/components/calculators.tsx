"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { calculation, calculationGroups, calculationPath, calculationRefs, calculations, referencesAccess, refUrl, type CalculationKey } from "@/content/calculations";
import { fixed, sig } from "./calc-format";
import { Choice, DASH, NumberInput, Panel, PresetSelect, Select, bad, isLocked, num, type Ctx, type Preset, type Values } from "./calc/ui";
import { Caps, Coat, Flow, Tab } from "./calc/formulation";
import { Conc, Fpd, Kin, Osm } from "./calc/solutions";
import { Diss, F2, Hplc, Imp, Kf, Lin, Sst, Tit, Udu, Uv } from "./calc/analysis";
import { Fri, Maco, Moist, Wv, manufacturingDefaults } from "./calc/manufacturing";
import { Mkt, Q1e, stabilityDefaults } from "./calc/stability";
import { Nitro, Q3c, Q3d, Rot, Std, qualityDefaults } from "./calc/quality";
import { Cfu, Eli, F0, Gel, Lal, Sal, microDefaults } from "./calc/micro";
import { Bsa, Crcl, Hed, Inf, Pk, clinicalDefaults } from "./calc/clinical";
import { Ach, Cpk, Lodq, Samp, Yld, gmpDefaults } from "./calc/gmp";
import { Salt, saltDefaults } from "./calc/salt";
import { useUrlParam } from "@/lib/use-url-param";
import { useGuestUse } from "@/lib/use-guest-use";
import { CalcPrintButton } from "./calc-print";
import { account } from "@/content/account";
import { GuestLimit } from "./guest-limit";


/*
 * The pharmaceutical calculators. Formulas and presets follow the approved
 * design; every result recomputes on each keystroke.
 */

// ---------- 1. HLB blend ----------

const hlbPairs: Preset[] = [
  { label: bi("Span 80 + Tween 80", "Span 80 + Tween 80"), values: ["4.3", "15.0"] },
  { label: bi("Span 60 + Tween 60", "Span 60 + Tween 60"), values: ["4.7", "14.9"] },
  { label: bi("Span 20 + Tween 20", "Span 20 + Tween 20"), values: ["8.6", "16.7"] },
];

function Hlb({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const lo = num(v["h-lo"]), hi = num(v["h-hi"]), r = num(v["h-req"]), m = num(v["h-mass"]);
  let plo = DASH, phi = DASH, msg = "";
  if (!(hi > lo) || !Number.isFinite(r) || !(m >= 0)) msg = bad(ctx);
  else if (r < lo || r > hi)
    msg = bi("The required HLB must lie between the two emulsifiers.", "HLB موردنیاز باید بین HLB دو امولسیون‌کننده باشد.")[locale];
  else {
    const b = (r - lo) / (hi - lo);
    plo = `${fixed((1 - b) * 100, 1)}%  ·  ${fixed((1 - b) * m)} g`;
    phi = `${fixed(b * 100, 1)}%  ·  ${fixed(b * m)} g`;
  }
  const locked = isLocked(ctx, "h-pair");
  return (
    <Panel
      ctx={ctx}
      title={calculation("hlb").title}
      form={
        <>
          <PresetSelect ctx={ctx} id="h-pair" label={bi("Emulsifier pair", "زوج امولسیون‌کننده")} presets={hlbPairs} targets={["h-lo", "h-hi"]} />
          <NumberInput ctx={ctx} id="h-lo" label={bi("HLB of low-HLB emulsifier", "HLB امولسیون‌کننده با HLB پایین")} readOnly={locked} />
          <NumberInput ctx={ctx} id="h-hi" label={bi("HLB of high-HLB emulsifier", "HLB امولسیون‌کننده با HLB بالا")} readOnly={locked} />
          <NumberInput ctx={ctx} id="h-req" label={bi("Required HLB of the oil phase", "HLB موردنیاز فاز روغنی")} />
          <NumberInput ctx={ctx} id="h-mass" label={bi("Total emulsifier (g)", "مقدار کل امولسیون‌کننده (گرم)")} />
        </>
      }
      results={[
        { label: bi("Low-HLB emulsifier", "امولسیون‌کننده HLB پایین"), value: plo },
        { label: bi("High-HLB emulsifier", "امولسیون‌کننده HLB بالا"), value: phi },
      ]}
      message={msg}
      note={bi("High-HLB fraction = (required − low) ÷ (high − low)", "کسر امولسیون‌کننده HLB بالا = (موردنیاز − پایین) ÷ (بالا − پایین)")}
    />
  );
}

// ---------- 2. Isotonicity ----------

const tonicityAgents: Preset[] = [
  { label: bi("Sodium chloride (E = 1.00)", "سدیم کلراید (E = 1.00)"), values: ["1"] },
  { label: bi("Dextrose monohydrate (E = 0.16)", "دکستروز مونوهیدرات (E = 0.16)"), values: ["0.16"] },
];

function Iso({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const c = num(v["i-c"]), e = num(v["i-e"]), vol = num(v["i-v"]), ea = num(v["i-ea"]);
  let need = DASH, drug = DASH, add = DASH, msg = "";
  if (!(c >= 0) || !(e >= 0) || !(vol > 0) || !(ea > 0)) msg = bad(ctx);
  else {
    const n = 0.009 * vol, d = (c / 100) * vol * e, a = (n - d) / ea;
    need = `${fixed(n, 3)} g`;
    drug = `${fixed(d, 3)} g`;
    add = a > 0 ? `${fixed(a, 3)} g` : "0 g";
    if (a < 0) msg = bi("The drug alone makes the solution hypertonic.", "دارو به‌تنهایی محلول را هیپرتونیک می‌کند.")[locale];
    else if (a === 0) msg = bi("The solution is already isotonic.", "محلول هم‌اکنون ایزوتونیک است.")[locale];
  }
  return (
    <Panel
      ctx={ctx}
      title={calculation("iso").title}
      form={
        <>
          <NumberInput ctx={ctx} id="i-c" label={bi("Drug concentration (% w/v)", "غلظت دارو (% وزنی/حجمی)")} />
          <NumberInput ctx={ctx} id="i-e" label={bi("Sodium chloride equivalent of the drug (E)", "معادل سدیم کلراید دارو (E)")} />
          <NumberInput ctx={ctx} id="i-v" label={bi("Volume to prepare (mL)", "حجم ساخت (میلی‌لیتر)")} />
          <PresetSelect ctx={ctx} id="i-agent" label={bi("Tonicity agent", "ماده تنظیم‌کننده تونیسیته")} presets={tonicityAgents} targets={["i-ea"]} />
          <NumberInput ctx={ctx} id="i-ea" label={bi("E of the tonicity agent", "E ماده تنظیم‌کننده")} readOnly={isLocked(ctx, "i-agent")} />
        </>
      }
      results={[
        { label: bi("NaCl for isotonicity alone", "NaCl لازم بدون دارو"), value: need },
        { label: bi("NaCl equivalent of the drug", "معادل NaCl دارو"), value: drug },
        { label: bi("Tonicity agent to add", "مقدار ماده تنظیم‌کننده"), value: add },
      ]}
      message={msg}
      note={bi("Agent (g) = (0.9% × V − drug (g) × E) ÷ E of agent", "ماده تنظیم‌کننده (گرم) = (0.9% × حجم − گرم دارو × E) ÷ E ماده")}
    />
  );
}

// ---------- 3. Dilution and alligation ----------

function Dil({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const hi = num(v["d-hi"]), lo = num(v["d-lo"]), t = num(v["d-t"]), q = num(v["d-q"]);
  let ahi = DASH, alo = DASH, ratio = DASH, msg = "";
  if (!(hi > lo) || !(lo >= 0) || !Number.isFinite(t) || !(q >= 0)) msg = bad(ctx);
  else if (t < lo || t > hi) msg = bi("The target must lie between the two strengths.", "غلظت هدف باید بین دو غلظت باشد.")[locale];
  else {
    const a = (q * (t - lo)) / (hi - lo);
    ahi = fixed(a);
    alo = fixed(q - a);
    ratio = `${fixed(t - lo, 2)} : ${fixed(hi - t, 2)}`;
  }
  return (
    <Panel
      ctx={ctx}
      title={calculation("dil").title}
      form={
        <>
          <NumberInput ctx={ctx} id="d-hi" label={bi("Higher strength", "غلظت بالاتر")} />
          <NumberInput ctx={ctx} id="d-lo" label={bi("Lower strength (0 for a plain diluent)", "غلظت پایین‌تر (برای حلال خالص 0)")} />
          <NumberInput ctx={ctx} id="d-t" label={bi("Target strength", "غلظت هدف")} />
          <NumberInput ctx={ctx} id="d-q" label={bi("Final quantity", "مقدار نهایی")} />
        </>
      }
      results={[
        { label: bi("Higher-strength portion", "سهم غلظت بالاتر"), value: ahi },
        { label: bi("Lower-strength portion", "سهم غلظت پایین‌تر"), value: alo },
        { label: bi("Ratio (high : low)", "نسبت (بالا : پایین)"), value: ratio },
      ]}
      message={msg}
      note={bi(
        "Parts of high = target − low; parts of low = high − target. Strengths share one unit, and portions come out in the unit of the final quantity.",
        "سهم غلظت بالا = هدف − پایین؛ سهم غلظت پایین = بالا − هدف. غلظت‌ها باید یک واحد داشته باشند و سهم‌ها با واحد مقدار نهایی به دست می‌آیند.",
      )}
    />
  );
}

// ---------- 4. Buffer design and preparation ----------

/** pKa (25 °C), charge of the acid form, MW of the acid form, MW of the base form. */
const bufferSystems: Preset[] = [
  {
    label: bi("Acetate: acetic acid / sodium acetate trihydrate (pKa 4.76)", "استات: استیک اسید / سدیم استات تری‌هیدرات (pKa 4.76)"),
    values: ["4.76", "0", "60.05", "136.08"],
  },
  {
    label: bi("Phosphate: NaH₂PO₄·2H₂O / Na₂HPO₄·2H₂O (pKa₂ 7.21)", "فسفات: NaH₂PO₄·2H₂O / Na₂HPO₄·2H₂O (pKa₂ 7.21)"),
    values: ["7.21", "-1", "156.01", "177.99"],
  },
  {
    label: bi("Citrate: disodium hydrogen citrate 1.5H₂O / trisodium citrate 2H₂O (pKa₃ 6.40)", "سیترات: دی‌سدیم هیدروژن سیترات 1.5H₂O / تری‌سدیم سیترات 2H₂O (pKa₃ 6.40)"),
    values: ["6.40", "-2", "263.11", "294.10"],
  },
  {
    label: bi("Tris: Tris hydrochloride / Tris base (pKa 8.07)", "تریس: تریس هیدروکلراید / تریس باز (pKa 8.07)"),
    values: ["8.07", "1", "157.60", "121.14"],
  },
  {
    label: bi("Carbonate: NaHCO₃ / Na₂CO₃ (pKa₂ 10.33)", "کربنات: NaHCO₃ / Na₂CO₃ (pKa₂ 10.33)"),
    values: ["10.33", "-1", "84.01", "105.99"],
  },
];

/** Ionic strength (mM) of an acid/base pair with monovalent counter-ions; the base form carries one charge less. */
function ionicStrength(acid: number, base: number, zAcid: number) {
  const zBase = zAcid - 1;
  return 0.5 * (acid * (zAcid ** 2 + Math.abs(zAcid)) + base * (zBase ** 2 + Math.abs(zBase)));
}

function Buf({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const pk = num(v["b-pka"]), ph = num(v["b-ph"]), c = num(v["b-c"]), vol = num(v["b-v"]);
  const za = num(v["b-za"]), mwa = num(v["b-mwa"]), mwb = num(v["b-mwb"]);
  let ratio = DASH, base = DASH, acid = DASH, gBase = DASH, gAcid = DASH, ionic = DASH, msg = "";
  if (![pk, ph, za].every(Number.isFinite) || !(c >= 0) || !(vol >= 0) || !(mwa > 0) || !(mwb > 0)) msg = bad(ctx);
  else {
    const r = Math.pow(10, ph - pk), b = (c * r) / (1 + r), a = c / (1 + r);
    const mmolB = (b * vol) / 1000, mmolA = (a * vol) / 1000;
    ratio = `${fixed(r, 3)} : 1`;
    base = `${fixed(b)} mM  ·  ${fixed(mmolB)} mmol`;
    acid = `${fixed(a)} mM  ·  ${fixed(mmolA)} mmol`;
    gBase = `${fixed((mmolB * mwb) / 1000, 3)} g`;
    gAcid = `${fixed((mmolA * mwa) / 1000, 3)} g`;
    ionic = `${fixed(ionicStrength(a, b, za))} mM`;
    if (Math.abs(ph - pk) > 1)
      msg = bi(
        "Target pH is more than 1 unit from the pKa, so buffer capacity will be weak.",
        "pH هدف بیش از 1 واحد با pKa فاصله دارد و ظرفیت بافری ضعیف خواهد بود.",
      )[locale];
  }
  const locked = isLocked(ctx, "b-sys");
  return (
    <Panel
      ctx={ctx}
      title={calculation("buf").title}
      form={
        <>
          <PresetSelect ctx={ctx} id="b-sys" label={bi("Buffer system", "سیستم بافری")} presets={bufferSystems} targets={["b-pka", "b-za", "b-mwa", "b-mwb"]} />
          <NumberInput ctx={ctx} id="b-pka" label={bi("pKa", "pKa")} readOnly={locked} />
          <NumberInput ctx={ctx} id="b-ph" label={bi("Target pH", "pH هدف")} />
          <NumberInput ctx={ctx} id="b-c" label={bi("Total buffer concentration (mM)", "غلظت کل بافر (میلی‌مولار)")} />
          <NumberInput ctx={ctx} id="b-v" label={bi("Volume (mL)", "حجم (میلی‌لیتر)")} />
          <NumberInput ctx={ctx} id="b-mwa" label={bi("MW of the acid form as weighed (g/mol)", "وزن مولکولی فرم اسیدی توزین‌شده (g/mol)")} readOnly={locked} />
          <NumberInput ctx={ctx} id="b-mwb" label={bi("MW of the base form as weighed (g/mol)", "وزن مولکولی فرم بازی توزین‌شده (g/mol)")} readOnly={locked} />
          <NumberInput ctx={ctx} id="b-za" label={bi("Charge of the acid form (z)", "بار الکتریکی فرم اسیدی (z)")} readOnly={locked} />
        </>
      }
      results={[
        { label: bi("Base : acid ratio", "نسبت باز به اسید"), value: ratio },
        { label: bi("Conjugate base (salt form)", "باز مزدوج (فرم نمکی)"), value: base },
        { label: bi("Acid form", "فرم اسیدی"), value: acid },
        { label: bi("Base form to weigh", "مقدار توزین فرم بازی"), value: gBase },
        { label: bi("Acid form to weigh", "مقدار توزین فرم اسیدی"), value: gAcid },
        { label: bi("Ionic strength", "قدرت یونی"), value: ionic },
      ]}
      message={msg}
      note={bi(
        "pH = pKa + log([base] ÷ [acid]); thermodynamic pKa values at 25 °C. Ionic strength I = ½ Σ cᵢzᵢ², counting monovalent counter-ions. Activity effects lower the apparent pKa (phosphate pKa₂ is about 6.8–6.9 at I ≈ 0.1 M), so adjust the final pH with a calibrated pH meter. Glacial acetic acid is a liquid: volume (mL) = mass ÷ 1.049.",
        "\u2066pH = pKa + log([A⁻] ÷ [HA])\u2069؛ مقادیر pKa ترمودینامیکی در 25 درجه سانتی‌گراد. قدرت یونی \u2066I = ½ Σ cᵢzᵢ²\u2069 با احتساب یون‌های مخالف تک‌ظرفیتی. اثر فعالیت یونی، pKa ظاهری را پایین می‌آورد (pKa₂ فسفات در \u2066I ≈ 0.1 M\u2069 حدود 6.8 تا 6.9 است)؛ بنابراین pH نهایی را با pH‌متر کالیبره‌شده تنظیم کنید. استیک اسید گلاسیال مایع است: حجم (میلی‌لیتر) = جرم ÷ 1.049.",
      )}
    />
  );
}

// ---------- 4b. Buffer capacity ----------

function BufCap({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const pk = num(v["c-pka"]), ph = num(v["c-ph"]), c = num(v["c-c"]), vol = num(v["c-v"]);
  const addB = num(v["c-base"]), addA = num(v["c-acid"]);
  let beta = DASH, betaMax = DASH, rel = DASH, newPh = DASH, shift = DASH, msg = "";
  if (![pk, ph].every(Number.isFinite) || !(c > 0) || !(vol > 0) || !(addB >= 0) || !(addA >= 0)) msg = bad(ctx);
  else {
    const ka = Math.pow(10, -pk), h = Math.pow(10, -ph);
    const b = (2.303 * c * ka * h) / (ka + h) ** 2;
    beta = `${fixed(b, 2)} mM/pH`;
    betaMax = `${fixed(0.576 * c, 2)} mM/pH`;
    rel = `${fixed((b / (0.576 * c)) * 100, 1)}%`;
    const r = Math.pow(10, ph - pk);
    const total = (c * vol) / 1000;
    const base = (total * r) / (1 + r) + addB - addA;
    const acid = total / (1 + r) - addB + addA;
    if (base <= 0 || acid <= 0)
      msg = bi(
        "The added acid or base exceeds the buffer: one form is used up and the pH is no longer buffered.",
        "اسید یا باز افزوده‌شده از ظرفیت بافر بیشتر است: یکی از دو فرم به‌طور کامل مصرف شده و pH دیگر بافری نیست.",
      )[locale];
    else {
      const p = pk + Math.log10(base / acid);
      newPh = fixed(p, 2);
      shift = `${p - ph >= 0 ? "+" : ""}${fixed(p - ph, 2)}`;
    }
  }
  return (
    <Panel
      ctx={ctx}
      title={calculation("bcap").title}
      form={
        <>
          <PresetSelect ctx={ctx} id="c-sys" label={bi("Buffer system", "سیستم بافری")} presets={bufferSystems} targets={["c-pka"]} />
          <NumberInput ctx={ctx} id="c-pka" label={bi("pKa", "pKa")} readOnly={isLocked(ctx, "c-sys")} />
          <NumberInput ctx={ctx} id="c-ph" label={bi("Buffer pH", "pH بافر")} />
          <NumberInput ctx={ctx} id="c-c" label={bi("Total buffer concentration (mM)", "غلظت کل بافر (میلی‌مولار)")} />
          <NumberInput ctx={ctx} id="c-v" label={bi("Volume (mL)", "حجم (میلی‌لیتر)")} />
          <NumberInput ctx={ctx} id="c-base" label={bi("Strong base added, e.g. NaOH (mmol)", "باز قوی افزوده‌شده، مثلاً NaOH (میلی‌مول)")} />
          <NumberInput ctx={ctx} id="c-acid" label={bi("Strong acid added, e.g. HCl (mmol)", "اسید قوی افزوده‌شده، مثلاً HCl (میلی‌مول)")} />
        </>
      }
      results={[
        { label: bi("Buffer capacity β at this pH", "ظرفیت بافری β در این pH"), value: beta },
        { label: bi("Maximum capacity (pH = pKa)", "حداکثر ظرفیت (pH = pKa)"), value: betaMax },
        { label: bi("Share of maximum", "درصد از حداکثر"), value: rel },
        { label: bi("pH after the addition", "pH پس از افزودن"), value: newPh },
        { label: bi("pH change", "تغییر pH"), value: shift },
      ]}
      message={msg}
      note={bi(
        "Van Slyke equation for a single acid/base pair: β = 2.303·C·Ka·[H₃O⁺] ÷ (Ka + [H₃O⁺])²; β is greatest at pH = pKa, where β = 0.576·C. The capacity of water itself (significant below pH 3 and above pH 11) and activity effects are ignored.",
        "معادله ون اسلایک برای یک زوج اسید و باز: \u2066β = 2.303·C·Ka·[H₃O⁺] ÷ (Ka + [H₃O⁺])²\u2069؛ بیشترین ظرفیت در \u2066pH = pKa\u2069 است که در آن \u2066β = 0.576·C\u2069. سهم خود آب (که زیر pH 3 و بالای pH 11 قابل‌توجه است) و اثر فعالیت یونی در نظر گرفته نشده است.",
      )}
    />
  );
}

// ---------- 5. Suppository base ----------

function Sup({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const cap = num(v["s-cap"]), dose = num(v["s-dose"]) / 1000, dv = num(v["s-dv"]), n = num(v["s-n"]), ov = num(v["s-ov"]);
  let per = DASH, base = DASH, drug = DASH, msg = "";
  if (!(cap > 0) || !(dose >= 0) || !(dv > 0) || !(n > 0) || !(ov >= 0)) msg = bad(ctx);
  else {
    const p = cap - dose / dv, k = n * (1 + ov / 100);
    if (p <= 0) msg = bi("The drug dose is larger than the mould can hold.", "مقدار دارو از ظرفیت قالب بیشتر است.")[locale];
    else {
      per = `${fixed(p, 3)} g`;
      base = `${fixed(p * k)} g`;
      drug = `${fixed(dose * k, 3)} g`;
    }
  }
  return (
    <Panel
      ctx={ctx}
      title={calculation("sup").title}
      form={
        <>
          <NumberInput ctx={ctx} id="s-cap" label={bi("Mould capacity (g of base)", "ظرفیت قالب (گرم پایه)")} />
          <NumberInput ctx={ctx} id="s-dose" label={bi("Drug per suppository (mg)", "دارو در هر شیاف (میلی‌گرم)")} />
          <NumberInput ctx={ctx} id="s-dv" label={bi("Displacement value", "ضریب جابه‌جایی")} />
          <NumberInput ctx={ctx} id="s-n" label={bi("Number of suppositories", "تعداد شیاف")} />
          <NumberInput ctx={ctx} id="s-ov" label={bi("Extra units for losses in the mould (%)", "اضافه برای اتلاف در قالب‌گیری (%)")} />
        </>
      }
      results={[
        { label: bi("Base per suppository", "پایه در هر شیاف"), value: per },
        { label: bi("Total base", "کل پایه"), value: base },
        { label: bi("Total drug", "کل دارو"), value: drug },
      ]}
      message={msg}
      note={bi(
        "Base per unit = mould capacity − (drug ÷ displacement value). Displacement value is the grams of drug that displace 1 g of base.",
        "پایه هر شیاف = ظرفیت قالب − (دارو ÷ ضریب جابه‌جایی). ضریب جابه‌جایی مقدار دارو (گرم) است که جای 1 گرم پایه را اشغال می‌کند.",
      )}
    />
  );
}

// ---------- 6. mg, mmol, mEq ----------

const salts: Preset[] = [
  { label: bi("Sodium chloride, NaCl", "سدیم کلراید، NaCl"), values: ["58.44", "1"] },
  { label: bi("Potassium chloride, KCl", "پتاسیم کلراید، KCl"), values: ["74.55", "1"] },
  { label: bi("Sodium bicarbonate, NaHCO₃", "سدیم بی‌کربنات، NaHCO₃"), values: ["84.01", "1"] },
  { label: bi("Calcium chloride dihydrate, CaCl₂·2H₂O", "کلسیم کلراید دی‌هیدرات، CaCl₂·2H₂O"), values: ["147.01", "2"] },
  { label: bi("Magnesium sulfate heptahydrate, MgSO₄·7H₂O", "منیزیم سولفات هپتاهیدرات، MgSO₄·7H₂O"), values: ["246.47", "2"] },
];

function Meq({ ctx }: { ctx: Ctx }) {
  const { v } = ctx;
  const mw = num(v["m-mw"]), val = num(v["m-val"]), a = num(v["m-amt"]), unit = v["m-unit"];
  let mg = DASH, mmolOut = DASH, meq = DASH, msg = "";
  if (!(mw > 0) || !(val > 0) || !(a >= 0)) msg = bad(ctx);
  else {
    const mmol = unit === "mg" ? a / mw : unit === "mmol" ? a : a / val;
    mg = `${fixed(mmol * mw)} mg`;
    mmolOut = `${fixed(mmol, 3)} mmol`;
    meq = `${fixed(mmol * val, 3)} mEq`;
  }
  const locked = isLocked(ctx, "m-salt");
  return (
    <Panel
      ctx={ctx}
      title={calculation("meq").title}
      form={
        <>
          <PresetSelect ctx={ctx} id="m-salt" label={bi("Substance", "ماده")} presets={salts} targets={["m-mw", "m-val"]} />
          <NumberInput ctx={ctx} id="m-mw" label={bi("Molecular weight (g/mol)", "وزن مولکولی (g/mol)")} readOnly={locked} />
          <NumberInput ctx={ctx} id="m-val" label={bi("Valence", "ظرفیت")} readOnly={locked} />
          <NumberInput ctx={ctx} id="m-amt" label={bi("Amount", "مقدار")} />
          <Select ctx={ctx} id="m-unit" label={bi("Unit of the amount", "واحد مقدار")} options={["mg", "mmol", "mEq"]} />
        </>
      }
      results={[
        { label: bi("Mass", "جرم"), value: mg },
        { label: bi("Millimoles", "میلی‌مول"), value: mmolOut },
        { label: bi("Milliequivalents", "میلی‌اکی‌والان"), value: meq },
      ]}
      message={msg}
      note={bi("mmol = mg ÷ MW; mEq = mmol × valence", "mmol = mg ÷ وزن مولکولی؛ mEq = mmol × ظرفیت")}
    />
  );
}

// ---------- 7. Vitamin converter ----------

/** IU per mg for each vitamin form. */
const vitaminForms = [
  { group: "Vitamin A", forms: [["Retinol", 3333.3333], ["Retinyl acetate", 2906.9767], ["Retinyl palmitate", 1818.1818], ["Beta-carotene (supplement)", 1666.6667]] },
  { group: "Vitamin D", forms: [["Cholecalciferol (D3)", 40000], ["Ergocalciferol (D2)", 40000]] },
  {
    group: "Vitamin E",
    forms: [
      ["dl-α-Tocopheryl acetate", 1.0],
      ["dl-α-Tocopherol", 1.1],
      ["dl-α-Tocopheryl acid succinate", 0.89],
      ["d-α-Tocopheryl acetate", 1.36],
      ["d-α-Tocopherol", 1.49],
      ["d-α-Tocopheryl acid succinate", 1.21],
    ],
  },
] as const;

const flatForms = vitaminForms.flatMap((g) => g.forms.map(([name, k]) => ({ group: g.group, name, k })));

function Vit({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const form = flatForms[Number(v["v-form"])] ?? flatForms[0];
  const k = form.k, a = num(v["v-amt"]), unit = v["v-unit"], isA = form.group === "Vitamin A";
  let iuOut = DASH, mcg = DASH, mgOut = DASH, rae = DASH, factor = DASH, msg = "";
  if (!(a >= 0)) msg = bad(ctx);
  else {
    const mg = unit === "IU" ? a / k : unit === "µg" ? a / 1000 : unit === "mg" ? a : a * 1000;
    const iu = mg * k;
    iuOut = `${sig(iu)} IU`;
    mcg = `${sig(mg * 1000)} µg`;
    mgOut = `${sig(mg)} mg`;
    rae = `${sig(iu * 0.3)} µg RAE`;
    factor = k >= 100 ? `1 IU = ${sig(1000 / k)} µg` : `1 mg = ${sig(k)} IU`;
  }
  return (
    <Panel
      ctx={ctx}
      title={calculation("vit").title}
      form={
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="v-form" className="text-sm text-muted">
              {bi("Vitamin and chemical form", "ویتامین و فرم شیمیایی")[locale]}
            </label>
            <select id="v-form" className="field-input" dir="ltr" value={v["v-form"]} onChange={(e) => ctx.set("v-form", e.target.value)}>
              {vitaminForms.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.forms.map(([name]) => {
                    const i = flatForms.findIndex((f) => f.name === name);
                    return (
                      <option key={name} value={i}>
                        {name}
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
          </div>
          <NumberInput ctx={ctx} id="v-amt" label={bi("Amount", "مقدار")} />
          <Select ctx={ctx} id="v-unit" label={bi("Unit of the amount", "واحد مقدار")} options={["IU", "µg", "mg", "g"]} />
        </>
      }
      results={[
        { label: bi("International units", "واحد بین‌المللی"), value: iuOut },
        { label: bi("Micrograms", "میکروگرم"), value: mcg },
        { label: bi("Milligrams", "میلی‌گرم"), value: mgOut },
        { label: bi("Retinol activity equivalents", "معادل فعالیت رتینول"), value: rae, hidden: !isA },
        { label: bi("Factor used", "ضریب استفاده‌شده"), value: factor },
      ]}
      message={msg}
      note={bi(
        "The IU factor depends on the chemical form, so pick the form named on the raw material certificate of analysis. For vitamin A, 1 IU equals 0.3 µg RAE.",
        "ضریب IU به فرم شیمیایی بستگی دارد؛ فرمی را انتخاب کنید که در برگه آنالیز ماده اولیه آمده است. برای ویتامین A، هر IU برابر ⁦0.3 µg RAE⁩ است.",
      )}
    />
  );
}

// ---------- 7b. API potency adjustment ----------

/** MW of the material as weighed and MW of the form the label claim is expressed as. */
const saltForms: Preset[] = [
  { label: bi("Claim on the same form (SF = 1)", "ادعای برچسب بر همان فرم (SF = 1)"), values: ["1", "1"] },
  { label: bi("Amlodipine besylate → amlodipine", "آملودیپین بزیلات ← آملودیپین"), values: ["567.05", "408.88"] },
  { label: bi("Atorvastatin calcium trihydrate → atorvastatin", "آتورواستاتین کلسیم تری‌هیدرات ← آتورواستاتین"), values: ["604.70", "558.64"] },
  { label: bi("Ciprofloxacin HCl monohydrate → ciprofloxacin", "سیپروفلوکساسین HCl مونوهیدرات ← سیپروفلوکساسین"), values: ["385.82", "331.34"] },
  { label: bi("Sertraline HCl → sertraline", "سرترالین HCl ← سرترالین"), values: ["342.69", "306.23"] },
];

const potencyModes = [
  { value: "pct", label: bi("Assay in % (chemical APIs)", "Assay به درصد (مواد مؤثره شیمیایی)") },
  { value: "ugmg", label: bi("Potency in µg of active per mg (antibiotics)", "Potency به میکروگرم ماده فعال در هر میلی‌گرم (آنتی‌بیوتیک‌ها)") },
  { value: "iumg", label: bi("Potency in IU per mg (biologics, some antibiotics)", "Potency به واحد بین‌المللی در هر میلی‌گرم (بیولوژیک‌ها و برخی آنتی‌بیوتیک‌ها)") },
];

const potencyBases = [
  { value: "dried", label: bi("Dried, anhydrous or solvent-free basis", "بر پایه ماده خشک، بدون آب یا بدون حلال") },
  { value: "asis", label: bi("As-is basis (no correction)", "بر پایه as is (بدون اصلاح)") },
];

// ---------- Assay correction factor ----------

function Asy({ ctx }: { ctx: Ctx }) {
  const { v } = ctx;
  const dried = v["a-basis"] === "dried";
  const lc = num(v["a-lc"]), mws = num(v["a-mws"]), mwb = num(v["a-mwb"]), assay = num(v["a-assay"]), lod = num(v["a-lod"]), units = num(v["a-units"]);
  const ok = lc >= 0 && mws > 0 && mwb > 0 && assay > 0 && units >= 0 && (!dried || (lod >= 0 && lod < 100));
  const fSalt = mws / mwb, fAssay = 100 / assay, fLod = dried ? 100 / (100 - lod) : 1;
  const f = fSalt * fAssay * fLod;
  return (
    <Panel
      ctx={ctx}
      title={calculation("asy").title}
      form={
        <>
          <NumberInput ctx={ctx} id="a-lc" label={bi("Label claim per unit (mg, as base / active moiety)", "ادعای برچسب در هر واحد (میلی‌گرم، بر حسب باز یا بخش فعال)")} />
          <PresetSelect ctx={ctx} id="a-salt" label={bi("Salt / hydrate form", "فرم نمکی یا هیدرات")} presets={saltForms} targets={["a-mws", "a-mwb"]} />
          <NumberInput ctx={ctx} id="a-mws" label={bi("MW of the salt weighed (g/mol)", "وزن مولکولی نمک توزین‌شده (g/mol)")} readOnly={isLocked(ctx, "a-salt")} />
          <NumberInput ctx={ctx} id="a-mwb" label={bi("MW of the base in the label claim (g/mol)", "وزن مولکولی باز در ادعای برچسب (g/mol)")} readOnly={isLocked(ctx, "a-salt")} />
          <NumberInput ctx={ctx} id="a-assay" label={bi("Assay on the CoA (%)", "Assay در برگه آنالیز (%)")} />
          <Choice ctx={ctx} id="a-basis" label={bi("Basis of the assay", "مبنای گزارش Assay")} options={potencyBases} />
          {dried && <NumberInput ctx={ctx} id="a-lod" label={bi("LOD or water content (KF) on the CoA (%)", "LOD یا مقدار آب (کارل فیشر) در برگه آنالیز (%)")} />}
          <NumberInput ctx={ctx} id="a-units" label={bi("Batch size (units)", "اندازه بچ (تعداد واحد)")} />
        </>
      }
      results={[
        { label: bi("Salt factor (MW salt ÷ MW base)", "ضریب نمک (وزن مولکولی نمک ÷ باز)"), value: ok ? fixed(fSalt, 4) : DASH },
        { label: bi("Assay factor (100 ÷ assay)", "ضریب Assay \u2066(100 ÷ Assay)\u2069"), value: ok ? fixed(fAssay, 4) : DASH },
        { label: bi("Water/LOD factor [100 ÷ (100 − LOD)]", "ضریب رطوبت \u2066[100 ÷ (100 − LOD)]\u2069"), value: ok ? fixed(fLod, 4) : DASH },
        { label: bi("Total correction factor F", "فاکتور اصلاح کل F"), value: ok ? fixed(f, 4) : DASH },
        { label: bi("Quantity to weigh per unit", "مقدار توزین در هر واحد"), value: ok ? `${fixed(lc * f, 3)} mg` : DASH },
        { label: bi("Quantity per batch", "مقدار در هر بچ"), value: ok ? `${fixed((lc * f * units) / 1e6, 4)} kg` : DASH },
        { label: bi("Reduce the diluent per unit by (vs. the salt at 100%)", "کاهش پرکننده در هر واحد (نسبت به مقدار نمک با خلوص 100%)"), value: ok ? `${fixed(lc * f - lc * fSalt, 3)} mg` : DASH },
      ]}
      message={ok ? "" : bad(ctx)}
      note={bi(
        "Quantity = label claim × (MW salt ÷ MW base) × (100 ÷ assay) × [100 ÷ (100 − LOD)]. Use the water/LOD factor only when the certificate reports the assay on the dried or anhydrous basis; when the assay is “as is” the factor is 1. Take assay and LOD (or KF water) from the certificate of analysis of the lot in use, and lower the q.s. diluent by the excess over the salt quantity at 100% so the unit weight stays constant. Example: amlodipine 10 mg as besilate (567.05 / 408.88), assay 99.5% dried basis, LOD 0.5% → F = 1.4008, 14.008 mg per tablet.",
        "مقدار توزین ⁦= LC × (MW salt ÷ MW base) × (100 ÷ Assay) × [100 ÷ (100 − LOD)]⁩. ضریب رطوبت فقط وقتی به کار می‌رود که Assay در برگه آنالیز بر پایه ماده خشک یا بدون آب گزارش شده باشد؛ اگر Assay بر پایه as is گزارش شده باشد، این ضریب 1 است. Assay و LOD (یا آب کارل فیشر) را از برگه آنالیز همان سری ماده استخراج کنید و مقدار پرکننده q.s. را به اندازه اضافه وزن نسبت به مقدار نمک با خلوص 100% کم کنید تا وزن واحد ثابت بماند. مثال: آملودیپین 10 میلی‌گرم به صورت بزیلات ⁦(567.05 / 408.88)⁩، Assay 99.5% بر پایه خشک، LOD 0.5% ← ⁦F = 1.4008⁩ و 14.008 میلی‌گرم در هر قرص.",
      )}
    />
  );
}

function Pot({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const mode = v["p-mode"], dried = v["p-basis"] === "dried";
  const lc = num(v["p-lc"]), pot = num(v["p-pot"]), w = num(v["p-w"]), rs = num(v["p-rs"]), units = num(v["p-units"]);
  const mws = num(v["p-mws"]), mwb = num(v["p-mwb"]);
  const unit = mode === "pct" ? "%" : mode === "ugmg" ? "µg/mg" : "IU/mg";
  let sf = DASH, asIs = DASH, perUnit = DASH, batch = DASH, comp = DASH, msg = "";
  const ok = lc >= 0 && pot > 0 && units >= 0 && (!dried || (w >= 0 && rs >= 0 && w + rs < 100)) && (mode !== "pct" || (mws > 0 && mwb > 0));
  if (!ok) msg = bad(ctx);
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
      msg = bi("An assay above 102% is unusual; check the certificate of analysis.", "Assay بالاتر از 102% غیرمعمول است؛ برگه آنالیز را بررسی کنید.")[locale];
  }
  const lcLabel =
    mode === "iumg"
      ? bi("Label claim per unit (IU)", "ادعای برچسب در هر واحد (IU)")
      : mode === "ugmg"
        ? bi("Label claim per unit (mg of active moiety)", "ادعای برچسب در هر واحد (میلی‌گرم ماده فعال)")
        : bi("Label claim per unit (mg, as the declared form)", "ادعای برچسب در هر واحد (میلی‌گرم، بر حسب فرم اعلام‌شده)");
  return (
    <Panel
      ctx={ctx}
      title={calculation("pot").title}
      form={
        <>
          <Choice ctx={ctx} id="p-mode" label={bi("How potency is reported", "نحوه گزارش Potency")} options={potencyModes} />
          <NumberInput ctx={ctx} id="p-lc" label={lcLabel} />
          <NumberInput ctx={ctx} id="p-pot" label={bi(`Assay / potency on the CoA (${unit})`, `Assay یا Potency در برگه آنالیز (${unit})`)} />
          <Choice ctx={ctx} id="p-basis" label={bi("Basis of the assay", "مبنای گزارش Assay")} options={potencyBases} />
          {dried && (
            <>
              <NumberInput ctx={ctx} id="p-w" label={bi("Water content (KF) or loss on drying (%)", "مقدار آب (کارل فیشر) یا افت وزن در خشک کردن (%)")} />
              <NumberInput ctx={ctx} id="p-rs" label={bi("Residual solvents (%), if the assay is on the solvent-free basis", "حلال باقیمانده (%)، اگر Assay بر پایه بدون حلال گزارش شده باشد")} />
            </>
          )}
          {mode === "pct" && (
            <>
              <PresetSelect ctx={ctx} id="p-salt" label={bi("Salt / hydrate form", "فرم نمکی یا هیدرات")} presets={saltForms} targets={["p-mws", "p-mwb"]} />
              <NumberInput ctx={ctx} id="p-mws" label={bi("MW of the material weighed (g/mol)", "وزن مولکولی ماده توزین‌شده (g/mol)")} readOnly={isLocked(ctx, "p-salt")} />
              <NumberInput ctx={ctx} id="p-mwb" label={bi("MW of the form in the label claim (g/mol)", "وزن مولکولی فرم ادعای برچسب (g/mol)")} readOnly={isLocked(ctx, "p-salt")} />
            </>
          )}
          <NumberInput ctx={ctx} id="p-units" label={bi("Batch size (units)", "اندازه بچ (تعداد واحد)")} />
        </>
      }
      results={[
        { label: bi("Salt factor (SF)", "ضریب نمک (SF)"), value: sf, hidden: mode !== "pct" },
        { label: bi("As-is potency", "Potency بر پایه as is"), value: asIs },
        { label: bi("Quantity to dispense per unit", "مقدار توزین در هر واحد"), value: perUnit },
        { label: bi("Quantity per batch", "مقدار در هر بچ"), value: batch },
        { label: bi("Reduce the diluent per unit by (vs. the claimed form at 100%)", "کاهش پرکننده در هر واحد (نسبت به فرم ادعای برچسب با خلوص 100%)"), value: comp, hidden: mode === "iumg" },
      ]}
      message={msg}
      note={bi(
        "% assay: m = LC × SF × 100 ÷ P; µg/mg: m = LC × 1000 ÷ P; IU/mg: m = LC ÷ P, where P is the as-is potency. On a dried, anhydrous or solvent-free basis, P = assay × (100 − W − RS) ÷ 100, with W the water content or LOD and RS the residual solvents (%); leave RS at 0 when LOD is used, since LOD already includes volatile solvents. Take assay and water from the certificate of analysis of the lot in use, and lower the q.s. diluent by the compensation amount so the unit weight stays constant. Example: amoxicillin trihydrate is specified as 900–1050 µg of amoxicillin per mg on the anhydrous basis.",
        "Assay درصدی: \u2066m = LC × SF × 100 ÷ P\u2069؛ میکروگرم بر میلی‌گرم: \u2066m = LC × 1000 ÷ P\u2069؛ واحد بر میلی‌گرم: \u2066m = LC ÷ P\u2069؛ که P مقدار Potency نمونه بر پایه as is است. اگر Assay بر پایه ماده خشک، بدون آب یا بدون حلال گزارش شده باشد: \u2066P = Assay × (100 − W − RS) ÷ 100\u2069 که W درصد آب یا LOD و RS درصد حلال باقیمانده است؛ اگر از LOD استفاده می‌کنید RS را صفر بگذارید، چون LOD حلال‌های فرار را هم در بر دارد. Assay و رطوبت را از برگه آنالیز همان سری ماده استخراج کنید و مقدار پرکننده q.s. را به اندازه جبران کاهش دهید تا وزن واحد ثابت بماند. مثال: آموکسی‌سیلین تری‌هیدرات با Potency 900 تا 1050 میکروگرم آموکسی‌سیلین در هر میلی‌گرم بر پایه بدون آب مشخص می‌شود.",
      )}
    />
  );
}

// ---------- 8. Batch scale-up ----------

type BatchRow = { id: number; name: string; mg: string };

const exampleFormula: BatchRow[] = [
  ["Paracetamol", "500"],
  ["Microcrystalline cellulose", "80"],
  ["Povidone K30", "20"],
  ["Croscarmellose sodium", "15"],
  ["Magnesium stearate", "5"],
].map(([name, mg], id) => ({ id, name, mg }));

function Batch({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const [rows, setRows] = useState(exampleFormula);
  const units = num(v["x-units"]), ov = num(v["x-ov"]);
  const parsed = rows.map((r) => parseFloat(r.mg));
  const ok = units > 0 && ov >= 0 && parsed.every((x) => x >= 0);
  const mgs = parsed.map((x) => (x >= 0 ? x : 0));
  const sum = mgs.reduce((s, x) => s + x, 0);
  const scale = units * (1 + ov / 100);
  const update = (id: number, patch: Partial<BatchRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <Panel
      ctx={ctx}
      title={calculation("bat").title}
      form={
        <>
          <NumberInput ctx={ctx} id="x-units" label={bi("Batch size (units)", "اندازه بچ (تعداد واحد)")} />
          <NumberInput ctx={ctx} id="x-ov" label={bi("Manufacturing excess for process losses (%)", "اضافه ساخت برای جبران اتلاف فرایند (%)")} />
        </>
      }
      results={[
        { label: bi("Unit weight", "وزن هر واحد"), value: ok ? `${fixed(sum, 1)} mg` : DASH },
        { label: bi("Batch weight", "وزن بچ"), value: ok ? `${fixed((sum * scale) / 1e6, 3)} kg` : DASH },
      ]}
      message={ok ? "" : bad(ctx)}
      note={bi("The formula below is an example; replace the rows with your own. The manufacturing excess scales every ingredient to cover process losses; an API overage belongs in the API row (mg per unit).", "این فرمول صرفاً نمونه است؛ ردیف‌ها را با فرمول خود جایگزین کنید. اضافه ساخت همه اجزا را برای جبران اتلاف فرایند افزایش می‌دهد؛ Overage ماده مؤثره را در ردیف خود آن (mg در هر واحد) وارد کنید.")}
    >
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="db min-w-[520px]">
          <thead>
            <tr>
              <th>{bi("Ingredient", "ماده")[locale]}</th>
              <th>{bi("mg per unit", "mg در هر واحد")[locale]}</th>
              <th>% w/w</th>
              <th>{bi("kg per batch", "kg در بچ")[locale]}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td>
                  <input
                    type="text"
                    aria-label="Ingredient"
                    className="field-input min-w-32"
                    value={r.name}
                    onChange={(e) => update(r.id, { name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    aria-label="mg per unit"
                    className="field-input min-w-24"
                    value={r.mg}
                    onChange={(e) => update(r.id, { mg: e.target.value })}
                  />
                </td>
                <td className="num">{ok && sum > 0 ? `${fixed((mgs[i] / sum) * 100)}%` : DASH}</td>
                <td className="num">{ok ? fixed((mgs[i] * scale) / 1e6, 3) : DASH}</td>
                <td>
                  <button
                    type="button"
                    aria-label="Remove row"
                    onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                    className="rounded-md border border-line p-1.5 text-muted hover:border-warn hover:text-warn"
                  >
                    <X className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, { id: Math.max(-1, ...prev.map((r) => r.id)) + 1, name: "", mg: "0" }])}
          className="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-vault-900 hover:border-molecule-500 hover:text-molecule-700"
        >
          {bi("Add row", "افزودن ردیف")[locale]}
        </button>
      </div>
    </Panel>
  );
}

// ---------- bench ----------

export const calcComponents: Record<CalculationKey, (props: { ctx: Ctx }) => React.JSX.Element> = {
  pot: Pot, asy: Asy, salt: Salt, bat: Batch, hlb: Hlb, flow: Flow, caps: Caps, tab: Tab, coat: Coat, sup: Sup,
  iso: Iso, fpd: Fpd, osm: Osm, buf: Buf, bcap: BufCap, dil: Dil, conc: Conc, meq: Meq, vit: Vit, kin: Kin,
  hplc: Hplc, imp: Imp, uv: Uv, tit: Tit, kf: Kf, sst: Sst, lin: Lin, diss: Diss, f2: F2, udu: Udu,
  wv: Wv, fri: Fri, moist: Moist, maco: Maco, mkt: Mkt, q1e: Q1e,
  std: Std, rot: Rot, q3c: Q3c, q3d: Q3d, nitro: Nitro,
  eli: Eli, lal: Lal, gel: Gel, f0: F0, sal: Sal, cfu: Cfu,
  bsa: Bsa, crcl: Crcl, inf: Inf, pk: Pk, hed: Hed,
  yld: Yld, samp: Samp, lodq: Lodq, cpk: Cpk, ach: Ach,
};

export const calcDefaults: Values = {
  "h-pair": "0", "h-lo": "4.3", "h-hi": "15.0", "h-req": "10.5", "h-mass": "5",
  "i-c": "1", "i-e": "0.23", "i-v": "30", "i-agent": "0", "i-ea": "1",
  "d-hi": "70", "d-lo": "0", "d-t": "10", "d-q": "500",
  "b-sys": "0", "b-pka": "4.76", "b-za": "0", "b-mwa": "60.05", "b-mwb": "136.08", "b-ph": "5.0", "b-c": "50", "b-v": "1000",
  "c-sys": "1", "c-pka": "7.21", "c-ph": "7.4", "c-c": "50", "c-v": "100", "c-base": "0", "c-acid": "1",
  "s-cap": "2", "s-dose": "200", "s-dv": "1.5", "s-n": "12", "s-ov": "10",
  "m-salt": "0", "m-mw": "58.44", "m-val": "1", "m-amt": "900", "m-unit": "mg",
  "v-form": String(flatForms.findIndex((f) => f.name === "Cholecalciferol (D3)")), "v-amt": "1000", "v-unit": "IU",
  "x-units": "100000", "x-ov": "0",
  "a-lc": "10", "a-salt": "1", "a-mws": "567.05", "a-mwb": "408.88", "a-assay": "99.5", "a-basis": "dried", "a-lod": "0.5", "a-units": "100000",
  "p-mode": "pct", "p-lc": "10", "p-pot": "99.5", "p-basis": "dried", "p-w": "0.5", "p-rs": "0", "p-salt": "1", "p-mws": "567.05", "p-mwb": "408.88", "p-units": "100000",
  // formulation
  "fl-m": "50", "fl-v0": "100", "fl-vf": "80", "fl-h": "2.5", "fl-r": "4.0",
  "cp-fill": "400", "cp-rho": "0.65",
  "tb-f": "100", "tb-d": "10", "tb-t": "4", "tb-w": "350", "tb-rho": "1.5",
  "co-b": "100", "co-wg": "3", "co-sol": "15", "co-eff": "90", "co-rate": "300",
  // solutions and stability
  "fp-c": "1", "fp-d1": "0.13", "fp-v": "30", "fp-agent": "0", "fp-b": "0.576",
  "os-s1": "1", "os-c1": "8.6", "os-s2": "2", "os-c2": "0.3", "os-s3": "3", "os-c3": "0.33", "os-s4": "0", "os-c4": "0",
  "cn-x": "0.1", "cn-unit": "pct", "cn-mw": "183.20",
  "kn-ord": "1", "kn-k": "0.005", "kn-t1": "40", "kn-ea": "83", "kn-t2": "25", "kn-c0": "100", "kn-lim": "90",
  // analysis
  "hp-au": "1520000", "hp-as": "1500000", "hp-ws": "25", "hp-vs": "50", "hp-p": "99.8", "hp-wu": "650", "hp-vu": "1000", "hp-avg": "650", "hp-lc": "500",
  "im-ai": "2500", "im-as": "12000", "im-cs": "0.001", "im-cu": "0.5", "im-rrf": "1.0", "im-lim": "0.2",
  "uv-a": "0.548", "uv-a1": "715", "uv-b": "1", "uv-v": "20000", "uv-exp": "150", "uv-mw": "151.16",
  "ti-mode": "direct", "ti-w": "200", "ti-v": "22.6", "ti-vb": "0.05", "ti-m": "0.0502", "ti-mn": "0.05", "ti-e": "8.806", "ti-lod": "0",
  "kf-sw": "50", "kf-sv": "10", "kf-w": "500", "kf-v": "0.6", "kf-w1": "2.000", "kf-w2": "1.988",
  "ss-t1": "5.2", "ss-t2": "6.1", "ss-w1": "0.12", "ss-w2": "0.14", "ss-w05": "0.30", "ss-f": "0.13",
  "ss-areas": "1502310 1498760 1505120 1499870 1501450 1503020",
  "ln-x": "50 75 100 125 150", "ln-y": "250300 378100 501200 629900 752400",
  "ds-lc": "500", "ds-v": "900", "ds-s": "10", "ds-rep": "yes", "ds-t": "10 15 20 30 45", "ds-c": "0.2510 0.3920 0.4810 0.5320 0.5480",
  "f2-r": "35 58 79 90", "f2-t": "32 55 77 89",
  "ud-x": "99.2 101.5 98.7 100.3 97.9 102.1 99.8 100.6 98.4 101.0",
  ...manufacturingDefaults,
  ...stabilityDefaults,
  ...qualityDefaults,
  ...microDefaults,
  ...clinicalDefaults,
  ...gmpDefaults,
  ...saltDefaults,
};

/** With `demo`, every calculator shows its worked example and nothing can be changed. */
export function Calculators({
  locale,
  demo = false,
  guestLeft = 0,
  initial,
}: {
  locale: Locale;
  demo?: boolean;
  guestLeft?: number;
  /** Calculator opened by a `/tools/<slug>` deep link. */
  initial?: CalculationKey;
}) {
  const router = useRouter();
  // ?calc= (from the site search) opens that calculator.
  const urlCalc = useUrlParam("calc");
  const [picked, setActive] = useState<string | null>(null);
  const active = picked ?? initial ?? (calculations.some((c) => c.key === urlCalc) ? urlCalc : "pot");
  const choose = (key: string) => {
    setActive(key);
    if (calculations.some((c) => c.key === key)) router.push(`/${locale}/${calculationPath(key as CalculationKey)}`);
  };
  const [values, setValues] = useState(calcDefaults);
  // Guests may unlock a few calculators (one free use each) out of the worked-example mode.
  const [unlocked, setUnlocked] = useState<Set<string>>(() => new Set());
  const [left, setLeft] = useState(guestLeft);
  const [limitHit, setLimitHit] = useState(false);
  const claim = useGuestUse("tools");
  const unlock = async (key: string) => {
    const r = await claim(`calc:${key}`);
    if (r.ok) {
      setUnlocked((prev) => new Set(prev).add(key));
      if (typeof r.left === "number") setLeft(r.left);
    } else {
      setLeft(0);
      setLimitHit(true);
    }
  };
  const update = (k: string, val: string) => setValues((prev) => ({ ...prev, [k]: val }));
  const ctxFor = (key: string): Ctx => {
    const locked = demo && !unlocked.has(key);
    return { locale, v: values, demo: locked, set: locked ? () => {} : update };
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Phones and tablets: one grouped drop-down */}
      <div className="flex flex-col gap-1.5 lg:hidden">
        <label htmlFor="calc-picker" className="text-sm font-bold text-vault-900">
          {bi("Choose a calculation", "انتخاب محاسبه")[locale]}
        </label>
        <select id="calc-picker" className="field-input text-base" value={active ?? "pot"} onChange={(e) => choose(e.target.value)}>
          {calculationGroups.map((g) => (
            <optgroup key={g.key} label={g.title[locale]}>
              {calculations
                .filter((c) => c.group === g.key)
                .map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label[locale]}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Desktop: grouped vertical tabs. First column sits on the right in Persian and on the left in English. */}
      <div role="tablist" aria-orientation="vertical" className="hidden flex-col gap-1.5 lg:flex">
        {calculationGroups.map((g) => (
          <div key={g.key} className="mb-3 flex flex-col gap-1.5">
            <p className="px-1 pb-1 text-xs font-bold tracking-wide text-molecule-700">{g.title[locale]}</p>
            {calculations
              .filter((c) => c.group === g.key)
              .map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="tab"
                  id={`tab-${c.key}`}
                  aria-selected={active === c.key}
                  aria-controls={`panel-${c.key}`}
                  onClick={() => choose(c.key)}
                  className="rounded-xl border border-line bg-white px-4 py-2 text-start text-sm font-medium text-ink transition hover:border-molecule-500 aria-selected:border-molecule-600 aria-selected:bg-molecule-600 aria-selected:text-white"
                >
                  {c.label[locale]}
                </button>
              ))}
          </div>
        ))}
      </div>

      <div className="min-w-0">
        {calculations.map(({ key }) => {
          const Calc = calcComponents[key];
          const locked = demo && !unlocked.has(key);
          return (
            // Panels stay mounted so each keeps its inputs when switching calculations.
            <div key={key} role="tabpanel" id={`panel-${key}`} aria-labelledby={`tab-${key}`} hidden={active !== key}>
              {locked && guestLeft > 0 && (left > 0 ? (
                <button
                  type="button"
                  onClick={() => unlock(key)}
                  className="mb-4 w-full rounded-card border border-molecule-400/60 bg-molecule-50 px-4 py-3 text-sm font-bold text-molecule-700 transition hover:bg-molecule-100"
                >
                  {account.gate.guestUnlock[locale].replace("{n}", String(left)).replace("{total}", "3")}
                </button>
              ) : (
                limitHit && <div className="mb-4"><GuestLimit locale={locale} /></div>
              ))}
              <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
                <Calc ctx={ctxFor(key)} />
              </fieldset>
              {/* Print stays available in worked-example mode; the fieldset would otherwise disable the button. */}
              <div className="mt-3 flex justify-end">
                <CalcPrintButton locale={locale} panelId={`calc-panel-${key}`} />
              </div>
              <CalculatorNotes locale={locale} calcKey={key} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CalculatorNotes({ locale, calcKey }: { locale: Locale; calcKey: CalculationKey }) {
  const calc = calculation(calcKey);
  return (
    <section className="mt-6 rounded-card border border-line bg-white p-5">
      <h2 className="text-sm font-bold text-vault-900">{locale === "fa" ? "معادله و مرجع" : "Equation and references"}</h2>
      <p className="mt-2 font-mono text-xs text-molecule-700" dir="ltr">
        {calc.equation}
      </p>
      <p className="mt-3 text-sm text-muted">{referencesAccess[locale]}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {calculationRefs[calcKey].map((ref) => {
          const url = refUrl(ref);
          return (
            <li key={ref}>
              {url ? (
                <a href={url} className="inline-flex rounded-lg border border-line bg-vault-50 px-2 py-0.5 text-xs hover:border-molecule-500" dir="ltr" rel="noreferrer" target="_blank">
                  {ref}
                </a>
              ) : (
                <span className="inline-flex rounded-lg border border-line bg-vault-50 px-2 py-0.5 text-xs" dir="ltr">
                  {ref}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
