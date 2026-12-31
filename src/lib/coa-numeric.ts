export function fold(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[⟨〈]/g, "<")
    .replace(/[⟩〉]/g, ">")
    .replace(/[‐‑‒−]/g, "-")
    .replace(/％/g, "%");
}

// A numeric comparison is permitted only for an entire, recognized expression.
// A bare decimal (e.g. pH without a unit marker) cannot establish a matching
// measurement context at this layer. Do not infer units from the test name.
const DECIMAL = "[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const QUANTITY = new RegExp(`^(${DECIMAL})\\s*(.*?)$`);
const RANGE = new RegExp(`^(${DECIMAL})\\s*([^\\d]*?)\\s*(?:[–—-]|to|and|تا)\\s*(${DECIMAL})\\s*(.*?)$`, "i");
const UPPER = /^(<=|≤|<|NMT\b|not more than\b|max(?:imum)?\b|حداکثر)\s*:?\s*/i;
const LOWER = /^(>=|≥|>|NLT\b|not less than\b|min(?:imum)?\b|حداقل)\s*:?\s*/i;

export type Quantity = { number: string; value: number; unit: string };
export type NumericLimit = { min?: Quantity; max?: Quantity; strict?: boolean };

function normalizedUnit(text: string): string | null {
  const unit = text.trim().replace(/\s+/g, " ").replace(/\s*\/\s*/g, "/").replace(/[µμ]/g, "u");
  if (!unit) return "";
  const ratio = /^(%|ppm)(?:\s*(?:(w\/w|v\/v|w\/v)|\(\s*(w\/w|v\/v|w\/v)\s*\)))?(?:\s+(?:on )?(dried basis|dry basis|anhydrous basis|as is|as-is basis))?$/i.exec(unit);
  if (ratio) return [ratio[1].toLowerCase(), (ratio[2] ?? ratio[3])?.toLowerCase(), ratio[4]?.toLowerCase()].filter(Boolean).join(" ");
  // Only like-for-like units here; no density, potency, or basis assumptions.
  if (/^(?:mg|g|kg|ug|ng|mL|L|min|h|s|mm|cm|m|°C|pH|mPa[· ]s|cP|CFU\/(?:g|mL)|(?:mg|ug|g|ng)\/(?:g|kg|mL|L)|IU\/(?:mg|g|mL))$/.test(unit)) return unit;
  return null;
}

function quantity(number: string, unitText: string): Quantity | null {
  const unit = normalizedUnit(unitText);
  const value = Number(number);
  if (unit == null || !Number.isFinite(value)) return null;
  // The supported mass, fraction, volume, count, potency, length, time and
  // viscosity units describe inherently nonnegative quantities. Celsius
  // and pH may legitimately have negative values.
  if (value < 0 && unit && unit !== "°C" && unit !== "pH") return null;
  return { number, value, unit };
}

function readQuantity(text: string): Quantity | null {
  const match = QUANTITY.exec(text.trim());
  return match ? quantity(match[1], match[2]) : null;
}

function normalizedNumericText(text: string): string {
  return fold(text).replace(/٫/g, ".").trim();
}

export function numericLimit(spec: string): NumericLimit | null {
  const s = normalizedNumericText(spec);
  const upper = UPPER.exec(s);
  const lower = LOWER.exec(s);
  if (upper || lower) {
    const operator = (upper ?? lower)![1];
    const q = readQuantity(s.slice((upper ?? lower)![0].length));
    if (!q) return null;
    return { ...(upper ? { max: q } : { min: q }), strict: operator === "<" || operator === ">" };
  }
  const range = RANGE.exec(s);
  if (!range) return null;
  // A common trailing unit on a range applies to both endpoints. Otherwise
  // both endpoints must explicitly have the same unit and basis.
  const min = quantity(range[1], range[2] || range[4]);
  const max = quantity(range[3], range[4]);
  if (!min || !max || min.unit !== max.unit || min.value > max.value) return null;
  return { min, max };
}

/** Ranges such as 98.0–102.0%, NMT 0.5%, NLT 80%, ≤ and ≥. */
export function parseLimit(spec: string): { min?: number; max?: number } | null {
  const limit = numericLimit(spec);
  if (!limit) return null;
  return { ...(limit.min ? { min: limit.min.value } : {}), ...(limit.max ? { max: limit.max.value } : {}) };
}

/** Compare identical units, or convert an explicitly matching fraction basis.
 * Decimal exponent conversion avoids spurious floating-point boundary errors.
 */
export function comparableValue(q: Quantity, reference: Quantity): { value: number; reference: number } | null {
  if (!q.unit || !reference.unit) return null;
  if (q.unit === reference.unit) return { value: q.value, reference: reference.value };
  const fraction = /^(%|ppm) (w\/w|v\/v)(?: (.+))?$/;
  const a = fraction.exec(q.unit);
  const b = fraction.exec(reference.unit);
  if (!a || !b || a[2] !== b[2] || a[3] !== b[3]) return null;
  const value = a[1] === "%" ? Number(`${q.number}e4`) : q.value;
  const ref = b[1] === "%" ? Number(`${reference.number}e4`) : reference.value;
  return Number.isFinite(value) && Number.isFinite(ref) ? { value, reference: ref } : null;
}

function nearBand(limit: { min?: number; max?: number }, value: number): boolean {
  if (limit.min != null && limit.max != null) {
    const width = limit.max - limit.min;
    if (!(width > 0)) return false;
    const band = width * 0.1;
    return value - limit.min <= band || limit.max - value <= band;
  }
  if (limit.max != null && limit.max !== 0) return value >= limit.max - Math.abs(limit.max) * 0.1 && value <= limit.max;
  if (limit.min != null && limit.min !== 0) return value <= limit.min + Math.abs(limit.min) * 0.1 && value >= limit.min;
  return false;
}

/** Deterministic numeric-only screening shared by the CoA tools. */
export function judgeNumericResult(spec: string, result: string): "pass" | "oos" | "near" | "unparseable" {
  const specText = normalizedNumericText(spec);
  const resultText = normalizedNumericText(result);
  const limit = numericLimit(specText);
  if (!limit) return "unparseable";
  const censored = /^(<=|≤|<|>=|≥|>|کمتر از)\s*/.exec(resultText);
  const observed = readQuantity(normalizedNumericText(censored ? resultText.slice(censored[0].length) : resultText));
  if (!observed) return "unparseable";
  const min = limit.min ? comparableValue(observed, limit.min) : undefined;
  const max = limit.max ? comparableValue(observed, limit.max) : undefined;
  if ((limit.min && !min) || (limit.max && !max)) return "unparseable";
  if (censored) {
    // A censored measurement establishes compliance only when its entire
    // possible interval satisfies the sole applicable bound. It is not a
    // measured proximity to that bound.
    const op = censored[1];
    if (max && !min && /^(?:<|<=|≤|کمتر از)$/.test(op)) {
      if (max.value < max.reference || (max.value === max.reference && (!limit.strict || op === "<" || op === "کمتر از"))) return "pass";
    }
    if (min && !max && /^(?:>|>=|≥)$/.test(op)) {
      if (min.value > min.reference || (min.value === min.reference && (!limit.strict || op === ">"))) return "pass";
    }
    return "unparseable";
  }
  if (min && (min.value < min.reference || (limit.strict && min.value === min.reference))) return "oos";
  if (max && (max.value > max.reference || (limit.strict && max.value === max.reference))) return "oos";
  if (nearBand({ min: min?.reference, max: max?.reference }, (min ?? max)!.value)) return "near";
  return "pass";
}

// Full expressions only: a leading "complies" or "sterile" does not erase
// trailing contradictory observations, and an unspecified criterion is not a
// measurable requirement merely because the same text appears in both cells.
const STATED_PASS = /^(?:conforms?|complies|meets (?:the )?requirements?|pass(?:es|ed)?|منطبق|مطابق)$/i;
const STATED_FAIL = /^(?:does not (?:conform|comply)|fail(?:s|ed)?|not complies|oos|out of specification|نامنطبق|نامطابق)$/i;
const ABSENCE = /^(?:absent|not detected|negative|عدم وجود|منفی|شناسایی نشد)$/i;
const PRESENCE = /^(?:present|detected|positive|وجود دارد|مثبت|شناسایی شد)$/i;
const STERILE = /^(?:sterile|no growth(?: observed)?|استریل|بدون رشد)$/i;
const NONSTERILE = /^(?:non[- ]?sterile|not sterile|growth(?: observed)?|غیر ?استریل|رشد مشاهده شد)$/i;
// Conservative recognizable physical descriptions. Unknown qualitative
// criteria remain manual instead of turning arbitrary matching text into Pass.
const APPEARANCE = /^(?:(?:white|off[- ]white|yellow|pale yellow|cream|colorless|colourless|clear|transparent)(?: (?:to |and )?(?:white|off[- ]white|yellow|pale yellow|cream|colorless|colourless|clear|transparent|crystalline|amorphous|fine)){0,4}(?: (?:powder|crystals?|liquid|solution|granules?))?|(?:crystalline|amorphous|fine) powder|free from visible particles|no visible particles|پودر سفید|شفاف|بی رنگ|بی‌رنگ)$/i;
const SOLUBILITY = /^(?:(?:freely |very |sparingly |slightly |practically )?soluble|insoluble) in (?:water|ethanol|methanol|acetone)$/i;

function qualitativeText(text: string): string {
  return fold(text).trim().replace(/\s+/g, " ").replace(/\.$/, "").toLowerCase();
}

/** An unqualified stated failure, not a leading word in an ambiguous note. */
export function isExplicitFailure(text: string): boolean {
  return STATED_FAIL.test(qualitativeText(text));
}

/** Conservative qualitative-only screening. A recognized criterion is
 * required for Pass; unrelated/unrecognized descriptions require review. */
export function judgeQualitativeResult(spec: string, result: string): "pass" | "oos" | "unparseable" {
  const expected = qualitativeText(spec);
  const actual = qualitativeText(result);
  if (!expected || !actual) return "unparseable";
  if (isExplicitFailure(actual)) return "oos";
  const categories = [ABSENCE, PRESENCE, STERILE, NONSTERILE];
  const expectedCategory = categories.findIndex((category) => category.test(expected));
  if (expectedCategory >= 0) {
    const actualCategory = categories.findIndex((category) => category.test(actual));
    if (expectedCategory === actualCategory) return "pass";
    if (actualCategory >= 0 && (expectedCategory ^ 1) === actualCategory) return "oos";
    return STATED_PASS.test(actual) ? "pass" : "unparseable";
  }
  if ((APPEARANCE.test(expected) || SOLUBILITY.test(expected)) && (actual === expected || STATED_PASS.test(actual))) return "pass";
  return "unparseable";
}
