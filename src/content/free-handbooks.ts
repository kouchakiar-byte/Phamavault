import type { StaticImageData } from "next/image";
import { bi, type Bi } from "@/i18n/bi";
import dissolutionCover from "@/assets/handbooks/dissolution-cover.webp";
import dissolutionPage1 from "@/assets/handbooks/dissolution-page-1.webp";
import dissolutionPage2 from "@/assets/handbooks/dissolution-page-2.webp";
import dissolutionPage3 from "@/assets/handbooks/dissolution-page-3.webp";
import hplcCover from "@/assets/handbooks/hplc-cover.webp";
import validationCover from "@/assets/handbooks/validation-cover.webp";
import validationPage1 from "@/assets/handbooks/validation-page-1.webp";
import validationPage2 from "@/assets/handbooks/validation-page-2.webp";
import validationPage3 from "@/assets/handbooks/validation-page-3.webp";
import hplcPage1 from "@/assets/handbooks/hplc-page-1.webp";
import hplcPage2 from "@/assets/handbooks/hplc-page-2.webp";
import hplcPage3 from "@/assets/handbooks/hplc-page-3.webp";
import gcCover from "@/assets/handbooks/gc-cover.webp";
import gcPage1 from "@/assets/handbooks/gc-page-1.webp";
import gcPage2 from "@/assets/handbooks/gc-page-2.webp";
import gcPage3 from "@/assets/handbooks/gc-page-3.webp";
import oosCover from "@/assets/handbooks/oos-cover.webp";
import oosPage1 from "@/assets/handbooks/oos-page-1.webp";
import oosPage2 from "@/assets/handbooks/oos-page-2.webp";
import oosPage3 from "@/assets/handbooks/oos-page-3.webp";
import tabletDefectsCover from "@/assets/handbooks/tablet-defects-cover.webp";
import tabletDefectsPage1 from "@/assets/handbooks/tablet-defects-page-1.webp";
import tabletDefectsPage2 from "@/assets/handbooks/tablet-defects-page-2.webp";
import tabletDefectsPage3 from "@/assets/handbooks/tablet-defects-page-3.webp";

export type FreeHandbook = {
  slug: string;
  issue: number;
  /** Publication day (YYYY-MM-DD); the label shows the week of the Persian month. */
  published: string;
  title: Bi;
  subtitle: Bi;
  /** File name of the PDF under private/handbooks/, served by /api/free-handbooks/[slug]. */
  pdf: string;
  /** Raised when the PDF is replaced, so browsers fetch the new edition. */
  edition?: number;
  sizeMb: number;
  pages: number;
  cover: StaticImageData;
  coverAlt: Bi;
  samples: StaticImageData[];
  stats: { value: number; label: Bi; plus?: boolean }[];
  chapters: Bi[];
};

/** Issue numbers and publication dates stay unchanged when a handbook is featured again. */
export const freeHandbooks: FreeHandbook[] = [
  {
    slug: "hplc",
    issue: 1,
    published: "2026-10-22",
    title: bi("HPLC — an applied handbook for the QC laboratory", "راهنمای کاربردی HPLC در واحد کنترل کیفیت"),
    subtitle: bi(
      "From separation fundamentals to systematic troubleshooting: columns, detectors, mobile phase, pharmacopoeial requirements, validation, data integrity, case studies and worked calculations.",
      "از مبانی جداسازی تا Troubleshooting سیستماتیک: ستون‌ها، Detectorها، فاز متحرک، الزامات فارماکوپه، صحه‌گذاری، یکپارچگی داده، مطالعات موردی و مسائل محاسباتی حل‌شده.",
    ),
    pdf: "pharmavault-hplc-handbook.pdf",
    edition: 3,
    sizeMb: 2.6,
    pages: 74,
    cover: hplcCover,
    coverAlt: bi("Cover of the PharmaVault HPLC handbook", "جلد هندبوک HPLC فارماوالت"),
    samples: [hplcPage1, hplcPage2, hplcPage3],
    stats: [
      { value: 74, label: bi("pages", "صفحه") },
      { value: 11, label: bi("chapters", "فصل") },
      { value: 40, label: bi("figures", "شکل و نمودار"), plus: true },
      { value: 12, label: bi("case studies", "مطالعه موردی") },
    ],
    chapters: [
      bi("Separation fundamentals and chromatographic parameters", "مبانی جداسازی و پارامترهای کروماتوگرافی"),
      bi("Instrument components and flow path", "اجزای دستگاه و مسیر جریان"),
      bi("Columns: chemistry, morphology and care", "ستون‌ها: شیمی، ساختار و نگهداری"),
      bi("Detectors", "Detectorها"),
      bi("Mobile phase and method considerations", "فاز متحرک و ملاحظات روش"),
      bi("Pharmacopoeial requirements and system suitability", "الزامات فارماکوپه و System Suitability"),
      bi("Validation, verification and transfer", "صحه‌گذاری، تأیید و انتقال روش"),
      bi("Routine operation, qualification and data integrity", "عملیات روزمره، Qualification دستگاه و یکپارچگی داده"),
      bi("Systematic troubleshooting", "Troubleshooting سیستماتیک"),
      bi("12 troubleshooting case studies", "12 مطالعه موردی Troubleshooting"),
      bi("Worked calculations", "مسائل محاسباتی حل‌شده"),
      bi("Appendices: quick matrix, 25 questions, glossary, references", "پیوست‌ها: جدول Troubleshooting سریع، 25 پرسش، واژه‌نامه اصطلاحات، رفرنس‌ها"),
    ],
  },
  {
    slug: "tablet-defects",
    issue: 6,
    published: "2026-12-13",
    title: bi(
      "Applied Handbook: Formulation and Control of 6 Key Tablet Defects",
      "راهنمای کاربردی فرمولاسیون و کنترل 6 عیب کلیدی قرص",
    ),
    subtitle: bi(
      "How excipients and compression parameters drive Capping, Lamination, Sticking, Chipping, Cracking and Picking: typical use ranges, tooling and process checks, and the formulation trade-offs.",
      "نقش Excipientها و پارامترهای Compression در Capping، Lamination، Sticking، Chipping، Cracking و Picking: بازه‌های متداول مصرف، بررسی ابزار و فرایند، و موازنه‌های فرمولاسیون.",
    ),
    pdf: "pharmavault-tablet-defects-handbook.pdf",
    sizeMb: 1.1,
    pages: 27,
    cover: tabletDefectsCover,
    coverAlt: bi("Cover of the PharmaVault tablet defects handbook", "جلد هندبوک فرمولاسیون و کنترل عیوب قرص فارماوالت"),
    samples: [tabletDefectsPage1, tabletDefectsPage2, tabletDefectsPage3],
    stats: [
      { value: 6, label: bi("key defects", "نقص کلیدی") },
      { value: 6, label: bi("key excipients", "ماده جانبی کلیدی") },
      { value: 10, label: bi("chapters", "فصل") },
      { value: 27, label: bi("pages", "صفحه") },
    ],
    chapters: [
      bi("Compaction mechanics and the tablet-defect map: USP <1062> and ICH Q8(R2)", "مکانیک تراکم و نقشه عیوب قرص: USP <1062> و ICH Q8(R2)"),
      bi("Capping", "Capping — جدا شدن کلاهک قرص"),
      bi("Lamination", "Lamination — لایه‌لایه شدن قرص"),
      bi("Sticking to the punch and the die", "Sticking — چسبیدن به Punch و Die"),
      bi("Chipping and friability (USP <1216>) and (USP <1217>)", "Chipping و Friability (USP <1216>) و (USP <1217>)"),
      bi("Cracking", "Cracking — ترک خوردن قرص"),
      bi("Picking at the engraving and the logo", "Picking — کنده شدن سطح در ناحیه حک و لوگو"),
      bi("Formulation trade-offs: over-lubrication, MCC, PVP K30 and pregelatinized starch", "موازنه‌های حیاتی فرمولاسیون: Over-lubrication، MCC، PVP K30 و Pregelatinized starch"),
      bi("Systematic troubleshooting matrix and decision tree", "ماتریس عیب‌یابی سیستماتیک و درخت تصمیم"),
      bi("Appendices: quick table, excipient ranges, glossary and references", "پیوست‌ها: جدول سریع، بازه مصرف Excipientها، واژه‌نامه و رفرنس‌ها"),
    ],
  },
  {
    slug: "gc",
    issue: 5,
    published: "2026-11-16",
    title: bi("Gas chromatography and headspace — an applied handbook", "راهنمای کاربردی کروماتوگرافی گازی (GC) و Headspace"),
    subtitle: bi(
      "From principles, inlets, columns and detectors to static headspace, residual solvents under ICH Q3C(R9) and USP <467>, system suitability and allowable adjustments under the harmonized USP <621>, DEG/EG, nitrosamines, validation, troubleshooting, case studies and worked calculations.",
      "از اصول، Inlet، ستون و دتکتور تا Static headspace، Residual solvents طبق ICH Q3C(R9) و USP <467>، System suitability و تنظیمات مجاز طبق USP <621> هماهنگ‌شده، DEG/EG، Nitrosamineها، صحه‌گذاری، عیب‌یابی، مطالعات موردی و مسائل محاسباتی حل‌شده.",
    ),
    pdf: "pharmavault-gc-handbook.pdf",
    sizeMb: 1.9,
    pages: 63,
    cover: gcCover,
    coverAlt: bi("Cover of the PharmaVault gas chromatography and headspace handbook", "جلد هندبوک کروماتوگرافی گازی و Headspace فارماوالت"),
    samples: [gcPage1, gcPage2, gcPage3],
    stats: [
      { value: 63, label: bi("pages", "صفحه") },
      { value: 12, label: bi("chapters", "فصل") },
      { value: 8, label: bi("case studies", "مطالعه موردی") },
      { value: 12, label: bi("worked calculations", "مسئله حل‌شده") },
    ],
    chapters: [
      bi("Principles: retention, efficiency, resolution and van Deemter", "اصول: نگهداری، بازده، Resolution و van Deemter"),
      bi("The instrument: carrier gas, split/splitless inlet, liner and oven", "دستگاه: گاز حامل، Inlet از نوع Split/splitless، Liner و آون"),
      bi("Columns, stationary phases, USP G codes and phase ratio", "ستون‌ها، فازهای ساکن، کدهای G در USP و نسبت فاز"),
      bi("Detectors: FID, TCD, ECD, NPD, FPD and GC-MS", "دتکتورها: FID، TCD، ECD، NPD، FPD و GC-MS"),
      bi("Static headspace: partition coefficient, phase ratio and matrix effects", "Static headspace: ضریب توزیع، نسبت فاز و اثر ماتریکس"),
      bi("System suitability, RSDmax and allowable adjustments (USP <621>)", "System suitability، RSDmax و تنظیمات مجاز (USP <621>)"),
      bi("Residual solvents: ICH Q3C(R9) and USP <467> procedures A, B and C", "Residual solvents: ICH Q3C(R9) و روش‌های A، B و C در USP <467>"),
      bi("DEG/EG, fatty acids, ethylene oxide, nitrosamines and ICH M7", "DEG/EG، اسیدهای چرب، Ethylene oxide، Nitrosamineها و ICH M7"),
      bi("Validation, qualification and data integrity", "صحه‌گذاری، Qualification و یکپارچگی داده"),
      bi("Systematic troubleshooting and 8 case studies", "عیب‌یابی سیستماتیک و 8 مطالعه موردی"),
      bi("12 worked calculations, quick troubleshooting table, Q&A, glossary and references", "12 مسئله حل‌شده، جدول عیب‌یابی سریع، پرسش و پاسخ، واژه‌نامه و منابع"),
    ],
  },
  {
    slug: "oos",
    issue: 4,
    published: "2026-11-09",
    title: bi("OOS and OOT investigations — an applied handbook", "راهنمای کاربردی بررسی نتایج OOS و OOT"),
    subtitle: bi(
      "From the laboratory Phase I to the full-scale Phase II, batch disposition and CAPA: the FDA OOS guidance (Rev. 1, 2022) and EU GMP, hypothesis testing, retest, resample and averaging, OOT in stability and process data, case studies, forms and worked examples.",
      "از فاز I آزمایشگاهی تا فاز II، تصمیم درباره بچ و CAPA: راهنمای OOS سازمان FDA (ویرایش 1، 2022) و EU GMP، فرضیه‌آزمایی، Retest، Resample و Averaging، OOT در داده‌های پایداری و فرایند، مطالعات موردی، فرم‌ها و مثال‌های حل‌شده.",
    ),
    pdf: "pharmavault-oos-handbook.pdf",
    edition: 3,
    sizeMb: 1.1,
    pages: 42,
    cover: oosCover,
    coverAlt: bi("Cover of the PharmaVault OOS and OOT investigations handbook", "جلد هندبوک بررسی نتایج OOS و OOT فارماوالت"),
    samples: [oosPage1, oosPage2, oosPage3],
    stats: [
      { value: 42, label: bi("pages", "صفحه") },
      { value: 9, label: bi("chapters", "فصل") },
      { value: 10, label: bi("case studies", "مطالعه موردی") },
      { value: 3, label: bi("worked examples", "مثال حل‌شده") },
    ],
    chapters: [
      bi("Definitions: OOS, OOT and atypical results", "مفاهیم و تعاریف: OOS، OOT و نتیجه غیرعادی"),
      bi("Regulatory framework: Barr 1993, FDA guidance, 21 CFR 211, EU GMP and MHRA", "چارچوب مقررات: پرونده Barr، راهنمای FDA، 21 CFR 211، EU GMP و MHRA"),
      bi("Phase Ia: the laboratory investigation and checklist", "فاز Ia: بررسی آزمایشگاهی و چک‌لیست"),
      bi("Phase Ib: hypothesis testing", "فاز Ib: فرضیه‌آزمایی"),
      bi("Phase II: the full-scale investigation and root cause", "فاز II: بررسی کامل و علت‌یابی"),
      bi("Retest, resample, averaging and outliers", "Retest، Resample، Averaging و Outlier"),
      bi("OOT results in stability and process data", "نتایج OOT در پایداری و فرایند"),
      bi("Batch disposition, CAPA, reporting and inspection findings", "تصمیم درباره بچ، CAPA، گزارش‌دهی و یافته‌های بازرسی"),
      bi("10 case studies", "10 مطالعه موردی"),
      bi("Appendices: Phase I form, Phase II report template, worked examples, glossary, references", "پیوست‌ها: فرم فاز I، الگوی گزارش فاز II، مثال‌های حل‌شده، واژه‌نامه و منابع"),
    ],
  },
  {
    slug: "validation",
    issue: 3,
    published: "2026-11-02",
    title: bi("Analytical method validation (ICH Q2(R2)/Q14) — an applied handbook", "راهنمای کاربردی صحه‌گذاری روش آنالیز (Analytical Method Validation · ICH Q2(R2)/Q14)"),
    subtitle: bi(
      "From ICH Q2(R2) and Q14 to verification and method transfer: specificity and forced degradation, range and response, accuracy and precision, DL and QL, robustness and system suitability, case studies and worked calculations.",
      "از ICH Q2(R2) و Q14 تا Verification و انتقال روش: Specificity و Forced degradation، Range و Response، Accuracy و Precision، DL و QL، Robustness و System suitability، مطالعات موردی و مسائل محاسباتی حل‌شده.",
    ),
    pdf: "pharmavault-validation-handbook.pdf",
    edition: 2,
    sizeMb: 1.5,
    pages: 47,
    cover: validationCover,
    coverAlt: bi("Cover of the PharmaVault method validation handbook", "جلد هندبوک صحه‌گذاری روش‌های آنالیز فارماوالت"),
    samples: [validationPage1, validationPage2, validationPage3],
    stats: [
      { value: 47, label: bi("pages", "صفحه") },
      { value: 9, label: bi("chapters", "فصل") },
      { value: 14, label: bi("figures", "شکل و نمودار") },
      { value: 10, label: bi("case studies", "مطالعه موردی") },
    ],
    chapters: [
      bi("Regulatory framework and procedure lifecycle: ICH Q2(R2), Q14, USP <1225>, <1226>, <1224>, <1220>", "چارچوب مقررات و چرخه عمر روش: ICH Q2(R2)، Q14 و USP <1225>، <1226>، <1224> و <1220>"),
      bi("Planning, protocol and documentation", "برنامه‌ریزی، پروتکل و مستندسازی"),
      bi("Specificity and forced degradation", "Specificity و Forced degradation"),
      bi("Range and response (linearity)", "Range و Response (Linearity)"),
      bi("Accuracy and precision", "Accuracy و Precision"),
      bi("DL, QL, robustness and system suitability", "DL، QL، Robustness و System suitability"),
      bi("Procedure types, verification, transfer and revalidation", "ملاحظات هر نوع روش، Verification، انتقال روش و Revalidation"),
      bi("10 case studies", "10 مطالعه موردی"),
      bi("Worked calculations", "مسائل محاسباتی حل‌شده"),
      bi("Appendices: checklist, quick criteria, 25 questions, glossary, references", "پیوست‌ها: چک‌لیست، جدول سریع معیارها، 25 پرسش، واژه‌نامه و رفرنس‌ها"),
    ],
  },
  {
    slug: "dissolution",
    issue: 2,
    published: "2026-10-26",
    title: bi("Dissolution testing — an applied handbook", "راهنمای کاربردی آزمون انحلال (Dissolution)"),
    subtitle: bi(
      "From dissolution fundamentals and apparatus qualification to troubleshooting and profile comparison: media, discriminating methods, USP acceptance tables for IR, ER and DR, f2 and biowaivers, case studies and worked calculations.",
      "از مبانی انحلال و Qualification دستگاه تا Troubleshooting و مقایسه پروفایل: Dissolution medium، روش Discriminating، جدول‌های پذیرش USP برای IR، ER و DR، f2 و Biowaiver، مطالعات موردی و مسائل محاسباتی حل‌شده.",
    ),
    pdf: "pharmavault-dissolution-handbook.pdf",
    edition: 2,
    sizeMb: 1.6,
    pages: 59,
    cover: dissolutionCover,
    coverAlt: bi("Cover of the PharmaVault dissolution handbook", "جلد هندبوک آزمون انحلال فارماوالت"),
    samples: [dissolutionPage1, dissolutionPage2, dissolutionPage3],
    stats: [
      { value: 59, label: bi("pages", "صفحه") },
      { value: 10, label: bi("chapters", "فصل") },
      { value: 18, label: bi("figures", "شکل و نمودار") },
      { value: 10, label: bi("case studies", "مطالعه موردی") },
    ],
    chapters: [
      bi("Dissolution fundamentals: Noyes–Whitney, solubility, BCS, sink", "مبانی انحلال: Noyes–Whitney، Solubility، BCS و Sink condition"),
      bi("Apparatus 1 to 7", "Apparatus 1 تا 7"),
      bi("Mechanical qualification, PVT and maintenance", "Mechanical qualification، PVT و نگهداری دستگاه"),
      bi("Dissolution media: selection, degassing, surfactants", "Dissolution medium: انتخاب، Degassing و Surfactant"),
      bi("Method development, discriminating power and validation", "توسعه روش، Discriminating power و Validation"),
      bi("Acceptance tables for IR, ER and DR; two-tier test", "جدول‌های پذیرش IR، ER و DR؛ آزمون Two-tier"),
      bi("Profile comparison (f2), ICH M9 biowaivers, SUPAC and IVIVC", "مقایسه پروفایل (f2)، Biowaiver طبق ICH M9، SUPAC و IVIVC"),
      bi("Systematic troubleshooting", "Troubleshooting سیستماتیک"),
      bi("10 troubleshooting case studies", "10 مطالعه موردی Troubleshooting"),
      bi("Worked calculations", "مسائل محاسباتی حل‌شده"),
      bi("Appendices: quick matrix, 25 questions, glossary, references", "پیوست‌ها: جدول Troubleshooting سریع، 25 پرسش، واژه‌نامه اصطلاحات، رفرنس‌ها"),
    ],
  },
];

/** Where the PDF is downloaded from. */
export const handbookUrl = (h: FreeHandbook) => `/api/free-handbooks/${h.slug}${h.edition ? `?v=${h.edition}` : ""}`;

/** Editorial order for the home page, navigation and weekly downloads. */
export const featuredHandbookSlugs: readonly string[] = ["validation", "dissolution"];
export const featuredHandbooks = featuredHandbookSlugs.map((slug) => {
  const handbook = freeHandbooks.find((item) => item.slug === slug);
  if (!handbook) throw new Error(`Missing featured handbook: ${slug}`);
  return handbook;
});

export const archivedHandbooks = freeHandbooks
  .filter((item) => !featuredHandbookSlugs.includes(item.slug))
  .sort((a, b) => a.issue - b.issue);

// Preserve the existing free download for the tablet defects issue in the archive.
export const isFreeHandbook = (handbook: { slug: string }) =>
  featuredHandbookSlugs.includes(handbook.slug) || handbook.slug === "tablet-defects";

const ORDINAL_FA = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم"];
const ORDINAL_EN = ["1st", "2nd", "3rd", "4th", "5th", "6th"];

/**
 * "هفته دوم آبان 1405": the week of the Persian month the issue appeared in.
 * Weeks start on Saturday, so days before the first Saturday are week one.
 */
export function issueWeek(published: string): Bi {
  const at = new Date(`${published}T12:00:00Z`);
  const parts = (locale: string) =>
    Object.fromEntries(
      new Intl.DateTimeFormat(`${locale}-u-ca-persian-nu-latn`, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
        .formatToParts(at)
        .map((p) => [p.type, p.value]),
    );
  const en = parts("en");
  const fa = parts("fa-IR");
  const day = Number(en.day);
  const first = new Date(at.getTime() - (day - 1) * 86_400_000);
  const offset = (first.getUTCDay() + 1) % 7; // Saturday = 0
  const week = Math.floor((day - 1 + offset) / 7);
  const year = String(en.year).replace(/\D/g, "");
  return bi(`${ORDINAL_EN[week]} week of ${en.month} ${year}`, `هفته ${ORDINAL_FA[week]} ${fa.month} ${year}`);
}

export const freeHandbookCopy = {
  eyebrow: bi("Free weekly handbooks", "هندبوک‌های رایگان هفته"),
  pageTitle: bi("Free weekly handbooks", "هندبوک‌های رایگان هفته"),
  lead: bi(
    "A selection of in-depth handbooks for pharmaceutical professionals, written in Persian with expert terminology, figures and references. Free to download.",
    "منتخبی از هندبوک‌های تخصصی و جامع برای متخصصان صنعت داروسازی؛ با اصطلاحات تخصصی، شکل‌ها و رفرنس‌های معتبر. دانلود رایگان.",
  ),
  thisWeek: bi("This week", "هندبوک این هفته"),
  issue: bi("Issue {n}", "شماره {n}"),
  free: bi("Free", "رایگان"),
  download: bi("Download the PDF free", "دانلود رایگان PDF"),
  details: bi("Contents and details", "فهرست و جزئیات"),
  size: bi("{s} MB · {p} pages · Persian", "{s} مگابایت · {p} صفحه · فارسی"),
  contents: bi("What's inside", "محتوای هندبوک"),
  preview: bi("A look inside", "نگاهی به صفحات"),
  rightsTitle: bi("Copyright", "حقوق نشر"),
  rights: bi(
    "© PharmaVault. The handbook is free for personal reading and professional use. Copying, reproducing, republishing in whole or in part, editing, translating, selling, or posting the file or its content on websites, channels or social media without written permission is prohibited and legally pursued under Iran's copyright law. To share it with colleagues, send them the link to this page.",
    "© PharmaVault. این هندبوک برای مطالعه شخصی و استفاده حرفه‌ای رایگان است. هرگونه کپی‌برداری، تکثیر، بازنشر کامل یا بخشی، ویرایش، ترجمه، فروش، و قرار دادن فایل یا محتوای آن در وب‌سایت‌ها، کانال‌ها و شبکه‌های اجتماعی بدون مجوز کتبی ممنوع است و بر اساس قانون حمایت حقوق مؤلفان و مصنفان و هنرمندان پیگرد قانونی دارد. برای معرفی به همکاران، لینک همین صفحه را بفرستید.",
  ),
  next: bi("A new handbook every week", "هر هفته یک هندبوک جدید"),
  nextText: bi(
    "New issues are added here every week. Bookmark this page or install the PharmaVault app so you don't miss one.",
    "شماره‌های جدید هر هفته در همین صفحه منتشر می‌شوند. این صفحه را نشانه‌گذاری کنید یا اپلیکیشن فارماوالت را نصب کنید تا هیچ شماره‌ای را از دست ندهید.",
  ),
  archive: bi("Previous issues", "شماره‌های قبلی"),
  archiveTitle: bi("Handbooks of previous weeks", "هندبوک‌های هفته‌های گذشته"),
  archiveLead: bi(
    "Earlier issues, in order of issue number. This week's handbooks are free for everyone. An earlier issue that is still marked Free can be downloaded without a subscription; the others are for PharmaVault subscribers.",
    "شماره‌های قبلی به ترتیب شماره. هندبوک‌های این هفته برای همه رایگان‌اند. شماره‌ای که هنوز برچسب رایگان دارد بدون اشتراک قابل دانلود است؛ بقیه ویژه مشترکان فارماوالت هستند.",
  ),
  subscribers: bi("Subscribers", "ویژه مشترکان"),
  downloadPrevious: bi("Download PDF", "دانلود PDF"),
  checking: bi("Checking…", "در حال بررسی…"),
  lockedTitle: bi("For subscribers only", "ویژه مشترکان"),
  lockedText: bi(
    "This issue requires a subscription. This week's handbooks are free for everyone.",
    "دانلود این شماره به اشتراک نیاز دارد. هندبوک‌های این هفته برای همه رایگان‌اند.",
  ),
  buy: bi("Get a subscription", "تهیه اشتراک"),
  login: bi("Sign in", "ورود به حساب"),
  close: bi("Close", "بستن"),
  sampleAlt: bi("Sample page", "نمونه صفحه"),
};
