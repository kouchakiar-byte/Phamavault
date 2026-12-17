/**
 * The shape of one development project and the fixed checklists (lifecycle and CTD 3.2.P).
 * User text is stored as typed; the checklists themselves are not editable.
 */

import { daysBetween, pullKey, stabilitySchedule, type PullKind } from "./calc.ts";

export type { PullKind };

export const RAGS = ["green", "amber", "red"] as const;
export type Rag = (typeof RAGS)[number];
export const LEVELS = ["high", "mid", "low"] as const;
export type Level = (typeof LEVELS)[number];
export const COLS = ["todo", "doing", "done"] as const;
export type Col = (typeof COLS)[number];
export const CC_STATUSES = ["proposed", "assessing", "approved", "rejected", "done"] as const;
export type CcStatus = (typeof CC_STATUSES)[number];

export type L10n = { fa: string; en: string };
export type Stage = { fa: string; en: string; months: readonly [number, number]; items: readonly L10n[] };

export const STAGES: readonly Stage[] = [
  {
    fa: "پیش‌فرمولاسیون",
    en: "Pre-formulation",
    months: [0, 3],
    items: [
      { fa: "تعیین QTPP اولیه", en: "Initial QTPP" },
      { fa: "مشخصه‌یابی فیزیکوشیمیایی API (حلالیت، pKa، Polymorphism، اندازه ذره، Hygroscopicity)", en: "API physicochemical characterisation (solubility, pKa, polymorphism, particle size, hygroscopicity)" },
      { fa: "مطالعه سازگاری API با Excipientها", en: "API–excipient compatibility study" },
      { fa: "بررسی داده‌های پتنت و الزامات رگولاتوری", en: "Patent and regulatory review" },
      { fa: "ارزیابی ریسک اولیه کیفیت (ICH Q9)", en: "Initial quality risk assessment (ICH Q9)" },
    ],
  },
  {
    fa: "توسعه فرمولاسیون",
    en: "Formulation development",
    months: [3, 7],
    items: [
      { fa: "طراحی آزمایش‌ها (DoE) برای انتخاب Excipientها", en: "Design of experiments for excipient selection" },
      { fa: "تعیین CMAهای مرتبط", en: "Related critical material attributes" },
      { fa: "شناسایی CQAهای فرآورده", en: "Product critical quality attributes" },
      { fa: "آزمون‌های مقایسه‌ای با فرآورده مرجع (Dissolution profile)", en: "Comparative dissolution against the reference product" },
      { fa: "تأیید فرمولاسیون منتخب", en: "Confirmation of the selected formulation" },
    ],
  },
  {
    fa: "توسعه و بهینه‌سازی فرایند",
    en: "Process development",
    months: [7, 11],
    items: [
      { fa: "انتخاب روش ساخت (Wet granulation، Dry granulation یا Direct compression)", en: "Manufacturing route (wet granulation, dry granulation or direct compression)" },
      { fa: "شناسایی CPPها و تعیین Design Space", en: "CPPs and the design space" },
      { fa: "بهینه‌سازی پارامترهای فرایند با DoE", en: "Process optimisation by design of experiments" },
      { fa: "تدوین Control Strategy اولیه", en: "Initial control strategy" },
      { fa: "تولید بچ‌های آزمایشگاهی تأییدی", en: "Confirmatory laboratory batches" },
    ],
  },
  {
    fa: "افزایش مقیاس و انتقال فناوری",
    en: "Scale-up and tech transfer",
    months: [11, 14],
    items: [
      { fa: "پروتکل انتقال فناوری از R&D به تولید", en: "Technology-transfer protocol from R&D to production" },
      { fa: "تولید بچ Pilot", en: "Pilot batch" },
      { fa: "ارزیابی هم‌ارزی مقیاس‌ها", en: "Scale comparability" },
      { fa: "آموزش پرسنل تولید و QC", en: "Production and QC training" },
      { fa: "گزارش انتقال فناوری", en: "Technology-transfer report" },
    ],
  },
  {
    fa: "صحه‌گذاری فرایند",
    en: "Process validation",
    months: [14, 17],
    items: [
      { fa: "تأیید صلاحیت تجهیزات (IQ/OQ/PQ)", en: "Equipment qualification (IQ/OQ/PQ)" },
      { fa: "پروتکل Process Validation", en: "Process validation protocol" },
      { fa: "تولید بچ‌های صحه‌گذاری", en: "Validation batches" },
      { fa: "تحلیل آماری داده‌های فرایند (CPV)", en: "Statistical review of process data (CPV)" },
      { fa: "گزارش Process Validation", en: "Process validation report" },
    ],
  },
  {
    fa: "مطالعات پایداری",
    en: "Stability",
    months: [11, 18],
    items: [
      { fa: "پروتکل پایداری مطابق ICH Q1A(R2)", en: "Stability protocol per ICH Q1A(R2)" },
      { fa: "مطالعه Accelerated در 40 °C / 75% RH", en: "Accelerated study at 40 °C / 75% RH" },
      { fa: "مطالعه Long-term در 25 °C / 60% RH", en: "Long-term study at 25 °C / 60% RH" },
      { fa: "ارزیابی Shelf life", en: "Shelf-life evaluation" },
      { fa: "گزارش نهایی پایداری", en: "Final stability report" },
    ],
  },
  {
    fa: "تدوین پرونده CTD",
    en: "CTD dossier",
    months: [16, 19],
    items: [
      { fa: "تکمیل Module 3 (3.2.P)", en: "Module 3 (3.2.P) complete" },
      { fa: "بازبینی Quality Overall Summary (2.3)", en: "Quality Overall Summary (2.3) reviewed" },
      { fa: "تدوین Module 1 (مدارک اداری)", en: "Module 1 (administrative documents)" },
      { fa: "کنترل کیفیت نهایی پرونده", en: "Final dossier quality check" },
    ],
  },
  {
    fa: "ثبت",
    en: "Registration",
    months: [19, 20],
    items: [
      { fa: "ارسال پرونده به سازمان غذا و دارو", en: "Dossier submitted to the regulator" },
      { fa: "پاسخ به نواقص اعلام‌شده", en: "Deficiency responses" },
      { fa: "بازرسی GMP در صورت نیاز", en: "GMP inspection, if required" },
      { fa: "دریافت پروانه", en: "Marketing authorisation received" },
    ],
  },
];

export type DocSection = { code: string; fa: string; en: string; items: readonly L10n[] };

export const DOC_SECTIONS: readonly DocSection[] = [
  { code: "3.2.P.1", fa: "شرح و ترکیب فرآورده دارویی", en: "Description and Composition of the Drug Product", items: [
    { fa: "ترکیب کمی و کیفی بچ", en: "Qualitative and quantitative batch composition" },
    { fa: "شرح شکل دارویی", en: "Description of the dosage form" },
  ] },
  { code: "3.2.P.2", fa: "توسعه دارویی", en: "Pharmaceutical Development", items: [
    { fa: "اجزای فرآورده (API و Excipientها)", en: "Components of the drug product" },
    { fa: "فرمولاسیون و مطالعات توسعه", en: "Formulation development" },
    { fa: "توسعه فرایند ساخت", en: "Manufacturing process development" },
    { fa: "سیستم بسته‌بندی", en: "Container closure system" },
  ] },
  { code: "3.2.P.3", fa: "ساخت", en: "Manufacture", items: [
    { fa: "سازنده", en: "Manufacturer" },
    { fa: "فرمول بچ", en: "Batch formula" },
    { fa: "شرح فرایند ساخت و کنترل‌ها", en: "Description of manufacturing process and controls" },
    { fa: "کنترل مراحل بحرانی و میانی", en: "Controls of critical steps and intermediates" },
    { fa: "صحه‌گذاری فرایند", en: "Process validation" },
  ] },
  { code: "3.2.P.4", fa: "کنترل مواد جانبی", en: "Control of Excipients", items: [
    { fa: "مشخصات Excipientها", en: "Excipient specifications" },
    { fa: "روش‌های آزمون", en: "Analytical procedures" },
    { fa: "Excipientهای با منشأ انسانی یا حیوانی", en: "Excipients of human or animal origin" },
  ] },
  { code: "3.2.P.5", fa: "کنترل فرآورده دارویی", en: "Control of Drug Product", items: [
    { fa: "مشخصات فرآورده", en: "Specification" },
    { fa: "روش‌های آزمون", en: "Analytical procedures" },
    { fa: "صحه‌گذاری روش‌های آزمون", en: "Validation of analytical procedures" },
    { fa: "آنالیز بچ‌ها", en: "Batch analyses" },
    { fa: "تعیین مشخصات و توجیه آن", en: "Characterisation of impurities" },
  ] },
  { code: "3.2.P.6", fa: "استانداردها یا مواد مرجع", en: "Reference Standards or Materials", items: [
    { fa: "گواهی استانداردهای مرجع", en: "Reference-standard certificates" },
  ] },
  { code: "3.2.P.7", fa: "سیستم بسته‌بندی", en: "Container Closure System", items: [
    { fa: "مشخصات و آزمون‌های مواد بسته‌بندی", en: "Packaging material specifications and tests" },
  ] },
  { code: "3.2.P.8", fa: "پایداری", en: "Stability", items: [
    { fa: "خلاصه و نتیجه‌گیری پایداری", en: "Stability summary and conclusions" },
    { fa: "پروتکل پایداری پس از تأیید", en: "Post-approval stability protocol" },
    { fa: "داده‌های پایداری", en: "Stability data" },
  ] },
];

export const DEFAULT_MILESTONES: { month: number; fa: string; en: string }[] = [
  { month: 3, fa: "تأیید QTPP", en: "QTPP confirmed" },
  { month: 7, fa: "تأیید فرمولاسیون نهایی", en: "Final formulation confirmed" },
  { month: 14, fa: "پایان Scale-up و انتقال فناوری", en: "Scale-up and tech transfer complete" },
  { month: 17, fa: "پایان Process Validation", en: "Process validation complete" },
  { month: 20, fa: "ارسال پرونده CTD", en: "CTD dossier submitted" },
];

export type Ing = { name: string; fn: string; mg: string };
export type Trial = { id: string; date: string; note: string; ings: Ing[]; hardness: string; friability: string; disintegration: string; assay: string; diss: string };
export type Risk = { id: string; mode: string; effect: string; cause: string; s: number; o: number; d: number; action: string; owner: string };
export type Task = { id: string; title: string; who: string; due: string; tag: string; col: Col };
export type Change = { id: string; desc: string; reason: string; level: Level; impact: string; status: CcStatus; date: string };
export type QtppRow = { el: string; target: string; why: string };
export type CqaRow = { name: string; level: Level; note: string };
export type CppRow = { cpp: string; step: string; cqa: string };
export type F2Row = { t: string; r: string; x: string };

export type ProjectDoc = {
  name: string;
  form: string;
  kind: string;
  stage: number;
  owner: string;
  milestone: string;
  due: string;
  rag: Rag;
  start: string;
  span: number;
  milestones: { month: number; label: string }[];
  done: boolean[][];
  qtpp: QtppRow[];
  cqas: CqaRow[];
  cpps: CppRow[];
  risks: Risk[];
  rpnMid: number;
  rpnHigh: number;
  tasks: Task[];
  docsDone: boolean[][];
  stabCal: "jalali" | "gregorian";
  stabStart: string;
  stabLong: boolean;
  stabAcc: boolean;
  pulls: Record<string, boolean>;
  trials: Trial[];
  compare: string[];
  f2: F2Row[];
  apis: string[];
  excs: string[];
  compat: number[][];
  cnotes: Record<string, string>;
  changes: Change[];
};

export type ClientProject = {
  id: string;
  ownerId: string;
  shareSub: string | null;
  version: number;
  role: "owner" | "editor";
  doc: ProjectDoc;
};

const falses = (n: number) => Array.from({ length: n }, () => false);

export function emptyDone(): boolean[][] {
  return STAGES.map((s) => falses(s.items.length));
}

export function emptyDocs(): boolean[][] {
  return DOC_SECTIONS.map((s) => falses(s.items.length));
}

export function blankDoc(partial: Partial<Pick<ProjectDoc, "name" | "form" | "kind" | "owner">> = {}): ProjectDoc {
  return {
    name: partial.name ?? "",
    form: partial.form ?? "",
    kind: partial.kind ?? "",
    stage: 0,
    owner: partial.owner ?? "",
    milestone: "",
    due: "",
    rag: "green",
    start: "",
    span: 20,
    milestones: DEFAULT_MILESTONES.map((m) => ({ month: m.month, label: m.fa })),
    done: emptyDone(),
    qtpp: [],
    cqas: [],
    cpps: [],
    risks: [],
    rpnMid: 50,
    rpnHigh: 100,
    tasks: [],
    docsDone: emptyDocs(),
    stabCal: "jalali",
    stabStart: "",
    stabLong: true,
    stabAcc: true,
    pulls: {},
    trials: [],
    compare: [],
    f2: [
      { t: "", r: "", x: "" },
      { t: "", r: "", x: "" },
      { t: "", r: "", x: "" },
    ],
    apis: [],
    excs: [],
    compat: [],
    cnotes: {},
    changes: [],
  };
}

export function percentOf(flags: readonly boolean[]): number {
  if (!flags.length) return 0;
  return Math.round((flags.filter(Boolean).length / flags.length) * 100);
}

export function projectPercent(done: readonly (readonly boolean[])[]): number {
  const all = done.flat();
  return percentOf(all);
}

export function docsPercent(docsDone: readonly (readonly boolean[])[]): number {
  return percentOf(docsDone.flat());
}

export type DueKind = "milestone" | "pull" | "task";
export type DueItem = {
  date: string;
  kind: DueKind;
  title: string;
  projectId: string;
  days: number;
  pull?: PullKind;
  month?: number;
};

/** Deadlines in the next 30 days, including today: the next milestone, unticked pull points and open tasks. */
export function upcomingOf(projects: readonly { id: string; doc: ProjectDoc }[], today: string): DueItem[] {
  const out: DueItem[] = [];
  for (const p of projects) {
    const d = p.doc;
    if (d.due) {
      const days = daysBetween(today, d.due);
      if (days !== null && days >= 0 && days <= 30) out.push({ date: d.due, kind: "milestone", title: d.milestone || d.name, projectId: p.id, days });
    }
    for (const row of stabilitySchedule(d.stabStart, d.stabLong, d.stabAcc)) {
      if (d.pulls[pullKey(row.kind, row.month)]) continue;
      const days = daysBetween(today, row.date);
      if (days === null || days < 0 || days > 30) continue;
      out.push({ date: row.date, kind: "pull", title: "", projectId: p.id, days, pull: row.kind, month: row.month });
    }
    for (const task of d.tasks) {
      if (task.col === "done" || !task.due) continue;
      const days = daysBetween(today, task.due);
      if (days === null || days < 0 || days > 30) continue;
      out.push({ date: task.due, kind: "task", title: task.title, projectId: p.id, days });
    }
  }
  return out.sort((a, b) => a.days - b.days || a.title.localeCompare(b.title));
}

export function changeCounts(projects: readonly { doc: ProjectDoc }[]): Record<CcStatus, number> {
  const counts = { proposed: 0, assessing: 0, approved: 0, rejected: 0, done: 0 };
  for (const p of projects) for (const c of p.doc.changes) counts[c.status] += 1;
  return counts;
}
