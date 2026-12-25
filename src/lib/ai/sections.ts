/** Knowledge Center section names used on citations. */

export type SectionName = { fa: string; en: string };

export const SECTIONS = {
  handbook: { fa: "هندبوک‌ها", en: "Handbooks" },
  sop: { fa: "دستورالعمل‌ها (SOP)", en: "SOPs" },
  supplier: { fa: "بانک تأمین‌کنندگان", en: "Suppliers" },
  excipient: { fa: "مواد جانبی", en: "Excipients" },
  advisor: { fa: "Formulation Advisor", en: "Formulation Advisor" },
  formula: { fa: "الگوهای فرمولاسیون", en: "Formulation templates" },
  material: { fa: "مواد مؤثره", en: "Active ingredients" },
  chapter: { fa: "فصل‌های عمومی فارماکوپه", en: "Pharmacopoeial general chapters" },
  regulatory: { fa: "امور رگولاتوری", en: "Regulatory affairs" },
  ich: { fa: "راهنماهای ICH", en: "ICH guidelines" },
  ctd: { fa: "سند فنی مشترک (CTD)", en: "Common Technical Document (CTD)" },
  question: { fa: "پرسش‌های سایت", en: "Site questions" },
  freeHandbook: { fa: "هندبوک‌های رایگان", en: "Free handbooks" },
  qc: { fa: "کنترل کیفیت (QC)", en: "Quality Control (QC)" },
  qa: { fa: "تضمین کیفیت (QA)", en: "Quality Assurance (QA)" },
  coa: { fa: "برگه آنالیز (CoA)", en: "Certificate of Analysis (CoA)" },
  pharmacy: { fa: "داروخانه", en: "Pharmacy" },
  interactions: { fa: "تداخلات دارویی", en: "Drug interactions" },
  leaflets: { fa: "بروشور آموزش بیمار", en: "Patient leaflets" },
  supplements: { fa: "تداخل مکمل‌ها", en: "Supplement interactions" },
  pediatric: { fa: "دوز کودکان", en: "Paediatric dosing" },
  references: { fa: "رفرنس‌ها و فارماکوپه‌ها", en: "References and pharmacopoeias" },
  orangeBook: { fa: "Orange Book", en: "Orange Book" },
  compatibility: { fa: "سازگاری API و Excipient", en: "API–excipient compatibility" },
  bioequivalence: { fa: "Bioequivalence", en: "Bioequivalence" },
  salt: { fa: "فرم‌های نمکی", en: "Salt forms" },
  solubility: { fa: "حلالیت", en: "Solubility" },
  calculators: { fa: "ماشین‌حساب‌های دارویی", en: "Pharmaceutical calculators" },
} as const satisfies Record<string, SectionName>;

export function sectionOf(kind: string): SectionName {
  switch (kind) {
    case "handbook":
      return SECTIONS.handbook;
    case "sop":
      return SECTIONS.sop;
    case "supplier":
      return SECTIONS.supplier;
    case "excipient":
      return SECTIONS.excipient;
    case "advisor":
      return SECTIONS.advisor;
    case "formula-template":
      return SECTIONS.formula;
    case "material":
      return SECTIONS.material;
    case "chapter":
      return SECTIONS.chapter;
    case "regulatory":
      return SECTIONS.regulatory;
    case "ich":
      return SECTIONS.ich;
    case "ctd":
      return SECTIONS.ctd;
    case "question":
      return SECTIONS.question;
    case "free-handbook":
      return SECTIONS.freeHandbook;
    case "qc":
      return SECTIONS.qc;
    case "qa":
      return SECTIONS.qa;
    case "coa":
      return SECTIONS.coa;
    case "pharmacy":
      return SECTIONS.pharmacy;
    case "interaction":
      return SECTIONS.interactions;
    case "leaflet":
      return SECTIONS.leaflets;
    case "supplement":
      return SECTIONS.supplements;
    case "pediatric":
      return SECTIONS.pediatric;
    case "reference":
      return SECTIONS.references;
    case "orange-book":
      return SECTIONS.orangeBook;
    case "compatibility":
      return SECTIONS.compatibility;
    case "bioequivalence":
      return SECTIONS.bioequivalence;
    case "salt":
      return SECTIONS.salt;
    case "solubility":
      return SECTIONS.solubility;
    case "calculator":
      return SECTIONS.calculators;
    default:
      return { fa: "مرکز دانش", en: "Knowledge Center" };
  }
}

export function citeTitle(chunk: { title: string; sectionFa?: string; sectionEn?: string }, locale: "fa" | "en"): string {
  const section = locale === "en" ? chunk.sectionEn : chunk.sectionFa;
  if (!section) return chunk.title;
  if (chunk.title.startsWith(section)) return chunk.title;
  return `${section} — ${chunk.title}`;
}
