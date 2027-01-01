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

function columns(locale: Locale, withMass: boolean, massUnit?: string): string[] {
  const component = locale === "fa" ? "جزء" : "Component";
  const role = "Function";
  if (!withMass) return [component, role, "% w/w"];
  if (massUnit) return [component, role, "% w/w", massUnit, locale === "fa" ? "مقدار بچ" : "Batch quantity"];
  return [component, role, "% w/w", "mg / unit", "kg / batch"];
}

const TEMPLATE_NOTES: Record<string, { ipc: Bi[]; stability: Bi[] }> = {
  cream: {
    ipc: [
      { en: "Heat the oil and water phases to the same temperature, typically 70–75 °C, then emulsify.", fa: "فاز روغن و فاز آب را به یک دما، معمولاً 70 تا 75 °C، برسانید و سپس Emulsify کنید." },
      { en: "IPC: appearance, pH of a 10% dispersion, and droplet uniformity after cooling.", fa: "IPC: ظاهر، pH دیسپرسیون 10%، و یکنواختی قطرات پس از سرد شدن." },
      { en: "Cool with continuous mixing so the emulsion does not break.", fa: "با اختلاط پیوسته سرد کنید تا امولسیون نشکند." },
    ],
    stability: [
      { en: "Confirm preservative efficacy, pH and assay on stability samples. Storage conditions follow ICH Q1A and must be checked in the official text.", fa: "اثربخشی Preservative، pH و Assay را روی نمونه‌های پایداری تأیید کنید. شرایط نگهداری مطابق ICH Q1A است و باید در متن رسمی بررسی شود." },
      { en: "These percentages are a site template, not a registered formula.", fa: "این درصدها الگوی سایت هستند و فرمول ثبت‌شده نیستند." },
    ],
  },
  ointment: {
    ipc: [
      { en: "Levigate the API with a portion of the base, then dilute into the remaining base.", fa: "API را با بخشی از پایه Levigate کنید و سپس در باقی پایه رقیق کنید." },
      { en: "IPC: appearance, homogeneity and assay of the bulk ointment.", fa: "IPC: ظاهر، یکنواختی و Assay پماد بالک." },
    ],
    stability: [
      { en: "Watch for bleeding, graininess and assay drift. ICH Q1A storage must be confirmed in the official guideline.", fa: "جدا شدن روغن، زبری و تغییر Assay را پایش کنید. شرایط ICH Q1A باید در راهنمای رسمی تأیید شود." },
    ],
  },
  gel: {
    ipc: [
      { en: "Disperse Carbomer without lumps, then neutralise to about pH 6–7.", fa: "Carbomer را بدون کلوخه پخش کنید و سپس تا حدود pH 6 تا 7 خنثی کنید." },
      { en: "IPC: pH, viscosity and appearance of the finished gel.", fa: "IPC: pH، گرانروی و ظاهر ژل نهایی." },
    ],
    stability: [
      { en: "Carbomer gels can lose viscosity if pH drifts. Confirm assay, pH and viscosity on stability. ICH Q1A storage must be checked in the official text.", fa: "اگر pH جابه‌جا شود گرانروی ژل Carbomer ممکن است کم شود. Assay، pH و گرانروی را در پایداری تأیید کنید. شرایط ICH Q1A باید در متن رسمی بررسی شود." },
    ],
  },
  solution: {
    ipc: [
      { en: "Dissolve the API fully before adding flavour. Filter if the process requires a clear solution.", fa: "API را پیش از افزودن Flavour کاملاً حل کنید. اگر فرایند محلول شفاف بخواهد، صاف کنید." },
      { en: "IPC: appearance, pH, assay and fill volume.", fa: "IPC: ظاهر، pH، Assay و حجم پر کردن." },
    ],
    stability: [
      { en: "Confirm preservative efficacy, assay and pH. ICH Q1A storage and any in-use period must be checked in the official sources.", fa: "اثربخشی Preservative، Assay و pH را تأیید کنید. شرایط ICH Q1A و دوره مصرف پس از باز شدن باید در منابع رسمی بررسی شود." },
    ],
  },
  suspension: {
    ipc: [
      { en: "Wet the API with the wetting agent before adding the suspending vehicle.", fa: "API را پیش از افزودن Vehicle معلق‌کننده با Wetting agent خیس کنید." },
      { en: "IPC: appearance, pH, assay, resuspendability and fill volume.", fa: "IPC: ظاهر، pH، Assay، قابلیت پخش مجدد و حجم پر کردن." },
    ],
    stability: [
      { en: "Watch sedimentation and redispersion. Confirm assay and preservative efficacy. ICH Q1A storage must be checked in the official text.", fa: "ته‌نشینی و پخش مجدد را پایش کنید. Assay و اثربخشی Preservative را تأیید کنید. شرایط ICH Q1A باید در متن رسمی بررسی شود." },
    ],
  },
};

function engineDocument(formula: EngineFormula, locale: Locale): FormulaDocument {
  const { result } = formula;
  const rows = result.rows.map((row, index) => {
    const kg = result.batch.reconciled ? result.batch.rows[index]?.kg : undefined;
    const name = row.role === "api" ? formula.api : row.name;
    const role = row.role === "api" ? "API" : roleLabels[row.role as Role][locale];
    return [name, role, fixed(row.pct, 2), fixed(row.mg, 2), kg == null ? "" : fixed(kg, 3)];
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
  if (!result.batch.reconciled) findings.unshift(advisorCopy.batchBlocked[locale]);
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
    disclaimer: result.batch.reconciled ? advisorCopy.disclaimer[locale] : advisorCopy.batchBlocked[locale] + " " + advisorCopy.disclaimer[locale],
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

function statedPercent(label: string): number | null {
  const match = /^(\d+(?:\.\d+)?)%$/.exec(label.trim());
  if (!match) return null;
  const value = Number(match[1]);
  return value > 0 && value <= 50 ? value : null;
}

function templateDocument(formula: TemplateFormula, locale: Locale): FormulaDocument {
  const liquid = formula.form === "solution" || formula.form === "suspension";
  const massUnit = liquid ? `${formula.unitLabel} dose` : `${formula.unitLabel} pack`;
  const askedPct = statedPercent(formula.strengthLabel);
  const scaled = formula.template.rows.map((row) => {
    if (row.fn === "api" && askedPct != null) return { ...row, pct: askedPct };
    return row;
  });
  const known = scaled.reduce((sum, row) => sum + (row.pct ?? 0), 0);
  const rows = scaled.map((row) => {
    const role = formulation.functions[row.fn]?.[locale] ?? row.fn;
    const name = row.material ?? formula.api;
    const pctValue = row.pct == null ? Math.max(0, 100 - known) : row.pct;
    const pct = row.pct == null ? `${fixed(pctValue, 2)} (q.s.)` : fixed(pctValue, 2);
    const perUnit = (pctValue / 100) * formula.unitAmount;
    const batch = perUnit * formula.units;
    const perUnitLabel = liquid ? `${fixed(perUnit, 3)} mL*` : `${fixed(perUnit, 3)} g`;
    const batchLabel = liquid ? `${fixed(batch / 1000, 3)} L*` : `${fixed(batch / 1000, 3)} kg`;
    return [name, role, pct, perUnitLabel, batchLabel];
  });
  const notes = TEMPLATE_NOTES[formula.form];
  const sourceNote =
    locale === "fa"
      ? "این درصدها از الگوی فرمولاسیون سایت آمده‌اند و خروجی موتور فرمولاسیون هوشمند نیستند. جرم هر واحد و مقدار بچ از همان درصد و اندازه بسته‌بندی حساب شده است. موتور فقط قرص Immediate-release، Film-coated، Chewable، ODT و کپسول سخت را حساب می‌کند."
      : "These percentages come from a site formulation template. They are not output of the formulation engine. The mass per unit and the batch quantity are scaled from those percentages and the pack size. The engine calculates only immediate-release, film-coated, chewable and ODT tablets, and hard capsules.";
  const densityNote = liquid
    ? locale === "fa"
      ? "برای مایع، تبدیل % w/w به حجم با فرض چگالی 1 g/mL انجام شده و با ستاره مشخص است. چگالی واقعی باید اندازه‌گیری شود."
      : "For a liquid, % w/w was converted to volume by assuming a density of 1 g/mL, marked with an asterisk. The real density must be measured."
    : "";
  return {
    title: locale === "fa" ? "الگوی فرمولاسیون — PharmaVault" : "Formulation template — PharmaVault",
    sourceNote: [sourceNote, densityNote].filter(Boolean).join(" "),
    disclaimer:
      locale === "fa"
        ? "درصدها نقطه شروع الگوی سایت هستند. اگر قدرت به صورت درصد بیان شده باشد، ردیف API با همان درصد تنظیم شده و Vehicle باقی‌مانده تا 100% است. پیش از تولید باید با آزمون آزمایشگاهی و منبع رسمی تأیید شوند."
        : "The percentages are the site template's starting point. When the strength is stated as a percent, the API row is set to that percent and the vehicle is the remainder to 100%. Confirm them with laboratory work and the official source before manufacturing.",
    inputs: [
      { label: "API", value: formula.api },
      { label: locale === "fa" ? "قدرت یا غلظت بیان‌شده" : "Stated strength", value: formula.strengthLabel },
      { label: locale === "fa" ? "شکل دارویی" : "Dosage form", value: formName(formula.form, locale) },
      { label: locale === "fa" ? "الگو" : "Template", value: formula.template.name[locale] },
      {
        label: locale === "fa" ? "اندازه واحد" : "Unit size",
        value: formula.assumedUnit
          ? locale === "fa"
            ? `${formula.unitLabel} (مقدار فرض‌شده)`
            : `${formula.unitLabel} (assumed)`
          : formula.unitLabel,
      },
      {
        label: "Batch size",
        value: formula.assumedUnits
          ? locale === "fa"
            ? `${formula.units} units (مقدار فرض‌شده)`
            : `${formula.units} units (assumed)`
          : `${formula.units} units`,
      },
    ],
    columns: columns(locale, true, massUnit),
    rows,
    sections: [
      { heading: locale === "fa" ? "پارامترهای فرایند و IPC" : "Process parameters and IPCs", lines: (notes?.ipc ?? []).map((line) => line[locale]) },
      { heading: locale === "fa" ? "پایداری و نکات رگولاتوری" : "Stability and regulatory notes", lines: (notes?.stability ?? []).map((line) => line[locale]) },
    ],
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

function withPersianFile(card: FormulaCard, persian: FormulaDocument, dispensingAllowed = true): FormulaCard {
  const unit = persian.rows.map((row) => ["unit", ...row]);
  const dispensing = dispensingAllowed ? persian.rows.map((row) => ["dispensing", row[0] ?? "", row[1] ?? "", row[2] ?? "", row[3] ?? "", row[4] ?? ""]) : [];
  const warning = dispensingAllowed ? [] : [["warning", advisorCopy.batchBlocked.fa, "", "", "", ""]];
  return {
    ...card,
    html: formulaHtml(persian),
    csv: formulaCsv(["section", ...persian.columns], [...warning, ...unit, ...dispensing]),
  };
}

export type PresentedFormula = { mode: "ask"; answer: string } | { mode: "explain"; prompt: string; card: FormulaCard | null };

const RULES = `Authoritative formulation block from PharmaVault. Explain it for a formulation scientist.
Do not recalculate, round differently, add a component, or replace any figure in this block.
If dispensing is marked unreconciled, do not derive or supply corrected dispensing masses or suggest weighing; explain the blocker and keep only the nominal starting quantities.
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
  return { mode: "explain", prompt: explain(formulaPlain(doc)), card: withPersianFile(toCard(doc, "engine"), file, read.result.batch.reconciled) };
}
