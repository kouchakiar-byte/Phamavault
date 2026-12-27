import {
  advise,
  noFlags,
  rankRoutes,
  suggestComponents,
  type CatalogueItem,
  type Flags,
  type Input,
  type Result,
  type Route,
} from "../formulation-advisor.ts";
import { buildPlan, type Plan } from "../formulation-plan.ts";
import { isContinuation } from "./history.ts";
import { nameBases, phraseIndex } from "./names.ts";
import { normalizeAi } from "./rank.ts";
import type { HistoryMessage } from "./types.ts";

/**
 * Turns a formula question into an engine run, a site template, or a request
 * for the missing strength. Figures come only from advise() or from the template rows.
 */

export type OralForm = "ir" | "fc" | "chew" | "odt" | "cap";
export type OtherForm = "cream" | "ointment" | "gel" | "solution" | "suspension" | "injection" | "other";
export type FormKind = OralForm | OtherForm;

export type ApiRecord = { name: string; bcs?: string; synonyms?: string };

export type TemplateRow = { fn: string; material: string | null; pct: number | null };
export type TemplateRecord = { name: { en: string; fa: string }; rows: TemplateRow[] };

export type FormulaDeps = {
  apis: readonly ApiRecord[];
  catalogue: CatalogueItem[];
  templates: readonly TemplateRecord[];
};

export type EngineFormula = {
  kind: "engine";
  api: string;
  bcs: string;
  form: OralForm;
  strengthMg: number;
  strengthLabel: string;
  units: number;
  assumedUnits: boolean;
  coatGain: number | null;
  assumedCoat: boolean;
  /** Coated-unit weight when the question stated one. Film-coated core is this divided by 1 + coat gain. */
  targetMg: number | null;
  /** The reader accepted a drug load above about 70% with no target weight. */
  assumedHighLoad: boolean;
  flags: Flags;
  input: Input;
  result: Result;
  plan: Plan;
};

export type TemplateFormula = {
  kind: "template";
  api: string;
  form: OtherForm;
  strengthLabel: string;
  template: TemplateRecord;
  /** Pack or dose used to turn % w/w into a mass. */
  unitAmount: number;
  unitLabel: string;
  assumedUnit: boolean;
  units: number;
  assumedUnits: boolean;
};

export type ConfirmLoad = {
  kind: "confirm-load";
  api: string;
  form: OralForm;
  strengthLabel: string;
  loadPct: number;
  coreMg: number;
};

export type FormulaRead =
  | { kind: "none" }
  | { kind: "ask"; missing: ("api" | "strength" | "form")[] }
  | ConfirmLoad
  | EngineFormula
  | TemplateFormula
  | { kind: "unsupported"; api: string; formLabel: string; strengthLabel: string };

/** A tablet with no stated target weight is not offered as the final formula above this drug load. */
export const HIGH_LOAD_PCT = 70;

const ORAL = new Set<FormKind>(["ir", "fc", "chew", "odt", "cap"]);

const FORM_RULES: { form: FormKind; re: RegExp }[] = [
  { form: "fc", re: /film[-\s]?coated|فیلم[\s‌]*کوت|روکش[\s‌]*دار|روکشدار|coated tablet/i },
  { form: "chew", re: /chewable|جویدنی/i },
  { form: "odt", re: /\bodt\b|orodispers|orally disintegrat|باز\s*شونده در دهان/i },
  { form: "injection", re: /injection|injectable|parenteral|آمپول|تزریقی|ویال/i },
  { form: "other", re: /suppository|شیاف|چشمی|گوشی|بینی|ophthalmic|transdermal|پچ پوستی/i },
  { form: "cream", re: /\bcream\b|(?<![\u0600-\u06FF])کرم(?![\u0600-\u06FF])/i },
  { form: "ointment", re: /ointment|پماد/i },
  { form: "gel", re: /hydrogel|(?<![\u0600-\u06FF])ژل(?!اتین)/i },
  { form: "suspension", re: /suspension|سوسپانسیون/i },
  { form: "solution", re: /syrup|elixir|oral solution|شربت|محلول خوراکی|قطره خوراکی/i },
  { form: "cap", re: /capsule|کپسول/i },
  { form: "ir", re: /immediate[-\s]?release|tablet|قرص/i },
];

const TEMPLATE_NAME: Record<Exclude<OtherForm, "injection" | "other">, RegExp> = {
  cream: /cream/i,
  ointment: /ointment/i,
  gel: /hydrogel|carbomer/i,
  solution: /oral solution/i,
  suspension: /oral suspension/i,
};

function fold(text: string): string {
  return text
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/٪/g, "%")
    .replace(/\u200c/g, " ");
}

export function detectForm(text: string): FormKind | null {
  const found = new Map<FormKind, number>();
  for (const rule of FORM_RULES) {
    const match = rule.re.exec(text);
    if (match) found.set(rule.form, match.index);
  }
  if (found.has("fc")) return "fc";
  if (found.has("chew")) return "chew";
  if (found.has("odt")) return "odt";
  if (found.has("injection")) return "injection";
  if (found.has("other")) return "other";
  const order: FormKind[] = ["cream", "ointment", "gel", "suspension", "solution", "cap", "ir"];
  const present = order.filter((form) => found.has(form));
  if (!present.length) return null;
  present.sort((a, b) => (found.get(a) ?? 0) - (found.get(b) ?? 0));
  return present[0];
}

function parseMg(text: string): number | null {
  // `\b` does not see Persian letters, so the Persian unit is bounded by a lookahead.
  const mg = text.match(/(\d+(?:[.,]\d+)?)\s*(?:mg\b|میلی\s*گرم)(?![\u0600-\u06FF])/i);
  if (mg) {
    const value = Number(mg[1].replace(",", "."));
    return value > 0 && value <= 5000 ? value : null;
  }
  const grams = text.match(/(?<!میلی\s)(?<!m)(\d+(?:[.,]\d+)?)\s*(?:g\b|گرم)(?![\u0600-\u06FF])/i);
  if (!grams) return null;
  const value = Number(grams[1].replace(",", "."));
  if (!(value > 0) || value > 5) return null;
  return Math.round(value * 1000 * 1000) / 1000;
}

function parseConcentration(text: string): string | null {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*mg\s*\/\s*(\d+(?:[.,]\d+)?)\s*mL/i);
  if (match) return `${match[1].replace(",", ".")} mg/${match[2].replace(",", ".")} mL`;
  const prose = text.match(/(\d+(?:[.,]\d+)?)\s*میلی\s*گرم(?:\s*در|\s*\/)\s*(\d+(?:[.,]\d+)?)\s*میلی\s*لیتر/);
  if (prose) return `${prose[1].replace(",", ".")} mg/${prose[2].replace(",", ".")} mL`;
  return null;
}

function parsePercent(text: string): string | null {
  const withoutCoat = text.replace(/(?:weight gain|افزایش وزن(?: روکش)?|روکش)\s*[:=]?\s*\d+(?:[.,]\d+)?\s*(?:%|درصد)/gi, " ");
  const match = withoutCoat.match(/(\d+(?:[.,]\d+)?)\s*(?:%|درصد)/);
  if (!match) return null;
  return `${match[1].replace(",", ".")}%`;
}

const TARGET =
  /(?:وزن\s*هدف|target(?:\s+(?:tablet|unit))?\s+weight|brand(?:\s+unit)?\s+weight)(?:\s+(?:را|روی|برابر|حدود|of|about)){0,3}\s*[:=]?\s*(\d+(?:[.,]\d+)?)(?:\s*(mg\b|میلی\s*گرم|g\b|گرم))?/i;

/** Stated target unit weight, in mg. For a film-coated tablet this is the coated weight. */
export function parseTargetWeight(text: string): number | null {
  const match = TARGET.exec(text);
  if (!match) return null;
  let value = Number(match[1].replace(",", "."));
  const unit = match[2] ?? "";
  if (/^(?:g|گرم)$/i.test(unit)) {
    if (!(value > 0) || value > 5) return null;
    value = Math.round(value * 1000 * 1000) / 1000;
  }
  if (!(value >= 40) || value > 2000) return null;
  return value;
}

function withoutTarget(text: string): string {
  return text.replace(TARGET, " ");
}

function parseUnits(text: string): number | null {
  const match = text.match(/(?:batch(?:\s*size)?|بچ(?:\s*سایز)?)\s*[:=]?\s*(\d[\d,\s]{2,})|(\d[\d,\s]{2,})\s*(?:units|عدد|واحد)/i);
  const raw = match?.[1] || match?.[2];
  if (!raw) return null;
  const value = Number(raw.replace(/[\s,]/g, ""));
  if (!Number.isFinite(value) || value < 10 || value > 10_000_000) return null;
  return Math.round(value);
}

/** Pack size for a cream, ointment or gel, in g; dose or bottle for an oral liquid, in mL. */
export function parsePackSize(text: string, form: OtherForm): { amount: number; label: string } | null {
  const liquid = form === "solution" || form === "suspension";
  if (liquid) {
    const ml = text.match(/(\d+(?:[.,]\d+)?)\s*(?:mL|میلی\s*لیتر)/i);
    if (!ml) return null;
    const amount = Number(ml[1].replace(",", "."));
    if (!(amount >= 1) || amount > 1000) return null;
    return { amount, label: `${amount} mL` };
  }
  const grams = text.match(/(\d+(?:[.,]\d+)?)\s*(?:g\b|گرم)(?![\u0600-\u06FF])/i);
  if (!grams) return null;
  const amount = Number(grams[1].replace(",", "."));
  if (!(amount >= 1) || amount > 1000) return null;
  return { amount, label: `${amount} g` };
}

function parseBatchMass(text: string, form: OtherForm): number | null {
  const liquid = form === "solution" || form === "suspension";
  const match = liquid
    ? text.match(/(?:batch(?:\s*size)?|بچ(?:\s*سایز)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:L\b|لیتر)/i)
    : text.match(/(?:batch(?:\s*size)?|بچ(?:\s*سایز)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:kg\b|کیلوگرم)/i);
  if (!match) return null;
  const value = Number(match[1].replace(",", "."));
  if (!(value > 0) || value > 10_000) return null;
  return value;
}

function parseOverage(text: string): number | undefined {
  const match = text.match(/(?:overage|اورج)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  if (!match) return undefined;
  const value = Number(match[1].replace(",", "."));
  return value >= 0 && value <= 20 ? value : undefined;
}

function parseCoat(text: string): number | null {
  const match = text.match(
    /(?:weight gain|افزایش وزن(?: روکش)?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:%|درصد)|(\d+(?:[.,]\d+)?)\s*(?:%|درصد)\s*(?:weight gain|افزایش وزن روکش)/i,
  );
  if (!match) return null;
  const value = Number((match[1] || match[2]).replace(",", "."));
  return value > 0 && value <= 12 ? value : null;
}

function parseFlags(text: string, bcs: string): Flags {
  const flags: Flags = { ...noFlags };
  const hit = (re: RegExp) => re.test(text);
  flags.poorFlow = hit(/poor flow|cohesive|جریان ضعیف/i);
  flags.moisture = hit(/moisture-sensitive|حساس به رطوبت/i);
  flags.heat = hit(/heat-sensitive|حساس به حرارت/i);
  flags.amine = hit(/primary amine|secondary amine|داروی آمینی|آمین نوع/i);
  flags.oxidizable = hit(/oxidiz|oxidation-prone|مستعد اکسید/i);
  flags.hydrolysable = hit(/hydrolys|هیدرولیز/i);
  flags.acidic = hit(/carboxylic acid|داروی اسیدی|acidic drug/i);
  flags.cationic = hit(/cationic|کاتیونی/i);
  flags.lowMelting = hit(/low melting|نقطه ذوب پایین/i);
  flags.bitter = hit(/\bbitter\b|تلخ/i);
  flags.hygroscopic = hit(/hygroscopic|هیگروسکوپ/i);
  const poor = hit(/poorly soluble|bcs\s*(?:ii|iv|2|4)\b|کم\s*محلول/i);
  const soluble = hit(/highly soluble|bcs\s*(?:i|iii|1|3)\b|بسیار محلول/i);
  flags.poorlySoluble = poor || ((bcs === "2" || bcs === "4") && !soluble);
  return flags;
}

export function matchApi(text: string, apis: readonly ApiRecord[]): ApiRecord | null {
  const hay = normalizeAi(text);
  let best: { api: ApiRecord; len: number; index: number } | null = null;
  for (const api of apis) {
    const aliases = [api.name, ...(api.synonyms ?? "").split(",")];
    for (const alias of aliases) {
      for (const needle of nameBases(alias)) {
        const index = phraseIndex(hay, needle);
        if (index < 0) continue;
        if (!best || needle.length > best.len || (needle.length === best.len && index < best.index)) {
          best = { api, len: needle.length, index };
        }
      }
    }
  }
  return best?.api ?? null;
}

const NOUN = /فرمول|formula|formulation|فرمولاسیون|دستور\s*ساخت|starting composition|unit formula/i;
const ASK = /بساز|بدهید|بده|پیشنهاد|طراحی کنید|طراحی کن|بنویسید|بنویس|تهیه کنید|تهیه کن|می‌خواهم|می خواهم|لازم دارم|design|propose|suggest|give me|prepare|draft|build me|need a/i;
const WHY = /^(?:\s)*(?:چرا|چگونه|چطور|تفاوت|مقایسه|علت)|^\s*why\b|^\s*how (?:does|do|is)|^\s*what is the (?:effect|role|reason)/i;
const FOLLOW = /همین|همان|هم بساز|هم بده|همین را|همین دارو|same api|instead/i;
const ASSUME = /با همین فرض|همین فرض را|ادامه با فرض|continue with (?:this|the) assumption|accept the (?:high[- ]load|assumption)/i;

function stripQuantities(text: string): string {
  return withoutTarget(text)
    .replace(/(?:batch(?:\s*size)?|بچ(?:\s*سایز)?|اندازه\s*بچ)\s*[:=]?\s*\d[\d,\s]*/gi, " ")
    .replace(/\d[\d,\s]{2,}\s*(?:units|عدد|واحد)/gi, " ")
    .replace(/(?:weight gain|افزایش وزن(?:\s*روکش)?)\s*[:=]?\s*\d+(?:[.,]\d+)?\s*(?:%|درصد)/gi, " ")
    .replace(/\d+(?:[.,]\d+)?\s*(?:mg\b|میلی\s*گرم|g\b|گرم|%|درصد|mL|میلی\s*لیتر)/gi, " ");
}

/** One remaining number on an oral-solid request, taken as mg when no unit was written. */
function parseBareMg(text: string): number | null {
  const rest = stripQuantities(text);
  const nums = [...rest.matchAll(/(?<![\d.])(\d+(?:[.,]\d+)?)(?![\d])/g)]
    .map((match) => Number(match[1].replace(",", ".")))
    .filter((value) => value >= 1 && value <= 2000);
  if (nums.length !== 1) return null;
  return nums[0];
}

function hasStrength(text: string, form: FormKind | null): boolean {
  const cleaned = withoutTarget(text);
  if (parseMg(cleaned) != null || parseConcentration(cleaned) != null || parsePercent(cleaned) != null) return true;
  return (form == null || (form != null && ORAL.has(form))) && parseBareMg(cleaned) != null;
}

export function wantsFormula(text: string): boolean {
  if (!text.trim() || isContinuation(text)) return false;
  if (WHY.test(text) && !ASK.test(text)) return false;
  const form = detectForm(text);
  const folded = fold(text);
  const strength = hasStrength(folded, form);
  if (NOUN.test(text) && ASK.test(text)) return true;
  if (NOUN.test(text) && form && strength) return true;
  if (ASK.test(text) && form && strength) return true;
  return false;
}

function isFormulaAddon(text: string): boolean {
  if (!text.trim() || isContinuation(text) || wantsFormula(text)) return false;
  const folded = fold(text);
  return parseTargetWeight(folded) != null || parseUnits(folded) != null || parseCoat(folded) != null || ASSUME.test(text);
}

function strengthLabel(text: string, form: FormKind | null): { label: string; mg: number | null } | null {
  const cleaned = withoutTarget(text);
  const mg = parseMg(cleaned);
  if (mg != null && (form == null || ORAL.has(form) || !parseConcentration(cleaned))) return { label: `${mg} mg`, mg };
  const concentration = parseConcentration(cleaned);
  if (concentration && form && !ORAL.has(form)) return { label: concentration, mg: null };
  const percent = parsePercent(cleaned);
  if (percent && form && !ORAL.has(form)) return { label: percent, mg: null };
  if (mg != null) return { label: `${mg} mg`, mg };
  if (form == null || ORAL.has(form)) {
    const bare = parseBareMg(cleaned);
    if (bare != null) return { label: `${bare} mg`, mg: bare };
  }
  return null;
}

function enoughStrength(form: FormKind | null, found: { mg: number | null } | null): boolean {
  if (!found) return false;
  if (form && ORAL.has(form)) return found.mg != null;
  return true;
}

function templateFor(form: OtherForm, templates: readonly TemplateRecord[]): TemplateRecord | null {
  if (form === "injection" || form === "other") return null;
  const re = TEMPLATE_NAME[form];
  return templates.find((template) => re.test(template.name.en)) ?? null;
}

function readOne(text: string, deps: FormulaDeps, earlier: string, acceptHighLoad: boolean): FormulaRead {
  const folded = fold(text);
  const earlierFolded = earlier ? fold(earlier) : "";
  const wide = fold(`${earlier}\n${text}`);
  const form = detectForm(folded) ?? (earlierFolded ? detectForm(earlierFolded) : null);
  const api = matchApi(text, deps.apis) ?? (earlier ? matchApi(earlier, deps.apis) : null);
  const ownStrength = strengthLabel(folded, form);
  const strength = ownStrength ?? (earlierFolded ? strengthLabel(earlierFolded, form) : null);
  const missing: ("api" | "strength" | "form")[] = [];
  if (!api) missing.push("api");
  if (!enoughStrength(form, strength)) missing.push("strength");
  if (!form) missing.push("form");
  if (missing.length) return { kind: "ask", missing };
  if (!api || !form || !strength) return { kind: "ask", missing: ["api", "strength", "form"] };

  if (!ORAL.has(form)) {
    const template = templateFor(form as OtherForm, deps.templates);
    if (!template) return { kind: "unsupported", api: api.name, formLabel: form, strengthLabel: strength.label };
    const other = form as OtherForm;
    const pack = parsePackSize(folded, other) ?? (earlierFolded ? parsePackSize(earlierFolded, other) : null);
    const liquid = other === "solution" || other === "suspension";
    const unitAmount = pack?.amount ?? 100;
    const unitLabel = pack?.label ?? (liquid ? "100 mL" : "100 g");
    const batchMass = parseBatchMass(folded, other) ?? (earlierFolded ? parseBatchMass(earlierFolded, other) : null);
    const unitsAsked = parseUnits(folded) ?? (earlierFolded ? parseUnits(earlierFolded) : null);
    const unitsFromMass = batchMass != null ? Math.max(1, Math.round((batchMass * 1000) / unitAmount)) : null;
    const units = unitsAsked ?? unitsFromMass ?? 100;
    return {
      kind: "template",
      api: api.name,
      form: other,
      strengthLabel: strength.label,
      template,
      unitAmount,
      unitLabel,
      assumedUnit: pack == null,
      units,
      assumedUnits: unitsAsked == null && unitsFromMass == null,
    };
  }

  const oral = form as OralForm;
  const routeAsked = /direct compression|پرس مستقیم|فشرده\s*سازی مستقیم/i.test(wide)
    ? "dc"
    : /wet granulation|گرانول(?:ا|ه‌|ه)\s*سازی مرطوب|گرانولاسیون مرطوب/i.test(wide)
      ? "wg"
      : /dry granulation|roller compaction|گرانولاسیون خشک|گرانول(?:ا|ه‌|ه)\s*سازی خشک/i.test(wide)
        ? "dg"
        : null;
  const flags = parseFlags(wide, api.bcs ?? "");
  const unitsAsked = parseUnits(folded) ?? (earlierFolded ? parseUnits(earlierFolded) : null);
  const units = unitsAsked ?? 100_000;
  const coatAsked = oral === "fc" ? (parseCoat(folded) ?? (earlierFolded ? parseCoat(earlierFolded) : null)) : null;
  const coatGain = oral === "fc" ? (coatAsked ?? 3) : null;
  const target = parseTargetWeight(folded) ?? (earlierFolded ? parseTargetWeight(earlierFolded) : null);
  const soluble = (api.bcs === "1" || api.bcs === "3") && !flags.poorlySoluble;
  const preview: Input = {
    form: oral,
    strength: strength.mg ?? 0,
    saltFactor: 1,
    assay: 100,
    water: 0,
    overage: parseOverage(wide) ?? 0,
    brandWeight: target,
    flags,
    components: [],
    units,
    density: oral === "cap" ? 0.6 : undefined,
    coatGain: coatGain ?? undefined,
    route: routeAsked,
  };
  const route: Route = routeAsked ?? rankRoutes(preview)[0].route;
  const components = suggestComponents(oral, route, flags).map((component, index) => ({ ...component, id: `c${index}` }));
  const input: Input = { ...preview, route, components };
  const result = advise(input, deps.catalogue);
  const plan = buildPlan({ ...input, soluble }, result);
  const highLoad = oral !== "cap" && target == null && result.apiPct > HIGH_LOAD_PCT;
  if (highLoad && !acceptHighLoad) {
    return {
      kind: "confirm-load",
      api: api.name,
      form: oral,
      strengthLabel: strength.label,
      loadPct: Math.round(result.apiPct * 100) / 100,
      coreMg: result.coreWeight,
    };
  }
  return {
    kind: "engine",
    api: api.name,
    bcs: api.bcs ?? "",
    form: oral,
    strengthMg: strength.mg ?? 0,
    strengthLabel: strength.label,
    units,
    assumedUnits: unitsAsked == null,
    coatGain,
    assumedCoat: oral === "fc" && coatAsked == null,
    targetMg: target,
    assumedHighLoad: highLoad && acceptHighLoad,
    flags,
    input,
    result,
    plan,
  };
}

/** Reads the latest question, and earlier turns only for a field the latest question does not state. */
export function readFormula(messages: HistoryMessage[], deps: FormulaDeps): FormulaRead {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1]?.content ?? "";
  if (!latest.trim()) return { kind: "none" };
  const earlier = users
    .slice(0, -1)
    .map((message) => message.content)
    .join("\n");
  const follow = FOLLOW.test(latest);
  const assume = ASSUME.test(latest);
  const earlierWants = wantsFormula(earlier);
  if (!wantsFormula(latest) && !(follow && wantsFormula(`${earlier}\n${latest}`)) && !(isFormulaAddon(latest) && earlierWants)) return { kind: "none" };
  const folded = fold(latest);
  const formNow = detectForm(folded);
  const selfContained = Boolean(matchApi(latest, deps.apis) && formNow && enoughStrength(formNow, strengthLabel(folded, formNow)));
  return readOne(latest, deps, selfContained && !follow && !assume ? "" : earlier, assume && earlierWants);
}
