import {
  advisorCatalogue,
  advisorCopy,
  cqaLabels,
  findingText,
  formLabels,
  levelLabels,
  riskWhy,
  roleLabels,
  routeLabels,
  routeNotes,
  specText,
} from "@/content/formulation-advisor";
import { planParams, planSteps } from "@/content/formulation-plan";
import { formulation } from "@/data";
import rawMaterials from "@/data/raw-materials.json";
import type { Bi } from "@/i18n/bi";
import type { Note, Role, Route } from "@/lib/formulation-advisor";
import { readFormula, type ApiRecord, type ConfirmLoad, type EngineFormula, type FormulaRead, type TemplateFormula } from "./formula-engine.ts";
import { formulaCsv, formulaHtml, formulaPlain, type FormulaDocument } from "./formula-report.ts";
import type { FormulaCard, HistoryMessage } from "./types.ts";

/**
 * Site wiring for a formula question. The engine numbers are formatted, not recomputed.
 * The downloadable report is Persian. The chat table follows the language of the question.
 */

type Locale = "fa" | "en";

const fixed = (value: number, digits: number) => (Number.isFinite(value) ? value.toFixed(digits) : "");

const say = (map: Record<string, Bi>, note: Note, locale: Locale) => {
  const template = map[note.code]?.[locale];
  if (!template) return "";
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (note.values?.[key] != null ? String(note.values[key]) : ""));
};

const OTHER: Record<string, Bi> = {
  cream: { en: "Cream", fa: "کرم" },
  ointment: { en: "Ointment", fa: "پماد" },
  gel: { en: "Gel", fa: "ژل" },
  solution: { en: "Oral solution", fa: "محلول خوراکی" },
  suspension: { en: "Oral suspension", fa: "سوسپانسیون خوراکی" },
  injection: { en: "Injection", fa: "شکل تزریقی" },
  other: { en: "This dosage form", fa: "این شکل دارویی" },
};

const ASK_BIT: Record<"api" | "strength" | "form", Bi> = {
  api: { en: "the API name", fa: "نام ماده مؤثره (API)" },
  strength: { en: "the strength of each unit in mg", fa: "قدرت دارویی هر واحد بر حسب mg" },
  form: {
    en: "the dosage form (immediate-release, film-coated, chewable or ODT tablet, hard capsule, cream, ointment, gel, oral solution or oral suspension)",
    fa: "شکل دارویی (قرص Immediate-release، Film-coated، Chewable یا ODT، کپسول سخت، کرم، پماد، ژل، محلول خوراکی یا سوسپانسیون خوراکی)",
  },
};

function askAnswer(missing: ("api" | "strength" | "form")[], locale: Locale): string {
  const bits = missing.map((key) => ASK_BIT[key][locale]);
  if (locale === "en") {
    return `A starting formula needs ${bits.join(", ")}. Example: an Ibuprofen film-coated tablet at 400 mg. The formulation engine covers immediate-release, film-coated, chewable and ODT tablets, and hard capsules.`;
  }
  return `برای تهیه فرمول شروع، ${bits.join("، ")} لازم است. نمونه: قرص Film-coated از Ibuprofen با قدرت 400 mg. موتور فرمولاسیون هوشمند قرص Immediate-release، Film-coated، Chewable و ODT و کپسول سخت را پوشش می‌دهد.`;
}

function formName(form: string, locale: Locale): string {
  if (form in formLabels) return formLabels[form as keyof typeof formLabels][locale];
  return OTHER[form]?.[locale] ?? form;
}

function routeName(route: Route, locale: Locale): string {
  return routeLabels[route][locale];
}

function columns(locale: Locale, withMass: boolean): string[] {
  const component = locale === "fa" ? "جزء" : "Component";
  const role = "Function";
  if (!withMass) return [component, role, "% w/w"];
  return [component, role, "% w/w", "mg / unit", "kg / batch"];
}

function engineDocument(formula: EngineFormula, locale: Locale): FormulaDocument {
  const { result } = formula;
  const rows = result.rows.map((row, index) => {
    const kg = result.batch.rows[index]?.kg ?? row.kg;
    const name = row.role === "api" ? formula.api : row.name;
    const role = row.role === "api" ? "API" : roleLabels[row.role as Role][locale];
    return [name, role, fixed(row.pct, 2), fixed(row.mg, 2), fixed(kg, 3)];
  });
  const inputs: { label: string; value: string }[] = [
    { label: "API", value: formula.api },
    { label: locale === "fa" ? "قدرت دارویی" : "Strength", value: formula.strengthLabel },
    { label: locale === "fa" ? "شکل دارویی" : "Dosage form", value: formName(formula.form, locale) },
    { label: locale === "fa" ? "روش ساخت" : "Manufacturing route", value: routeName(result.route, locale) },
    {
      label: "Batch size",
      value: formula.assumedUnits
        ? locale === "fa"
          ? `${formula.units} units (مقدار فرض‌شده)`
          : `${formula.units} units (assumed)`
        : `${formula.units} units`,
    },
  ];
  if (formula.bcs === "2" || formula.bcs === "4") {
    inputs.push({
      label: "BCS",
      value: locale === "fa" ? `کلاس ${formula.bcs} در بانک سایت؛ پرچم کم‌محلول اعمال شد` : `Class ${formula.bcs} on this site; poorly soluble flag applied`,
    });
  }
  if (formula.targetMg != null) {
    inputs.push({
      label: locale === "fa" ? "وزن هدف واحد" : "Target unit weight",
      value:
        formula.form === "fc"
          ? `${formula.targetMg} mg (${locale === "fa" ? "وزن قرص Film-coated؛ هسته از این وزن و Film-coat weight gain حساب می‌شود" : "coated tablet; core = target / (1 + film-coat weight gain)"})`
          : `${formula.targetMg} mg`,
    });
  }
  if (formula.assumedHighLoad) {
    inputs.push({
      label: locale === "fa" ? "وزن هدف واحد" : "Target unit weight",
      value:
        locale === "fa"
          ? "بیان نشده؛ Drug load بالا فقط با فرض صریح شما نگه داشته شد"
          : "Not stated; high drug load kept only because you accepted that assumption",
    });
  }
  if (formula.form === "fc" && formula.coatGain != null) {
    inputs.push({
      label: locale === "fa" ? "Film-coat weight gain" : "Film-coat weight gain",
      value: formula.assumedCoat
        ? locale === "fa"
          ? `${formula.coatGain}% (مقدار فرض‌شده)، ${fixed(result.coatMg, 2)} mg`
          : `${formula.coatGain}% (assumed), ${fixed(result.coatMg, 2)} mg`
        : `${formula.coatGain}%, ${fixed(result.coatMg, 2)} mg`,
    });
  }
  const findings = result.findings.map((finding) => say(findingText, finding, locale)).filter(Boolean);
  const chosen = result.routes.find((route) => route.route === result.route);
  const routeLines = [
    ...(chosen?.pros.map((note) => say(routeNotes, note, locale)) ?? []),
    ...(chosen?.cons.map((note) => say(routeNotes, note, locale)) ?? []),
  ].filter(Boolean);
  const steps = formula.plan.steps.map((step) => {
    const title = planSteps[step.code]?.title[locale] ?? "";
    const params = step.params.map((note) => say(planParams, note, locale)).filter(Boolean);
    return [title, ...params].filter(Boolean).join(" — ");
  });
  const riskLines = result.risks
    .filter((risk) => risk.level !== "low")
    .map((risk) => {
      const because = risk.why.map((note) => say(riskWhy, note, locale)).filter(Boolean);
      const label = cqaLabels[risk.cqa]?.[locale] ?? risk.cqa;
      return because.length ? `${label}: ${levelLabels[risk.level][locale]} — ${because.join("; ")}` : `${label}: ${levelLabels[risk.level][locale]}`;
    });
  const specs = result.specs.map((note) => say(specText, note, locale)).filter(Boolean);
  const assumption =
    formula.assumedHighLoad
      ? locale === "fa"
        ? " وزن هدف بیان نشده است و Drug load بالا فقط به درخواست شما، با برچسب فرض، نگه داشته شد."
        : " No target weight was stated, and the high drug load is kept only as the assumption you accepted."
      : "";
  const sourceNote =
    (locale === "fa"
      ? "این اعداد خروجی موتور فرمولاسیون هوشمند PharmaVault برای اشکال جامد خوراکی است. ترکیب روکش، جدا از وزن روکش، حساب نشده است."
      : "These figures are the PharmaVault formulation engine for an oral solid. The coat composition, apart from the coat weight, is not calculated.") + assumption;
  return {
    title: locale === "fa" ? "فرمول شروع — PharmaVault" : "Starting formula — PharmaVault",
    sourceNote,
    disclaimer: advisorCopy.disclaimer[locale],
    inputs,
    columns: columns(locale, true),
    rows,
    sections: [
      { heading: locale === "fa" ? "بررسی و سازگاری" : "Checks and compatibility", lines: findings },
      { heading: locale === "fa" ? "روش ساخت" : "Manufacturing route", lines: routeLines },
      { heading: locale === "fa" ? "مراحل ساخت" : "Manufacturing steps", lines: steps },
      { heading: locale === "fa" ? "ریسک" : "Risk", lines: riskLines },
      { heading: locale === "fa" ? "مشخصات شروع" : "Starting specifications", lines: specs },
    ],
  };
}

function templateDocument(formula: TemplateFormula, locale: Locale): FormulaDocument {
  const rows = formula.template.rows.map((row) => {
    const role = formulation.functions[row.fn]?.[locale] ?? row.fn;
    const name = row.material ?? formula.api;
    const pct = row.pct == null ? "q.s." : fixed(row.pct, 2);
    return [name, role, pct];
  });
  const sourceNote =
    locale === "fa"
      ? "این درصدها از الگوی فرمولاسیون سایت کپی شده‌اند و خروجی موتور فرمولاسیون هوشمند نیستند. موتور فقط قرص Immediate-release، Film-coated، Chewable، ODT و کپسول سخت را حساب می‌کند."
      : "These percentages are copied from a site formulation template. They are not output of the formulation engine. The engine calculates only immediate-release, film-coated, chewable and ODT tablets, and hard capsules.";
  return {
    title: locale === "fa" ? "الگوی فرمولاسیون — PharmaVault" : "Formulation template — PharmaVault",
    sourceNote,
    disclaimer:
      locale === "fa"
        ? "درصدها نقطه شروع الگوی سایت هستند و برای قدرت درخواستی دوباره محاسبه نشده‌اند. پیش از تولید باید با آزمون آزمایشگاهی و منبع رسمی تأیید شوند."
        : "The percentages are the site template's starting point and were not recalculated for the requested strength. Confirm them with laboratory work and the official source before manufacturing.",
    inputs: [
      { label: "API", value: formula.api },
      { label: locale === "fa" ? "قدرت یا غلظت بیان‌شده" : "Stated strength", value: formula.strengthLabel },
      { label: locale === "fa" ? "شکل دارویی" : "Dosage form", value: formName(formula.form, locale) },
      { label: locale === "fa" ? "الگو" : "Template", value: formula.template.name[locale] },
    ],
    columns: columns(locale, false),
    rows,
    sections: [],
  };
}

function toCard(doc: FormulaDocument, source: "engine" | "template"): FormulaCard {
  const plain = formulaPlain(doc);
  return {
    source,
    sourceNote: doc.sourceNote,
    disclaimer: doc.disclaimer,
    inputs: doc.inputs,
    columns: doc.columns,
    rows: doc.rows,
    brief: plain,
    html: "",
    csv: formulaCsv(["section", ...doc.columns], doc.rows.map((row) => ["unit", ...row])),
  };
}

function withPersianFile(card: FormulaCard, persian: FormulaDocument): FormulaCard {
  const unit = persian.rows.map((row) => ["unit", ...row]);
  const dispensing =
    card.source === "engine"
      ? persian.rows.map((row) => ["dispensing", row[0] ?? "", row[1] ?? "", row[2] ?? "", row[3] ?? "", row[4] ?? ""])
      : [];
  return {
    ...card,
    html: formulaHtml(persian),
    csv: formulaCsv(["section", ...persian.columns], [...unit, ...dispensing]),
  };
}

export type PresentedFormula = { mode: "ask"; answer: string } | { mode: "explain"; prompt: string; card: FormulaCard | null };

const RULES = `Authoritative formulation block from PharmaVault. Explain it for a formulation scientist.
Do not recalculate, round differently, add a component, or replace any figure in this block.
This block is not a numbered knowledge-base passage. Do not cite it as [n].
Call the source what the block calls it: the formulation engine, or a site template that is not engine output.
Say that a generated formula is a development starting point and must be confirmed by laboratory trials, compatibility and stability studies, and the official monograph.
If the block says the high drug load is an explicit assumption, repeat that label and do not call it the preferred formula.
If the block states a target unit weight, keep that weight. Do not drop it and do not go back to the minimum core weight.
Repeat the interpreted inputs so the reader can confirm the API, the strength and the dosage form.
If the block says no quantitative formula is available, do not invent percentages or masses.`;

function explain(body: string): string {
  return `${RULES}\n\n${body}`;
}

let apisCache: ApiRecord[] | null = null;

function siteApis(): ApiRecord[] {
  if (apisCache) return apisCache;
  const items = (rawMaterials as { items?: ApiRecord[] }).items ?? [];
  apisCache = items.map((item) => ({ name: item.name, bcs: item.bcs, synonyms: item.synonyms }));
  return apisCache;
}

export function presentFormula(messages: HistoryMessage[], locale: Locale): PresentedFormula | null {
  const read = readFormula(messages, {
    apis: siteApis(),
    catalogue: advisorCatalogue,
    templates: formulation.templates,
  });
  return presentRead(read, locale);
}

function confirmAnswer(read: ConfirmLoad, locale: Locale): string {
  const form = formName(read.form, locale);
  const load = read.loadPct.toFixed(2);
  if (locale === "en") {
    return [
      `Without a stated target tablet weight, the formulation engine puts ${read.api} ${read.strengthLabel} (${form}) at a drug load of ${load}%, which is above about 70%. That high-load formula is not the final suggestion.`,
      "Give a target tablet weight in mg, for example: target weight 600 mg.",
      "To keep this high-load result only as a labelled assumption, reply: continue with this assumption.",
    ].join("\n\n");
  }
  return [
    `بدون وزن هدف قرص، موتور فرمولاسیون هوشمند برای ${read.api} با قدرت ${read.strengthLabel} (${form}) به Drug load برابر ${load}% می‌رسد. این مقدار بالاتر از حدود 70% است و پیشنهاد نهایی نیست.`,
    "وزن هدف قرص را بر حسب mg بگویید. نمونه: وزن هدف 600 mg.",
    "اگر می‌خواهید همین نتیجه فقط با برچسب فرض ادامه پیدا کند، بنویسید: با همین فرض ادامه بده.",
  ].join("\n\n");
}

export function presentRead(read: FormulaRead, locale: Locale): PresentedFormula | null {
  if (read.kind === "none") return null;
  if (read.kind === "ask") return { mode: "ask", answer: askAnswer(read.missing, locale) };
  if (read.kind === "confirm-load") return { mode: "ask", answer: confirmAnswer(read, locale) };
  if (read.kind === "unsupported") {
    const body = [
      "No quantitative formula is available.",
      `API: ${read.api}`,
      `Stated strength: ${read.strengthLabel}`,
      `Dosage form code: ${read.formLabel}`,
      "The formulation engine covers only immediate-release, film-coated, chewable and ODT tablets, and hard capsules.",
      "No formulation template on this site matches this dosage form.",
    ].join("\n");
    return { mode: "explain", prompt: explain(body), card: null };
  }
  if (read.kind === "template") {
    const doc = templateDocument(read, locale);
    const file = templateDocument(read, "fa");
    return { mode: "explain", prompt: explain(formulaPlain(doc)), card: withPersianFile(toCard(doc, "template"), file) };
  }
  const doc = engineDocument(read, locale);
  const file = engineDocument(read, "fa");
  return { mode: "explain", prompt: explain(formulaPlain(doc)), card: withPersianFile(toCard(doc, "engine"), file) };
}
