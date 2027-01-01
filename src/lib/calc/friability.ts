/** Tablet friability, based on the harmonized WHO International Pharmacopoeia
 * https://digicollections.net/phint/en/d/Jb/10.4.5.html
 * Evaluates recorded sample summaries; cannot validate the analytical procedure
 * or authorize a batch release.
 */
import { parseMeasurementNumber } from "../measurement-list";
import { bi, DASH, fixed, type CalcOutput, type Locale, type Values } from "./math";
import type { CalcField } from "./fields";

export const friabilityDefaults: Values = {
  "fr-m": "", "fr-w1": "", "fr-w2": "", "fr-limit": "1", "fr-approved": "unknown",
  "fr-appearance": "unknown", "fr-doubtful": "unknown",
  "fr-w1-2": "", "fr-w2-2": "", "fr-appearance2": "unknown",
  "fr-w1-3": "", "fr-w2-3": "", "fr-appearance3": "unknown",
};

export const friabilityExample = Object.freeze({
  ...friabilityDefaults,
  "fr-m": "250", "fr-w1": "6.512", "fr-w2": "6.487", "fr-approved": "yes",
  "fr-appearance": "clear", "fr-doubtful": "no",
});

const numberField = (id: string, en: string, fa: string): CalcField => ({ id, kind: "number", label: bi(en, fa) });
const choice = (id: string, en: string, fa: string, options: NonNullable<CalcField["options"]>): CalcField =>
  ({ id, kind: "choice", label: bi(en, fa), options });
const opt = (value: string, en: string, fa: string) => ({ value, label: bi(en, fa) });
const unknown = opt("unknown", "Not documented", "مستند نشده");
const appearance = [
  unknown,
  opt("clear", "No cracked, cleaved or broken tablet", "هیچ قرص ترک‌خورده، شکاف‌دار یا شکسته وجود ندارد"),
  opt("damaged", "Cracked, cleaved or broken tablet observed", "قرص ترک‌خورده، شکاف‌دار یا شکسته مشاهده شد"),
];
export const friabilityFields: CalcField[] = [
  numberField("fr-m", "Mass of one tablet (mg)", "وزن یک قرص (میلی‌گرم)"),
  numberField("fr-limit", "Approved target (%) — 1% is usual, not universal", "حد هدف مصوب (%) — 1% رایج است، نه همگانی"),
  choice("fr-approved", "Is this target approved for the tested product?", "آیا این حد هدف برای فرآورده آزمون‌شده مصوب است؟", [
    unknown, opt("yes", "Confirmed against approved specification", "تأیید با مشخصات مصوب"),
  ]),
  numberField("fr-w1", "Test 1: dedusted mass before tumbling (g)", "آزمون 1: وزن غبارزدایی‌شده پیش از چرخش (g)"),
  numberField("fr-w2", "Test 1: dedusted mass after 100 rotations (g)", "آزمون 1: وزن غبارزدایی‌شده پس از 100 دور (g)"),
  choice("fr-appearance", "Test 1: visual appearance after tumbling", "آزمون 1: ظاهر پس از چرخش", appearance),
  choice("fr-doubtful", "Test 1: difficult to interpret?", "آزمون 1: تفسیر نتیجه دشوار است؟", [
    unknown, opt("no", "No", "خیر"), opt("yes", "Yes; repeat twice per approved procedure", "بله؛ دو بار تکرار طبق روش مصوب"),
  ]),
  numberField("fr-w1-2", "Repeat 2 (only if indicated): dedusted mass before (g)", "تکرار 2 (فقط در صورت نیاز): وزن غبارزدایی‌شده پیش از چرخش (g)"),
  numberField("fr-w2-2", "Repeat 2: dedusted mass after 100 rotations (g)", "تکرار 2: وزن غبارزدایی‌شده پس از 100 دور (g)"),
  choice("fr-appearance2", "Repeat 2: appearance", "تکرار 2: ظاهر پس از چرخش", appearance),
  numberField("fr-w1-3", "Repeat 3 (only if indicated): dedusted mass before (g)", "تکرار 3 (فقط در صورت نیاز): وزن غبارزدایی‌شده پیش از چرخش (g)"),
  numberField("fr-w2-3", "Repeat 3: dedusted mass after 100 rotations (g)", "تکرار 3: وزن غبارزدایی‌شده پس از 100 دور (g)"),
  choice("fr-appearance3", "Repeat 3: appearance", "تکرار 3: ظاهر پس از چرخش", appearance),
];

/** Approval and observations describe the currently entered target and measurements.
 * Editing them invalidates the corresponding documented confirmation. */
export function friabilityEdits(id: string, value: string, prior?: string): Values {
  const changes: Values = { [id]: value };
  if (value === prior) return changes;
  if (id === "fr-limit") changes["fr-approved"] = "unknown";
  if (id === "fr-m" || id === "fr-w1" || id === "fr-w2") {
    changes["fr-appearance"] = "unknown";
    changes["fr-doubtful"] = "unknown";
  }
  if (id === "fr-m" || id === "fr-w1-2" || id === "fr-w2-2") changes["fr-appearance2"] = "unknown";
  if (id === "fr-m" || id === "fr-w1-3" || id === "fr-w2-3") changes["fr-appearance3"] = "unknown";
  return changes;
}

const positive = (n: number) => Number.isFinite(n) && n > 0;
const weightLoss = (before: number, after: number) => positive(before) && positive(after) && after <= before
  ? ((before - after) / before) * 100 : NaN;
// Only a few ulps of mass subtraction / conversion to percentage, not display rounding.
const within = (loss: number, target: number) => loss <= target + Number.EPSILON * 100 * 4;

export function runFriability(v: Readonly<Values>, locale: Locale): CalcOutput {
  const mass = parseMeasurementNumber(v["fr-m"]), target = parseMeasurementNumber(v["fr-limit"]);
  const sampleCount = positive(mass) ? mass <= 650 ? Math.round(6500 / mass) : 10 : NaN;
  const validSample = Number.isSafeInteger(sampleCount) && sampleCount > 0;
  const loss = (a: string, b: string) => weightLoss(parseMeasurementNumber(v[a]), parseMeasurementNumber(v[b]));
  const first = loss("fr-w1", "fr-w2"), second = loss("fr-w1-2", "fr-w2-2"), third = loss("fr-w1-3", "fr-w2-3");
  const repeats = ["fr-w1-2", "fr-w2-2", "fr-w1-3", "fr-w2-3"].some(k => (v[k] ?? "").trim() !== "") ||
    [v["fr-appearance2"], v["fr-appearance3"]].some(a => a && a !== "unknown");
  const appearances = [v["fr-appearance"], v["fr-appearance2"], v["fr-appearance3"]];
  const damaged = appearances.includes("damaged");
  let conclusion = bi("Pending: enter valid sample mass and test 1 measurements", "در انتظار: وزن معتبر قرص و اندازه‌گیری‌های آزمون 1 را وارد کنید");
  let average = NaN;
  if (damaged) conclusion = bi("Test fails: visible damage independently fails the appearance criterion", "آزمون مردود: آسیب ظاهری مستقل از افت وزن موجب عدم انطباق است");
  else if (validSample && Number.isFinite(first)) {
    if (v["fr-appearance"] !== "clear")
      conclusion = bi("Pending: document appearance of test 1", "در انتظار: ظاهر آزمون 1 را مستند کنید");
    else if (!positive(target) || target > 100 || v["fr-approved"] !== "yes")
      conclusion = bi("Pending: confirm the approved target for this product", "در انتظار: حد هدف مصوب این فرآورده را تأیید کنید");
    else if (v["fr-doubtful"] !== "yes" && v["fr-doubtful"] !== "no")
      conclusion = bi("Pending: document whether test 1 is difficult to interpret", "در انتظار: دشواری تفسیر آزمون 1 را مستند کنید");
    else if (v["fr-doubtful"] === "yes" || !within(first, target)) {
      if (!Number.isFinite(second) || !Number.isFinite(third) || appearances[1] !== "clear" || appearances[2] !== "clear")
        conclusion = bi("Pending: two repeat tests are required; enter valid masses and clear appearance for both", "در انتظار: دو آزمون تکراری لازم است؛ وزن‌های معتبر و ظاهر سالم هر دو را مستند کنید");
      else {
        average = (first + second + third) / 3;
        conclusion = within(average, target)
          ? bi("Meets entered target using the mean of three tests", "میانگین سه آزمون با حد هدف واردشده منطبق است")
          : bi("Exceeds entered target using the mean of three tests", "میانگین سه آزمون بیش از حد هدف واردشده است");
      }
    } else if (repeats)
      conclusion = bi("Review: repeats entered without an indicated repeat procedure; check approved SOP", "نیازمند بررسی: نتایج تکرار بدون نیاز مشخص وارد شده‌اند؛ SOP مصوب را بررسی کنید");
    else conclusion = bi("Meets entered target in test 1", "آزمون 1 با حد هدف واردشده منطبق است");
  }
  const percent = (n: number) => Number.isFinite(n) ? `${fixed(n, 2)}%` : DASH;
  const sample = validSample ? `${sampleCount} ${bi(mass <= 650 ? "tablets (≈ 6.5 g)" : "tablets", mass <= 650 ? "قرص (حدود 6.5 گرم)" : "قرص")[locale]}` : DASH;
  return {
    results: [
      { label: bi("Sample to test", "نمونه آزمون"), value: sample },
      { label: bi("Mass loss (test 1)", "افت وزن (آزمون 1)"), value: percent(first) },
      { label: bi("Mass loss (repeat 2)", "افت وزن (تکرار 2)"), value: percent(second), hidden: !repeats },
      { label: bi("Mass loss (repeat 3)", "افت وزن (تکرار 3)"), value: percent(third), hidden: !repeats },
      { label: bi("Mean of three tests", "میانگین سه آزمون"), value: percent(average), hidden: !repeats },
      { label: bi("Conclusion", "نتیجه"), value: conclusion[locale] },
    ],
    message: "",
  };
}

export const friabilityNote = bi(
  "USP <1216> / Ph. Eur. 2.9.7 / WHO International Pharmacopoeia: for tablets of 650 mg or less take whole tablets as close as possible to 6.5 g; above 650 mg take 10 tablets. Dedust and weigh before and after 100 rotations at 25 ± 1 rpm. Any clearly cracked, cleaved or broken tablet fails independently of weight loss. A maximum weight loss of 1.0% is usual for most products, not a universal release criterion. Use the approved product target and procedure. If difficult to interpret or above the target, repeat twice and assess the mean of three independently documented tests; follow approved OOS/SOP requirements, never retest to obtain a pass. The decision uses unrounded values. This is a calculation aid, not a batch release decision.",
  "طبق USP <1216>، Ph. Eur. 2.9.7 و فارماکوپه بین‌المللی WHO: برای قرص 650 میلی‌گرم یا کمتر، قرص‌های کامل با وزن مجموع نزدیک 6.5 گرم و برای وزن بیشتر، 10 قرص بردارید. پیش و پس از 100 دور چرخش با سرعت 25 ± 1 دور در دقیقه، غبارزدایی و توزین کنید. وجود قرص ترک‌خورده، شکاف‌دار یا شکسته مستقل از افت وزن موجب مردودی است. حد 1.0% برای اغلب فرآورده‌ها رایج است و معیار همگانی آزادسازی نیست. حد هدف و روش مصوب فرآورده را استفاده کنید. در صورت دشواری تفسیر یا تجاوز از حد هدف، آزمون دو بار تکرار و میانگین سه آزمون مستند جداگانه بررسی شود؛ الزامات SOP و OOS مصوب را رعایت کنید و برای دستیابی به نتیجه قبول تکرار نکنید. نتیجه براساس اعداد گردنشده است. این ابزار کمک‌محاسباتی است و جایگزین تصمیم آزادسازی بچ نیست.",
);
