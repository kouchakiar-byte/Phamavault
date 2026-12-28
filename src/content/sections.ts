import type { LucideIcon } from "lucide-react";
import { Atom, BookMarked, BookOpen, Briefcase, Calculator, ClipboardCheck, Factory, FileCheck, FlaskConical, FolderKanban, Layers, Pill, ShieldCheck, Sparkles, TestTubes } from "lucide-react";
import { bi, type Bi } from "@/i18n/bi";

export type SectionGroup = "knowledge" | "databases" | "tools" | "company";

type Section = {
  slug: string;
  /** Relative to the locale root; "#…" points at the home page. */
  href: string;
  plate: string;
  icon: LucideIcon;
  group: SectionGroup;
  title: Bi;
  description: Bi;
};

/** The sections of the platform, in the order shown on the home page. */
export const sections = [
  {
    slug: "suppliers",
    href: "suppliers",
    plate: "SP",
    icon: Factory,
    group: "databases",
    title: bi(
      "Suppliers & Manufacturers of Pharmaceutical, Supplement and Cosmetic Raw Materials and Laboratory Equipment",
      "بانک تأمین‌کنندگان و تولیدکنندگان مواد اولیه دارویی، مکمل، آرایشی‌بهداشتی و تجهیزات آزمایشگاهی",
    ),
    description: bi(
      "Iranian manufacturers and importers of APIs, excipients, vitamins, mineral salts, supplement and cosmetic raw materials, laboratory instruments and chemicals, with contact details and brand agencies, searchable by material, brand or instrument.",
      "تولیدکنندگان و واردکنندگان ایرانی مواد مؤثره، مواد جانبی، ویتامین‌ها، مینرال‌ها، مواد اولیه مکمل و آرایشی‌بهداشتی، و تجهیزات و مواد آزمایشگاهی، همراه با اطلاعات تماس و نمایندگی برندها؛ قابل جستجو بر اساس ماده، برند یا دستگاه.",
    ),
  },
  {
    slug: "handbooks",
    href: "handbooks",
    plate: "HB",
    icon: BookOpen,
    group: "knowledge",
    title: bi("Technical Handbooks", "هندبوک‌های تخصصی"),
    description: bi(
      "Dosage-form references for solid, semi-solid, liquid, sterile and biological products, from formulation design to scale-up.",
      "مرجع کاربردی اشکال دارویی جامد، نیمه‌جامد، مایع، استریل و بیولوژیک؛ از طراحی فرمولاسیون تا افزایش مقیاس.",
    ),
  },
  {
    slug: "excipients",
    href: "excipients",
    plate: "EX",
    icon: Layers,
    group: "databases",
    title: bi("Pharmaceutical Excipients Database", "پایگاه داده مواد جانبی دارویی"),
    description: bi(
      "Functional category, typical concentration range, dosage-form applicability and CAS number for each excipient.",
      "طبقه‌بندی عملکردی، محدوده غلظت متداول، کاربرد در اشکال دارویی و شماره CAS هر ماده جانبی.",
    ),
  },
  {
    slug: "materials",
    href: "materials",
    plate: "RM",
    icon: Atom,
    group: "databases",
    title: bi("API & Raw Material Database", "پایگاه داده مواد مؤثره و مواد اولیه"),
    description: bi(
      "Active pharmaceutical ingredients, vitamins and mineral salts with CAS number, molecular weight and a key physicochemical or stability note.",
      "مواد مؤثره دارویی، ویتامین‌ها و مینرال‌ها با شماره CAS، وزن مولکولی و نکته کلیدی فیزیکوشیمیایی یا پایداری.",
    ),
  },
  {
    slug: "tools",
    href: "tools",
    plate: "CA",
    icon: Calculator,
    group: "tools",
    title: bi("Pharmaceutical Calculations", "محاسبات داروسازی"),
    description: bi(
      "Formulation, physical pharmacy and analytical calculations: potency, HLB, powder flow, capsule fill, coating, isotonicity, osmolarity, buffers, stability kinetics, HPLC and UV assay, system suitability, linearity, dissolution and f2, content uniformity, Karl Fischer and titration.",
      "محاسبات فرمولاسیون، فیزیکال فارماسی و آنالیز: Potency، HLB، جریان‌پذیری پودر، پرکردن کپسول، روکش‌دهی، ایزوتونیسیته، اسمولاریته، بافر، سینتیک پایداری، تعیین مقدار HPLC و UV، System suitability، خطی بودن، انحلال و f2، یکنواختی محتوا، کارل فیشر و تیتراسیون.",
    ),
  },
  {
    slug: "ai",
    href: "ai",
    plate: "AI",
    icon: Sparkles,
    group: "tools",
    title: bi("PharmaVault AI", "هوش مصنوعی فارماوالت"),
    description: bi(
      "A pharmaceutical AI assistant that searches every PharmaVault database and handbook, answers with references, reads PDF, Word, Excel and CSV files, analyses data (mean, SD, RSD, trend, specification limits) and returns its answer as a Word or Excel file.",
      "دستیار هوش مصنوعی تخصصی داروسازی که در همه پایگاه‌های داده و هندبوک‌های فارماوالت جستجو می‌کند، با رفرنس پاسخ می‌دهد، فایل‌های PDF، Word، Excel و CSV را می‌خواند، داده‌ها را تحلیل می‌کند (میانگین، انحراف معیار، RSD، روند و حدود مشخصات) و پاسخ را به‌صورت فایل Word یا Excel تحویل می‌دهد.",
    ),
  },
  {
    slug: "projects",
    href: "projects",
    plate: "PM",
    icon: FolderKanban,
    group: "tools",
    title: bi("R&D project management", "مدیریت پروژه"),
    description: bi(
      "Team plan only. A workspace for one pharmaceutical development project: the eight-stage lifecycle, QbD, an FMEA register, a stability calendar based on a legacy Q1A(R2) template, a team board, CTD Module 3, formulation trials, f2 and an API–excipient compatibility matrix.",
      "ویژه اشتراک تیمی. فضای کار یک پروژه توسعه دارویی: چرخه هشت‌مرحله‌ای، \u2066QbD\u2069، ثبت \u2066FMEA\u2069، تقویم پایداری با الگوی پیشین \u2066ICH Q1A(R2)\u2069، تابلوی وظایف، \u2066Module 3\u2069 از \u2066CTD\u2069، دفتر آزمایش‌های فرمولاسیون، \u2066f2\u2069 و ماتریس سازگاری \u2066API\u2069 و \u2066Excipient\u2069.",
    ),
  },
  {
    slug: "formulation",
    href: "formulation",
    plate: "FT",
    icon: FlaskConical,
    group: "tools",
    title: bi("Formulation Design Tools", "ابزارهای طراحی فرمولاسیون"),
    description: bi(
      "Formulation advisor: from the drug, strength, dosage form and reference brand it proposes the manufacturing route, unit weight and starting % w/w of each excipient, with monograph ranges and manufacturing steps; an API–excipient compatibility checker with literature; plus starting compositions with q.s. balancing and batch quantities. These are starting points for development, not a validated formula or product release specification.",
      "مشاور هوشمند فرمولاسیون: بر اساس ماده مؤثره، قدرت دارویی، شکل دارویی و برند مرجع، روش ساخت، وزن هر واحد و درصد وزنی پیشنهادی هر ماده جانبی را همراه با محدوده‌های مونوگراف و مراحل ساخت ارائه می‌دهد؛ بررسی سازگاری API و Excipient همراه با رفرنس؛ و ترکیب‌های پایه با محاسبه جزء q.s. و مقادیر بچ. این پیشنهادها نقطه شروع توسعه هستند، نه فرمول اعتبارسنجی‌شده یا مشخصات ترخیص فرآورده.",
    ),
  },
  {
    slug: "regulatory",
    href: "regulatory",
    plate: "RG",
    icon: FileCheck,
    group: "knowledge",
    title: bi("Regulatory Affairs: CTD & ICH", "امور رگولاتوری: CTD و ICH"),
    description: bi(
      "An eight-pillar regulatory hub: ICH status, CTD and eCTD, API sources, development, ICH Q1 (2026) stability and regional implementation, impurities, analytical methods and bioequivalence, and lifecycle changes.",
      "هاب هشت‌رکنی رگولاتوری: وضعیت ICH، CTD و eCTD، منبع API، توسعه، پایداری ICH Q1 (2026) و اجرای منطقه‌ای آن، ناخالصی‌ها، روش‌های آنالیز و Bioequivalence، و تغییرات چرخه عمر.",
    ),
  },
  {
    slug: "qc",
    href: "qc",
    plate: "QC",
    icon: TestTubes,
    group: "knowledge",
    title: bi("Quality Control (QC)", "کنترل کیفیت (QC)"),
    description: bi(
      "Pharmacopoeial tests and acceptance criteria, specifications (ICH Q6A), impurities, mutagenic impurities and nitrosamines, stability conditions, microbial limits, pharmaceutical water, method validation and OOS/OOT investigation.",
      "آزمون‌ها و معیارهای پذیرش فارماکوپه‌ای، مشخصات محصول (ICH Q6A)، ناخالصی‌ها، ناخالصی‌های جهش‌زا و نیتروزآمین، شرایط پایداری، حدود میکروبی، آب دارویی، اعتبارسنجی روش و بررسی نتایج OOS و OOT.",
    ),
  },
  {
    slug: "qa",
    href: "qa",
    plate: "QA",
    icon: ShieldCheck,
    group: "knowledge",
    title: bi("Quality Assurance & SOPs", "تضمین کیفیت و دستورالعمل‌های استاندارد SOP"),
    description: bi(
      "The pharmaceutical quality system (ICH Q10), deviations, CAPA, change control, validation and PQR, a GMP form generator (Word/PDF) and a full-text SOP library for every department.",
      "سیستم کیفیت دارویی (ICH Q10)، انحراف، CAPA، کنترل تغییر، Validation و PQR، فرم‌ساز GMP با خروجی Word و PDF، و کتابخانه دستورالعمل‌های GMP با متن کامل برای همه واحدها.",
    ),
  },
  {
    slug: "references",
    href: "references",
    plate: "RF",
    icon: BookMarked,
    group: "knowledge",
    title: bi("Pharmaceutical references and pharmacopoeias", "رفرنس‌ها و فارماکوپه‌ها در داروسازی"),
    description: bi(
      "USP–NF, BP, Ph. Eur., JP and the other pharmacopoeias, regulators and drug-information sources: the edition in force, the latest published and official links, a searchable Orange Book and 669 general chapters summarised in Persian.",
      "فارماکوپه‌های آمریکا، بریتانیا، اروپا و ژاپن \u2066(USP–NF, BP, Ph. Eur., JP)\u2069 و دیگر مراجع رگولاتوری و اطلاعات دارویی: ویرایش لازم‌الاجرا، آخرین ویرایش منتشرشده و لینک رسمی هر رفرنس، همراه با جستجوی Orange Book و خلاصه فارسی 669 General Chapter.",
    ),
  },
  {
    slug: "pharmacy",
    href: "pharmacy",
    plate: "PH",
    icon: Pill,
    group: "tools",
    title: bi("Pharmacy", "داروخانه"),
    description: bi(
      "Drug interaction checker, Iranian licensed medicines and generic substitution, generic and brand products from the FDA Orange Book, and non-sterile compounding with the USP <795> beyond-use date calculator.",
      "بررسی تداخلات دارویی، داروهای دارای مجوز ایران و جایگزینی ژنریک، داروهای ژنریک و برند بر اساس Orange Book، و ساخت فرآورده‌های غیراستریل در داروخانه با محاسبه تاریخ مصرف پس از ساخت طبق USP <795>.",
    ),
  },
  {
    slug: "ctd",
    href: "#ctd",
    plate: "CT",
    icon: ClipboardCheck,
    group: "company",
    title: bi("CTD Dossier Compilation", "تدوین CTD"),
    description: bi(
      "CTD dossier compilation by the PharmaVault expert team; target of 5 working days after receipt of complete information and confirmed scope.",
      "تدوین CTD پروژه توسط تیم تخصصی فارماوالت؛ زمان هدف 5 روز کاری پس از دریافت اطلاعات کامل و تأیید دامنه کار.",
    ),
  },
  {
    slug: "enterprise",
    href: "#enterprise",
    plate: "EN",
    icon: Briefcase,
    group: "company",
    title: bi("Enterprise Solutions", "راهکارهای سازمانی"),
    description: bi(
      "Multi-user access, subscription member management and project owner/editor permissions, company-specific handbooks and bespoke software.",
      "دسترسی چندکاربره، مدیریت اعضای اشتراک و مجوزهای مالک و ویرایشگر پروژه، هندبوک‌های اختصاصی و نرم‌افزار سفارشی.",
    ),
  },
] as const satisfies readonly Section[];

/** Short name of the supplier bank for menus and buttons. */
export const supplierBankShort = bi("Supplier & Manufacturer Bank", "بانک تأمین‌کنندگان و تولیدکنندگان");
/** Narrow headers. */
export const supplierBankTiny = bi("Supplier bank", "بانک تأمین‌کنندگان");

export type SectionSlug = (typeof sections)[number]["slug"];

export function getSection(slug: SectionSlug): Section {
  const section = sections.find((s) => s.slug === slug);
  if (!section) throw new Error(`Unknown section: ${slug}`);
  return section;
}

export const sectionGroups: { key: SectionGroup; title: Bi }[] = [
  { key: "databases", title: bi("Databases", "پایگاه‌های داده") },
  { key: "tools", title: bi("Tools", "ابزارها") },
  { key: "knowledge", title: bi("Knowledge & compliance", "دانش و انطباق") },
];

/** Homepage grouping so a first visit is not a flat list of 15 cards. */
export const homeThemes: { key: string; title: Bi; slugs: SectionSlug[] }[] = [
  {
    key: "rnd",
    title: bi("R&D and formulation", "تحقیق و توسعه و فرمولاسیون"),
    slugs: ["formulation", "excipients", "materials", "handbooks", "projects", "tools"],
  },
  {
    key: "quality",
    title: bi("Quality and laboratory", "کیفیت و آزمایشگاه"),
    slugs: ["qc", "qa", "ai"],
  },
  {
    key: "reg",
    title: bi("Regulatory and supply", "رگولاتوری و تأمین"),
    slugs: ["regulatory", "references", "suppliers", "ctd", "enterprise"],
  },
  {
    key: "pharmacy",
    title: bi("Pharmacy", "داروخانه"),
    slugs: ["pharmacy"],
  },
];
