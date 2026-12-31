export type NavItem = { key: string; href: string; fa: string; en: string };
export type NavGroup = { key: string; fa: string; en: string; items: NavItem[] };

/** Same nine groups and order as src/content/nav-groups.ts, without Lucide icons. */
export const navGroups: NavGroup[] = [
  {
    key: "ai",
    fa: "هوش مصنوعی فارماوالت (PharmaVault AI)",
    en: "PharmaVault AI",
    items: [{ key: "ai", href: "ai", fa: "هوش مصنوعی فارماوالت", en: "PharmaVault AI" }],
  },
  {
    key: "supply",
    fa: "بازرگانی و تأمین (Supply Chain)",
    en: "Supply Chain",
    items: [{ key: "suppliers", href: "suppliers", fa: "بانک تأمین‌کنندگان مواد اولیه دارویی", en: "Pharmaceutical Raw Material Supplier Bank" }],
  },
  {
    key: "rnd",
    fa: "تحقیق و توسعه (R&D)",
    en: "R&D",
    items: [
      { key: "materials", href: "materials", fa: "پایگاه داده مواد مؤثره (API)", en: "API Database" },
      { key: "excipients", href: "excipients", fa: "پایگاه داده مواد جانبی (Excipients)", en: "Excipients Database" },
      { key: "formulation", href: "formulation", fa: "طراحی هوشمند فرمولاسیون", en: "Intelligent Formulation Design" },
      { key: "tools", href: "tools", fa: "محاسبات داروسازی", en: "Pharmaceutical Calculations" },
      { key: "projects", href: "projects", fa: "مدیریت پروژه‌های R&D", en: "R&D Project Management" },
    ],
  },
  {
    key: "qc",
    fa: "کنترل کیفیت (QC)",
    en: "QC",
    items: [
      { key: "qc", href: "qc", fa: "آنالیز و روش‌های کنترل کیفیت", en: "QC Analysis and Methods" },
      { key: "coa-builder", href: "coa-builder", fa: "ساخت گواهی آنالیز (CoA)", en: "CoA Builder" },
      { key: "qc-calculators", href: "tools", fa: "ماشین‌حساب‌های هوشمند", en: "Smart Calculators" },
    ],
  },
  {
    key: "qa",
    fa: "تضمین کیفیت (QA)",
    en: "QA",
    items: [{ key: "qa", href: "qa", fa: "دستورالعمل‌های استاندارد (SOP) و GMP", en: "SOPs and GMP" }],
  },
  {
    key: "ra",
    fa: "امور رگولاتوری (RA)",
    en: "RA",
    items: [
      { key: "regulatory", href: "regulatory", fa: "راهنماهای ICH و CTD", en: "ICH and CTD Guides" },
      { key: "ctd", href: "#ctd", fa: "تدوین پرونده ثبت (CTD)", en: "CTD Dossier Compilation" },
      { key: "references", href: "references", fa: "رفرنس‌ها و فارماکوپه‌ها", en: "References and Pharmacopoeias" },
    ],
  },
  {
    key: "pharmacy",
    fa: "داروخانه و بالینی (Pharmacy)",
    en: "Pharmacy",
    items: [
      { key: "pharmacy-interactions", href: "pharmacy/interactions", fa: "بررسی تداخلات دارویی", en: "Drug Interaction Checker" },
      { key: "pharmacy-supplements", href: "pharmacy/supplements", fa: "تداخل مکمل‌ها و داروهای گیاهی با دارو", en: "Supplement and Herbal–Drug Interactions" },
      { key: "pharmacy-pediatric-dose", href: "pharmacy/pediatric-dose", fa: "محاسبه دوز خوراکی کودکان بر اساس وزن", en: "Children's Oral Dose by Weight" },
      { key: "pharmacy-leaflets", href: "pharmacy/leaflets", fa: "بروشور آموزش بیمار", en: "Patient Education Leaflets" },
    ],
  },
  {
    key: "bd",
    fa: "تحلیل بازار دارویی ایران (BD)",
    en: "BD",
    items: [{ key: "bd-dashboard", href: "bd", fa: "داشبورد آمارنامه دارویی", en: "Pharmaceutical Statistics Dashboard" }],
  },
  {
    key: "education",
    fa: "آموزش (Education)",
    en: "Education",
    items: [
      { key: "handbooks", href: "handbooks", fa: "هندبوک‌های تخصصی", en: "Technical Handbooks" },
      { key: "free-handbooks", href: "free-handbooks", fa: "هندبوک رایگان", en: "Free Handbook" },
      { key: "interview", href: "interview", fa: "آمادگی مصاحبه", en: "Interview Preparation" },
    ],
  },
];

export type Role = "pharmacy" | "industry" | "academia" | "enthusiast";

export const featuredByRole: Record<Role, { calc?: string; href?: string; fa: string; en: string }[]> = {
  pharmacy: [
    { href: "pharmacy/supplements", fa: "تداخل مکمل‌ها و داروهای گیاهی با دارو", en: "Supplement and herbal–drug interactions" },
    { href: "pharmacy/interactions", fa: "تداخلات دارویی", en: "Drug interactions" },
    { href: "pharmacy/pediatric-dose", fa: "دوز کودکان", en: "Pediatric dose" },
    { href: "pharmacy/leaflets", fa: "بروشور بیمار", en: "Patient leaflets" },
    { calc: "dil", fa: "رقت و Alligation", en: "Dilution" },
    { calc: "bsa", fa: "سطح بدن و BMI", en: "BSA and BMI" },
  ],
  industry: [
    { calc: "pot", fa: "محاسبه Potency", en: "Potency" },
    { calc: "asy", fa: "اصلاح Assay", en: "Assay correction" },
    { calc: "hplc", fa: "Assay با HPLC", en: "HPLC assay" },
    { calc: "f2", fa: "فاکتور تشابه f2", en: "f2 similarity" },
    { href: "formulation", fa: "طراحی فرمولاسیون", en: "Formulation design" },
  ],
  academia: [
    { href: "handbooks", fa: "هندبوک‌های تخصصی", en: "Technical handbooks" },
    { href: "free-handbooks", fa: "هندبوک رایگان", en: "Free handbook" },
    { href: "interview", fa: "آمادگی مصاحبه", en: "Interview preparation" },
    { calc: "hlb", fa: "محاسبه HLB", en: "HLB blending" },
    { calc: "kin", fa: "سینتیک پایداری", en: "Stability kinetics" },
  ],
  enthusiast: [
    { calc: "osm", fa: "اسمولاریته", en: "Osmolarity" },
    { calc: "dil", fa: "رقت", en: "Dilution" },
    { href: "tools", fa: "همه محاسبات", en: "All calculations" },
    { href: "beauty", fa: "مجله بیوتی", en: "Beauty magazine" },
  ],
};
