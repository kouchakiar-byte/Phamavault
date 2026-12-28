import { bi, type Bi } from "@/i18n/bi";

export type HomeRole = {
  key: string;
  title: Bi;
  links: { href: string; title: Bi; text: Bi }[];
};

/** Role-based entry on the homepage: three existing tools or sections for each role. */
export const homeRoles: HomeRole[] = [
  {
    key: "rnd",
    title: bi("Research & Development (R&D)", "تحقیق و توسعه (R&D)"),
    links: [
      { href: "formulation", title: bi("Formulation tools", "ابزارهای طراحی فرمولاسیون"), text: bi("Starting formula, route and excipient levels", "فرمول پایه، روش ساخت و مقدار مواد جانبی") },
      { href: "excipients", title: bi("Excipient database", "پایگاه مواد جانبی"), text: bi("Function, typical range and dosage form", "عملکرد، محدوده متداول و شکل دارویی") },
      { href: "tools/potency", title: bi("Potency calculator", "ماشین‌حساب Potency"), text: bi("API quantity from assay, water and salt factor", "مقدار ماده مؤثره از Assay، رطوبت و ضریب نمک") },
    ],
  },
  {
    key: "qcqa",
    title: bi("Quality Control / Quality Assurance (QC / QA)", "کنترل و تضمین کیفیت (QC / QA)"),
    links: [
      { href: "qc", title: bi("Quality Control", "کنترل کیفیت (QC)"), text: bi("Pharmacopoeial tests, impurities and OOS", "آزمون‌های فارماکوپه، ناخالصی‌ها و OOS") },
      { href: "qa", title: bi("Quality Assurance and SOPs", "تضمین کیفیت و SOP"), text: bi("PQS, CAPA and the SOP library", "سیستم کیفیت، CAPA و کتابخانه SOP") },
      { href: "tools/hplc-assay", title: bi("HPLC assay calculator", "ماشین‌حساب Assay به روش HPLC"), text: bi("External-standard assay", "Assay با استاندارد خارجی") },
    ],
  },
  {
    key: "reg",
    title: bi("Regulatory affairs and CTD", "رگولاتوری و CTD"),
    links: [
      { href: "regulatory", title: bi("CTD and ICH", "CTD و ICH"), text: bi("Module structure and quality guidelines", "ساختار ماژول‌ها و راهنماهای کیفیت") },
      { href: "references", title: bi("Pharmacopoeias and references", "فارماکوپه‌ها و رفرنس‌ها"), text: bi("Editions in force and general chapters", "ویرایش لازم‌الاجرا و General Chapterها") },
      { href: "#ctd", title: bi("CTD compilation", "تدوین CTD"), text: bi("Dossier compilation; target of 5 working days after receipt of complete information and confirmed scope", "تدوین پرونده؛ هدف 5 روز کاری پس از دریافت اطلاعات کامل و تأیید دامنه کار") },
    ],
  },
  {
    key: "supply",
    title: bi("Supply and procurement", "تأمین و بازرگانی"),
    links: [
      { href: "suppliers", title: bi("Supplier bank", "بانک تأمین‌کنندگان"), text: bi("Iranian manufacturers and importers", "تولیدکنندگان و واردکنندگان ایرانی") },
      { href: "materials", title: bi("API and raw materials", "مواد مؤثره و مواد اولیه"), text: bi("CAS, molecular weight and key notes", "CAS، وزن مولکولی و نکته کلیدی") },
      { href: "coa-review", title: bi("CoA review checklist", "چک‌لیست بررسی CoA"), text: bi("What a valid certificate should contain", "آنچه یک برگه آنالیز معتبر باید داشته باشد") },
    ],
  },
  {
    key: "pharmacy",
    title: bi("Pharmacy and students", "داروخانه و دانشجویان"),
    links: [
      { href: "pharmacy/leaflets", title: bi("Patient leaflets", "بروشور بیمار"), text: bi("Printable counselling sheets", "برگه‌های قابل چاپ آموزش بیمار") },
      { href: "pharmacy/pediatric-dose", title: bi("Paediatric dose", "دوز کودکان"), text: bi("Oral dose by body weight", "دوز خوراکی بر اساس وزن بدن") },
      { href: "pharmacy", title: bi("Pharmacy section", "بخش داروخانه"), text: bi("Interactions, generic substitution and compounding", "تداخل، جایگزینی ژنریک و Compounding") },
    ],
  },
];

export const homeRoleCopy = {
  title: bi("What is your role?", "نقش شما چیست؟"),
  lead: bi(
    "Choose a role to see the three most relevant tools and sections.",
    "نقش خود را انتخاب کنید تا سه ابزار و بخش مرتبط‌تر نمایش داده شود.",
  ),
};
