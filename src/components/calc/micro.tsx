"use client";

import { bi } from "@/i18n/bi";
import { calculation } from "@/content/calculations";
import { evaluateKineticLal } from "@/lib/lal-scientific";
import { parseMeasurementList } from "@/lib/measurement-list";
import { fixed, sig } from "../calc-format";
import { Choice, DASH, ListInput, NumberInput, Panel, bad, listNote, ltr, mean, num, parseList, type Ctx, type Values } from "./ui";

/* Microbiology, sterility and bacterial-endotoxin calculators. */

const valid = (xs: number[]) => xs.length > 0 && xs.every(Number.isFinite);

/** 1.2 × 10⁻⁶ style, for very small or large numbers. */
function sci(x: number) {
  if (!Number.isFinite(x)) return DASH;
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 4) return sig(x);
  const m = x / 10 ** e;
  const sup = String(e).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
  return `${fixed(m, 2)} × 10${sup}`;
}

export const microDefaults: Values = {
  "el-route": "par", "el-k": "5", "el-unit": "mg", "el-dose": "700", "el-mass": "70", "el-v": "10", "el-c": "50", "el-lam": "0.125",
  "la-c": "", "la-t": "", "la-ts": "", "la-tp": "", "la-sp": "", "la-d": "", "la-lim": "", "la-control": "unknown",
  "ge-lam": "0.125", "ge-w": "0.125 0.25 0.125 0.125", "ge-p": "0.125 0.06 0.125 0.125", "ge-d": "40",
  "f0-t": "100 110 115 118 120 121 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 121.5 115 105 95",
  "f0-dt": "1", "f0-z": "10", "f0-ref": "121.1",
  "sa-n0": "1000000", "sa-n": "100", "sa-t": "8", "sa-d": "2", "sa-f": "20", "sa-b": "100",
  "cf-type": "tamc", "cf-counts": "23 27", "cf-dil": "10", "cf-vol": "1", "cf-lim": "3", "cf-unit": "g",
};

// ---------- Endotoxin limit and MVD ----------

const routes = [
  { value: "par", label: bi("Parenteral, any route except intrathecal (K = 5.0 EU/kg)", "تزریقی، همه راه‌ها به‌جز اینتراتکال (K = 5.0 EU/kg)") },
  { value: "it", label: bi("Intrathecal (K = 0.2 EU/kg)", "اینتراتکال (K = 0.2 EU/kg)") },
  { value: "rad", label: bi("Radiopharmaceutical, parenteral (175/V EU/mL)", "رادیوداروی تزریقی (175/V EU/mL)") },
  { value: "radit", label: bi("Radiopharmaceutical, intrathecal (14/V EU/mL)", "رادیوداروی اینتراتکال (14/V EU/mL)") },
  { value: "custom", label: bi("Other K (EU/kg)", "K دیگر (EU/kg)") },
];

const doseUnits = [
  { value: "mg", label: bi("mg", "میلی‌گرم (mg)") },
  { value: "mL", label: bi("mL", "میلی‌لیتر (mL)") },
  { value: "U", label: bi("Units (U or IU)", "واحد (U یا IU)") },
];

export function Eli({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const route = v["el-route"], unit = v["el-unit"];
  const radio = route === "rad" || route === "radit";
  const K = route === "par" ? 5 : route === "it" ? 0.2 : num(v["el-k"]);
  const dose = num(v["el-dose"]), mass = num(v["el-mass"]), V = num(v["el-v"]), lam = num(v["el-lam"]);
  // A liquid tested as it is has 1 mL per mL.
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

  return (
    <Panel
      ctx={ctx}
      title={calculation("eli").title}
      form={
        <>
          <Choice ctx={ctx} id="el-route" label={bi("Route of administration", "راه تجویز")} options={routes} />
          {route === "custom" && <NumberInput ctx={ctx} id="el-k" label={bi("Threshold pyrogenic dose K (EU/kg)", "دوز آستانه تب‌زایی K (EU/kg)")} />}
          {radio ? (
            <NumberInput ctx={ctx} id="el-v" label={bi("Maximum recommended dose V (mL)", "حداکثر دوز توصیه‌شده V (میلی‌لیتر)")} />
          ) : (
            <>
              <Choice ctx={ctx} id="el-unit" label={bi("Dose expressed in", "واحد بیان دوز")} options={doseUnits} />
              <NumberInput ctx={ctx} id="el-dose" label={bi("Maximum dose given to one patient within one hour", "حداکثر دوزی که در یک ساعت به یک بیمار داده می‌شود")} />
              <NumberInput ctx={ctx} id="el-mass" label={bi("Body mass (kg)", "وزن بدن (کیلوگرم)")} />
              {unit !== "mL" && (
                <NumberInput ctx={ctx} id="el-c" label={bi("Concentration of the test solution (per mL)", "غلظت محلول آزمون (در هر میلی‌لیتر)")} />
              )}
            </>
          )}
          <NumberInput ctx={ctx} id="el-lam" label={bi("Lysate sensitivity λ (EU/mL)", "حساسیت لیزات λ (EU/mL)")} />
        </>
      }
      results={[
        { label: bi("K", "K"), value: radio ? DASH : K > 0 ? `${sig(K)} EU/kg` : DASH, hidden: radio },
        { label: bi("Maximum dose per kg per hour M", "حداکثر دوز به ازای هر کیلوگرم در ساعت M"), value: Number.isFinite(M) ? `${sig(M)} ${u}/kg/h` : DASH, hidden: radio },
        { label: bi("Endotoxin limit", "حد اندوتوکسین"), value: Number.isFinite(el) ? `${sig(el)} EU/${u}` : DASH },
        { label: bi("Maximum valid dilution (MVD)", "حداکثر رقت معتبر (MVD)"), value: ok ? `1 : ${Math.floor(mvd)}` : DASH },
        { label: bi("Largest two-fold dilution within the MVD", "بزرگ‌ترین رقت دوبرابری در محدوده MVD"), value: Number.isFinite(twoFold) ? `1 : ${twoFold}` : DASH },
        { label: bi("Minimum valid concentration (MVC)", "حداقل غلظت معتبر (MVC)"), value: Number.isFinite(mvc) ? `${sig(mvc)} ${u}/mL` : DASH },
      ]}
      message={
        Number.isFinite(el) && lam > 0 && C > 0
          ? mvd < 1
            ? bi("MVD below 1: the method is not sensitive enough; use a more sensitive lysate.", "MVD کمتر از 1 است: روش به اندازه کافی حساس نیست؛ از لیزات حساس‌تر استفاده کنید.")[locale]
            : ""
          : bad(ctx)
      }
      note={bi(
        "USP <85> and Ph. Eur. 2.6.14 / 5.1.10: endotoxin limit = K/M, with K = 5.0 EU/kg (0.2 EU/kg intrathecal) and M the maximum dose per kg of body mass given within one hour (USP takes 70 kg for an average adult). Radiopharmaceuticals: 175/V EU/mL (14/V intrathecal). MVD = endotoxin limit × concentration of the test solution ÷ λ (concentration = 1 when the limit is per mL); MVC = λ × M ÷ K. The test may be run at any dilution up to the MVD; λ is the labelled gel-clot sensitivity or the lowest concentration of the photometric standard curve.",
        `${ltr("USP <85>")} و ${ltr("Ph. Eur. 2.6.14 / 5.1.10")}: حد اندوتوکسین ${ltr("= K/M")}؛ K برابر ${ltr("5.0 EU/kg")} (اینتراتکال ${ltr("0.2 EU/kg")}) و M حداکثر دوز به ازای هر کیلوگرم وزن بدن که در یک ساعت تجویز می‌شود (USP وزن متوسط بزرگسال را 70 کیلوگرم در نظر می‌گیرد). رادیوداروها: ${ltr("175/V EU/mL")} (اینتراتکال ${ltr("14/V")}). ${ltr("MVD = EL × C ÷ λ")} (وقتی حد بر حسب میلی‌لیتر است ${ltr("C = 1")})؛ ${ltr("MVC = λ × M ÷ K")}. آزمون را می‌توان در هر رقتی تا MVD انجام داد؛ λ حساسیت برچسب لیزات در روش ژل‌کلات یا کمترین غلظت منحنی استاندارد در روش فوتومتریک است.`,
      )}
    />
  );
}

// ---------- Kinetic (photometric) LAL ----------

const lalExample: Values = {
  "la-c": "5 0.5 0.05 0.005", "la-t": "671 1185 2120 3755", "la-ts": "2480",
  "la-tp": "1220", "la-sp": "0.5", "la-d": "20", "la-lim": "0", "la-control": "pass",
};
const negativeControls = [
  { value: "unknown", label: bi("Not entered / not established", "وارد نشده / تأیید نشده") },
  { value: "pass", label: bi("Documented; meets applicable blank / detection criterion", "مستند؛ منطبق با معیار بلانک / حد تشخیص") },
  { value: "fail", label: bi("Does not meet the criterion", "نامنطبق با معیار") },
];

export function Lal({ ctx }: { ctx: Ctx }) {
  // A locked worked example is distinct from real inputs, including after guest unlock.
  const actual = ctx.demo ? { ...ctx, v: { ...ctx.v, ...lalExample } } : ctx;
  const { v, locale } = actual;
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

  return (
    <Panel
      ctx={actual}
      title={calculation("lal").title}
      form={
        <>
          <ListInput ctx={actual} id="la-c" label={bi("Standard concentrations (EU/mL)", "غلظت‌های استاندارد (EU/mL)")} />
          <ListInput ctx={actual} id="la-t" label={bi("Mean reaction (onset) times of the standards (s)", "میانگین زمان واکنش (شروع) استانداردها (ثانیه)")} />
          <NumberInput ctx={actual} id="la-ts" label={bi("Sample: mean reaction time (s)", "نمونه: میانگین زمان واکنش (ثانیه)")} />
          <NumberInput ctx={actual} id="la-tp" label={bi("Spiked sample (PPC): mean reaction time (s)", "نمونه اسپایک‌شده (PPC): میانگین زمان واکنش (ثانیه)")} />
          <NumberInput ctx={actual} id="la-sp" label={bi("Endotoxin spike added (EU/mL)", "اندوتوکسین اسپایک‌شده (EU/mL)")} />
          <NumberInput ctx={actual} id="la-d" label={bi("Dilution factor of the sample (at least 1)", "ضریب رقت نمونه (حداقل 1)")} />
          <NumberInput ctx={actual} id="la-lim" label={bi("Endotoxin limit (EU/mL; 0 = not checked)", "حد اندوتوکسین (EU/mL؛ صفر = بدون مقایسه)")} />
          <Choice ctx={actual} id="la-control" label={bi("Negative control (water BET, documented outcome)", "کنترل منفی (آب BET، نتیجه مستند)")} options={negativeControls} />
        </>
      }
      results={[
        { label: bi("Slope b (log T vs log C)", "شیب b (log T در برابر log C)"), value: slope !== undefined && intercept !== undefined ? `${fixed(slope, 4)}  ·  a = ${fixed(intercept, 4)}` : DASH },
        { label: bi("|r| (≥ 0.980)", "ضریب همبستگی ⁦|r| ≥ 0.980⁩"), value: correlation !== undefined ? `${fixed(Math.abs(correlation), 4)}  ${Math.abs(correlation) >= 0.98 ? "✓" : "✗"}` : DASH },
        { label: bi("Maximum valid dilution (MVD)", "حداکثر رقت معتبر (MVD)"), value: mvd !== undefined ? `1 : ${sig(mvd)}` : DASH },
        { label: bi("Endotoxin in the diluted sample", "اندوتوکسین در نمونه رقیق‌شده"), value: showConcentration(sample) },
        { label: bi("Endotoxin in the product", "اندوتوکسین در فرآورده"), value: showConcentration(product) },
        { label: bi("Spike recovery (50–200%)", "بازیافت اسپایک (50 تا 200%)"), value: recovery === undefined ? DASH :
          recoveryLowerBound === undefined ? `${sig(recovery)}%` : `${sig(recoveryLowerBound)}–${sig(recovery)}%` },
        { label: bi("Conclusion", "نتیجه"), value: conclusions[status][locale] },
      ]}
      note={bi(
        "USP <85> / Ph. Eur. 2.6.14 / International Pharmacopoeia 3.4: kinetic time–concentration regression must have a negative slope, |r| ≥ 0.980, and at least three distinct standards. The same-dilution PPC must recover 50–200% of the spike and the documented negative control must meet the lysate's blank or detection criterion. A below-range sample is reported as a bound, not zero; recovery is shown as a conservative range when its background is not quantifiable. Do not extrapolate outside the standard range. For a limit in EU/mL, MVD = limit ÷ lowest standard; report a below-limit result only at a dilution within MVD. Enter real documented test values, including replicate results reviewed under the approved laboratory method. Displayed figures are rounded; decisions use unrounded data. This tool uses summary data and is not method validation or a release decision. " + listNote.en,
        `${ltr("USP <85>")} / ${ltr("Ph. Eur. 2.6.14")} / فارماکوپه بین‌المللی 3.4: رگرسیون کینتیک زمان-غلظت باید شیب منفی، ${ltr("|r| ≥ 0.980")} و حداقل سه استاندارد متمایز داشته باشد. بازیافت PPC در همان رقت باید 50 تا 200% اسپایک باشد و کنترل منفی مستند باید معیار بلانک یا حد تشخیص لیزات را برآورده کند. نمونه پایین‌تر از دامنه به شکل یک کران گزارش می‌شود، نه صفر؛ برای زمینه غیرقابل اندازه‌گیری، بازیافت به شکل دامنه محافظه‌کارانه نمایش داده می‌شود. خارج از دامنه استاندارد برون‌یابی نکنید. برای حد بر حسب EU/mL، MVD برابر حد تقسیم بر کمترین استاندارد است؛ فقط در رقت معتبر نتیجه کمتر از حد اعلام می‌شود. مقادیر واقعی و مستند آزمون را وارد کنید و نتایج تکرارها را طبق روش مصوب بررسی کنید. اعداد نمایشی گرد شده‌اند؛ نتیجه بر اساس داده گردنشده است. این ابزار بر مبنای داده خلاصه است و جایگزین اعتبارسنجی روش یا تصمیم آزادسازی بچ نیست. ${listNote.fa}`,
      )}
    >
      <p className="flex flex-wrap gap-3 text-sm text-molecule-700">
        <a href="https://digicollections.net/phint/en/d/Jb/7.3.4.html" target="_blank" rel="noopener noreferrer" className="underline">International Pharmacopoeia 3.4 ↗</a>
        <a href="https://www.fda.gov/media/83477/download" target="_blank" rel="noopener noreferrer" className="underline">FDA BET Q&amp;A (2026) ↗</a>
      </p>
    </Panel>
  );
}

// ---------- Gel-clot ----------

const geoMean = (xs: number[]) => 10 ** mean(xs.map(Math.log10));

export function Gel({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const lam = num(v["ge-lam"]), d = num(v["ge-d"]);
  const w = parseList(v["ge-w"]), p = parseList(v["ge-p"]);
  const okW = lam > 0 && valid(w) && w.every((x) => x > 0);
  const okP = lam > 0 && valid(p) && p.every((x) => x > 0);
  const within = (g: number) => g >= 0.5 * lam && g <= 2 * lam;
  const gw = okW ? geoMean(w) : NaN, gp = okP ? geoMean(p) : NaN;
  return (
    <Panel
      ctx={ctx}
      title={calculation("gel").title}
      form={
        <>
          <NumberInput ctx={ctx} id="ge-lam" label={bi("Labelled lysate sensitivity λ (EU/mL)", "حساسیت برچسب لیزات λ (EU/mL)")} />
          <ListInput ctx={ctx} id="ge-w" label={bi("End-points of the series in water (EU/mL)", "نقطه‌های پایانی سری در آب (EU/mL)")} />
          <ListInput ctx={ctx} id="ge-p" label={bi("End-points of the series in the product, solution B (EU/mL; optional)", "نقطه‌های پایانی سری در فرآورده، محلول B (EU/mL؛ اختیاری)")} />
          <NumberInput ctx={ctx} id="ge-d" label={bi("Limit test: dilution of the sample tested", "آزمون حدی: رقت نمونه آزمون‌شده")} />
        </>
      }
      results={[
        { label: bi("Acceptable range (0.5λ–2λ)", "محدوده قابل قبول (0.5λ تا 2λ)"), value: lam > 0 ? `${sig(0.5 * lam)} – ${sig(2 * lam)} EU/mL` : DASH },
        { label: bi("Geometric mean end-point, water", "میانگین هندسی نقطه پایانی، آب"), value: okW ? `${sig(gw)} EU/mL` : DASH },
        {
          label: bi("Labelled sensitivity", "حساسیت برچسب"),
          value: okW ? (within(gw) ? bi("Confirmed", "تأیید شد") : bi("Not confirmed", "تأیید نشد"))[locale] : DASH,
        },
        { label: bi("Geometric mean end-point, product", "میانگین هندسی نقطه پایانی، فرآورده"), value: okP ? `${sig(gp)} EU/mL` : DASH, hidden: !okP },
        {
          label: bi("Interfering factors", "عوامل تداخل‌کننده"),
          value: okP ? (within(gp) ? bi("No interference at this dilution", "در این رقت تداخلی ندارد") : bi("Interferes: dilute further or treat", "تداخل دارد: بیشتر رقیق یا عمل‌آوری کنید"))[locale] : DASH,
          hidden: !okP,
        },
        { label: bi("Negative limit test means endotoxin below", "منفی بودن آزمون حدی یعنی اندوتوکسین کمتر از"), value: lam > 0 && d >= 1 ? `${sig(lam * d)} EU/mL` : DASH },
      ]}
      message={okW ? "" : bad(ctx)}
      note={bi(
        "USP <85> / Ph. Eur. 2.6.14, gel-clot method: the end-point is the lowest concentration in a series of decreasing endotoxin concentrations that gives a firm clot. Geometric mean end-point = antilog(Σ log eᵢ ÷ f) for f replicate series (four in the confirmation of λ). The labelled sensitivity is confirmed, and the product shows no interference, when the geometric mean lies between 0.5λ and 2λ. A negative limit test at dilution d shows less than d × λ EU/mL in the undiluted sample. " +
          listNote.en,
        `${ltr("USP <85>")} و ${ltr("Ph. Eur. 2.6.14")}، روش ژل‌کلات: نقطه پایانی کمترین غلظت در سری غلظت‌های نزولی اندوتوکسین است که لخته محکم تشکیل می‌دهد. میانگین هندسی نقطه پایانی ${ltr("= antilog(Σ log eᵢ ÷ f)")} برای f سری تکراری (در تأیید λ چهار سری). اگر میانگین هندسی بین 0.5λ و 2λ باشد، حساسیت برچسب تأیید می‌شود و فرآورده تداخل ندارد. آزمون حدی منفی در رقت d یعنی اندوتوکسین نمونه رقیق‌نشده کمتر از ${ltr("d × λ EU/mL")} است. ${listNote.fa}`,
      )}
    />
  );
}

// ---------- F0 ----------

export function F0({ ctx }: { ctx: Ctx }) {
  const { v } = ctx;
  const temps = parseList(v["f0-t"]);
  const dt = num(v["f0-dt"]), z = num(v["f0-z"]), ref = num(v["f0-ref"]);
  const ok = valid(temps) && dt > 0 && z > 0 && Number.isFinite(ref);
  const rates = ok ? temps.map((t) => 10 ** ((t - ref) / z)) : [];
  const rect = ok ? dt * rates.reduce((a, b) => a + b, 0) : NaN;
  const trap = ok && rates.length > 1 ? dt * rates.slice(1).reduce((a, l, i) => a + (l + rates[i]) / 2, 0) : NaN;
  return (
    <Panel
      ctx={ctx}
      title={calculation("f0").title}
      form={
        <>
          <ListInput ctx={ctx} id="f0-t" rows={4} label={bi("Product (cold-spot) temperatures, °C, at equal intervals", "دمای محصول (نقطه سرد)، درجه سانتی‌گراد، در فواصل زمانی برابر")} />
          <NumberInput ctx={ctx} id="f0-dt" label={bi("Interval between readings Δt (min)", "فاصله بین قرائت‌ها Δt (دقیقه)")} />
          <NumberInput ctx={ctx} id="f0-z" label={bi("z-value (°C)", "مقدار z (درجه سانتی‌گراد)")} />
          <NumberInput ctx={ctx} id="f0-ref" label={bi("Reference temperature (°C)", "دمای مرجع (درجه سانتی‌گراد)")} />
        </>
      }
      results={[
        { label: bi("Readings", "تعداد قرائت"), value: ok ? String(temps.length) : DASH },
        { label: bi("Maximum temperature", "حداکثر دما"), value: ok ? `${fixed(Math.max(...temps), 1)} °C` : DASH },
        { label: bi("F₀ (sum of lethal rates × Δt)", "F₀ (مجموع نرخ کشندگی × Δt)"), value: ok ? `${fixed(rect, 2)} min` : DASH },
        { label: bi("F₀ (trapezoidal rule)", "F₀ (قاعده ذوزنقه)"), value: Number.isFinite(trap) ? `${fixed(trap, 2)} min` : DASH },
      ]}
      message={ok ? "" : bad(ctx)}
      note={bi(
        "F₀ is the equivalent time in minutes at 121 °C delivered to the product, with z = 10 °C for bacterial spores (Ph. Eur. 5.1.5): lethal rate L = 10^((T − T_ref)/z), F₀ = Δt × ΣL. 121.1 °C (250 °F) is also widely used as reference. The Ph. Eur. 5.1.1 reference cycle for aqueous preparations is at least 15 min at 121 °C. " +
          listNote.en,
        `F₀ زمان معادل (دقیقه) در دمای 121 درجه است که به محصول می‌رسد، با ${ltr("z = 10 °C")} برای اسپورهای باکتریایی ${ltr("(Ph. Eur. 5.1.5)")}: نرخ کشندگی ${ltr("L = 10^((T − T_ref)/z)")} و ${ltr("F₀ = Δt × ΣL")}. دمای ${ltr("121.1 °C (250 °F)")} نیز به‌طور رایج مرجع قرار می‌گیرد. چرخه مرجع ${ltr("Ph. Eur. 5.1.1")} برای فرآورده‌های آبی دست‌کم 15 دقیقه در 121 درجه است. ${listNote.fa}`,
      )}
    />
  );
}

// ---------- D-value, log reduction and SAL ----------

export function Sal({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const n0 = num(v["sa-n0"]), n = num(v["sa-n"]), t = num(v["sa-t"]);
  const D = num(v["sa-d"]), F = num(v["sa-f"]), b = num(v["sa-b"]);
  const okD = n0 > n && n > 0 && t > 0;
  const okS = D > 0 && F >= 0 && b > 0;
  const lr = okS ? F / D : NaN;
  const logNF = okS ? Math.log10(b) - lr : NaN;
  return (
    <Panel
      ctx={ctx}
      title={calculation("sal").title}
      form={
        <>
          <NumberInput ctx={ctx} id="sa-n0" label={bi("D-value test: initial count N₀", "تعیین D: تعداد اولیه N₀")} />
          <NumberInput ctx={ctx} id="sa-n" label={bi("D-value test: survivors N after exposure", "تعیین D: تعداد زنده‌مانده N پس از مواجهه")} />
          <NumberInput ctx={ctx} id="sa-t" label={bi("D-value test: exposure time (min)", "تعیین D: زمان مواجهه (دقیقه)")} />
          <NumberInput ctx={ctx} id="sa-d" label={bi("D-value used for the cycle (min)", "مقدار D برای چرخه (دقیقه)")} />
          <NumberInput ctx={ctx} id="sa-f" label={bi("Lethality delivered F (min at the D-value temperature)", "کشندگی چرخه F (دقیقه در دمای مقدار D)")} />
          <NumberInput ctx={ctx} id="sa-b" label={bi("Bioburden per unit before sterilisation", "بار میکروبی هر واحد پیش از استریلیزاسیون")} />
        </>
      }
      results={[
        { label: bi("D-value from the test", "مقدار D آزمون"), value: okD ? `${fixed(t / (Math.log10(n0) - Math.log10(n)), 2)} min` : DASH },
        { label: bi("Log reduction F/D", "کاهش لگاریتمی F/D"), value: okS ? fixed(lr, 2) : DASH },
        { label: bi("Probability of a non-sterile unit (SAL)", "احتمال واحد غیراستریل (SAL)"), value: okS ? sci(10 ** logNF) : DASH },
        {
          label: bi("SAL ≤ 10⁻⁶", "SAL ≤ 10⁻⁶"),
          value: okS ? (logNF <= -6 ? bi("Achieved", "حاصل شد") : bi("Not achieved", "حاصل نشد"))[locale] : DASH,
        },
        { label: bi("F needed for SAL 10⁻⁶", "F لازم برای SAL 10⁻⁶"), value: okS ? `${fixed(D * (Math.log10(b) + 6), 1)} min` : DASH },
      ]}
      message={okD || okS ? "" : bad(ctx)}
      note={bi(
        "First-order inactivation: D = t ÷ (log N₀ − log N) is the time for a 1-log (90%) reduction. After a lethality F the expected survivors per unit are N = N₀ × 10^(−F/D); a terminally sterilised product must reach a sterility assurance level of 10⁻⁶ or better (Ph. Eur. 5.1.1, USP <1229>). F and D must refer to the same temperature (for F₀, D at 121 °C).",
        `غیرفعال‌سازی درجه اول: ${ltr("D = t ÷ (log N₀ − log N)")} زمان لازم برای کاهش یک لگاریتم (90%) است. پس از کشندگی F، تعداد زنده‌مانده مورد انتظار در هر واحد ${ltr("N = N₀ × 10^(−F/D)")} است؛ فرآورده‌ای که در ظرف نهایی استریل می‌شود باید به سطح اطمینان از استریلیتی ${ltr("10⁻⁶")} یا بهتر برسد ${ltr("(Ph. Eur. 5.1.1, USP <1229>)")}. F و D باید به یک دما مربوط باشند (برای F₀، مقدار D در 121 درجه).`,
      )}
    />
  );
}

// ---------- Microbial count ----------

const countTypes = [
  { value: "tamc", label: bi("TAMC (total aerobic microbial count)", "TAMC (شمارش کل میکروب‌های هوازی)") },
  { value: "tymc", label: bi("TYMC (total combined yeasts/moulds count)", "TYMC (شمارش کل مخمرها و کپک‌ها)") },
];
const limits = [1, 2, 3, 4].map((e) => ({ value: String(e), label: bi(`10${"¹²³⁴"[e - 1]} cfu`, `10${"¹²³⁴"[e - 1]} cfu`) }));
const perUnit = [
  { value: "g", label: bi("per g", "در هر گرم") },
  { value: "mL", label: bi("per mL", "در هر میلی‌لیتر") },
];

export function Cfu({ ctx }: { ctx: Ctx }) {
  const { v, locale } = ctx;
  const counts = parseList(v["cf-counts"]);
  const dil = num(v["cf-dil"]), vol = num(v["cf-vol"]), e = Number(v["cf-lim"]);
  const tamc = v["cf-type"] === "tamc";
  const ok = valid(counts) && counts.every((c) => c >= 0) && dil >= 1 && vol > 0;
  const cfu = ok ? (mean(counts) * dil) / vol : NaN;
  const max = 2 * 10 ** e;
  const cap = tamc ? 250 : 50;
  const over = ok && counts.some((c) => c > cap);
  return (
    <Panel
      ctx={ctx}
      title={calculation("cfu").title}
      form={
        <>
          <Choice ctx={ctx} id="cf-type" label={bi("Count", "نوع شمارش")} options={countTypes} />
          <ListInput ctx={ctx} id="cf-counts" label={bi("Colonies per plate (replicate plates)", "تعداد کلنی در هر پلیت (پلیت‌های تکراری)")} />
          <NumberInput ctx={ctx} id="cf-dil" label={bi("Dilution factor (10 for a 1:10 dilution)", "ضریب رقت (برای رقت 1:10 عدد 10)")} />
          <NumberInput ctx={ctx} id="cf-vol" label={bi("Volume plated (mL)", "حجم کشت‌داده‌شده (میلی‌لیتر)")} />
          <Choice ctx={ctx} id="cf-unit" label={bi("Result", "نتیجه")} options={perUnit} />
          <Choice ctx={ctx} id="cf-lim" label={bi("Acceptance criterion", "معیار پذیرش")} options={limits} />
        </>
      }
      results={[
        { label: bi("Mean colonies per plate", "میانگین کلنی در هر پلیت"), value: ok ? fixed(mean(counts), 1) : DASH },
        { label: bi("Count", "شمارش"), value: ok ? `${sig(cfu)} cfu/${v["cf-unit"]}` : DASH },
        { label: bi("Maximum acceptable count", "حداکثر شمارش قابل قبول"), value: `${max} cfu/${v["cf-unit"]}` },
        {
          label: bi("Conclusion", "نتیجه"),
          value: ok ? (cfu <= max ? bi("Complies", "منطبق") : bi("Does not comply", "منطبق نیست"))[locale] : DASH,
        },
      ]}
      message={
        !ok
          ? bad(ctx)
          : over
            ? bi(`A plate has more than ${cap} colonies: use a higher dilution.`, `پلیتی بیش از ${cap} کلنی دارد: از رقت بالاتر استفاده کنید.`)[locale]
            : ""
      }
      note={bi(
        "USP <61> / Ph. Eur. 2.6.12 plate count: cfu per g or mL = mean colonies × dilution factor ÷ volume plated. Use plates with not more than 250 colonies for TAMC and 50 for TYMC (9-cm plates). USP <1111> / Ph. Eur. 5.1.4: an acceptance criterion of 10¹ cfu allows up to 20, 10² up to 200, 10³ up to 2000, and so on. " +
          listNote.en,
        `شمارش پلیت ${ltr("USP <61>")} و ${ltr("Ph. Eur. 2.6.12")}: ${ltr("cfu = mean colonies × dilution ÷ volume")} در هر گرم یا میلی‌لیتر. پلیت‌هایی را بشمارید که حداکثر 250 کلنی برای TAMC و 50 کلنی برای TYMC دارند (پلیت 9 سانتی‌متری). طبق ${ltr("USP <1111>")} و ${ltr("Ph. Eur. 5.1.4")}، معیار ${ltr("10¹ cfu")} تا 20، ${ltr("10² cfu")} تا 200 و ${ltr("10³ cfu")} تا 2000 را می‌پذیرد و به همین ترتیب. ${listNote.fa}`,
      )}
    />
  );
}
