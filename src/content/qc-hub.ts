import { bi, type Bi } from "@/i18n/bi";

/*
 * QC hub: six category cards and the section map used by /qc/[slug].
 * Persian strings are plain text; pages isolate Latin and numeric runs.
 */

export type QcSlug =
  | "specifications-physicochemical"
  | "analytical-methods"
  | "impurities"
  | "stability"
  | "microbiology-sterile"
  | "lab-operations";

export type QcSection = { id: string; label: Bi };

export type QcCategory = {
  slug: QcSlug;
  title: Bi;
  lead: Bi;
  highlights: Bi[];
  sections: QcSection[];
};

export const qcHub = {
  title: bi("Quality Control (QC)", "کنترل کیفیت (QC)"),
  lead: bi(
    "A six-part QC hub: specifications and dissolution, analytical methods, impurities, stability, microbiology and sterile products, and laboratory operations.",
    "هاب شش‌بخشی کنترل کیفیت: مشخصات و انحلال، روش‌های آنالیز، ناخالصی‌ها، پایداری، میکروبیولوژی و فرآورده‌های استریل، و عملیات آزمایشگاه.",
  ),
  note: bi(
    "Acceptance criteria and procedures are summarised from USP–NF, Ph. Eur., ICH, EU GMP and WHO texts; always confirm against the edition in force.",
    "معیارهای پذیرش و روش‌ها از متون USP–NF، Ph. Eur.، ICH، EU GMP و WHO خلاصه شده‌اند؛ همواره با ویرایش لازم‌الاجرا تطبیق داده شوند.",
  ),
  pillarsTitle: bi("Six QC categories", "شش دسته کنترل کیفیت"),
  toolsTitle: bi("QC tools and related sections", "ابزارها و بخش‌های مرتبط QC"),
  areasTitle: bi("Scope of the QC laboratory", "حوزه‌های کار آزمایشگاه کنترل کیفیت"),
  back: bi("QC hub", "هاب کنترل کیفیت"),
};

export const qcCategories: QcCategory[] = [
  {
    slug: "specifications-physicochemical",
    title: bi(
      "Specifications, physicochemical and dissolution tests",
      "مشخصات، آزمون‌های فیزیکوشیمیایی و انحلال",
    ),
    lead: bi(
      "Routine pharmacopoeial tests, ICH Q6A specification design, USP <711> dissolution apparatus, S1/S2/S3 acceptance and f2 profile comparison.",
      "آزمون‌های فارماکوپه‌ای روتین، طراحی Specification طبق ICH Q6A، دستگاه‌های انحلال USP <711>، پذیرش S1/S2/S3 و مقایسه پروفایل با f2.",
    ),
    highlights: [
      bi("Uniformity, disintegration, friability, water", "یکنواختی، Disintegration، Friability، مقدار آب"),
      bi("Dissolution S1 / S2 / S3 and f2", "انحلال S1 / S2 / S3 و f2"),
    ],
    sections: [
      { id: "tests", label: bi("Pharmacopoeial tests", "آزمون‌های فارماکوپه‌ای") },
      { id: "spec", label: bi("Specification design", "طراحی Specification") },
      { id: "disso", label: bi("Dissolution apparatus", "دستگاه‌های انحلال") },
      { id: "dissoacc", label: bi("Dissolution acceptance", "پذیرش انحلال") },
      { id: "f2", label: bi("Profile comparison f2", "مقایسه پروفایل f2") },
    ],
  },
  {
    slug: "analytical-methods",
    title: bi(
      "Analytical techniques, chromatography and method lifecycle",
      "تکنیک‌های آنالیز، کروماتوگرافی و چرخه عمر روش",
    ),
    lead: bi(
      "USP and Ph. Eur. technique chapters, system suitability, ICH Q2(R2) validation and the Q14 / USP <1220> lifecycle, plus reference standards.",
      "فصل‌های تکنیک USP و Ph. Eur.، System suitability، اعتبارسنجی ICH Q2(R2) و چرخه عمر Q14 / USP <1220>، به‌علاوه استانداردهای مرجع.",
    ),
    highlights: [
      bi("HPLC, GC, UV, KF and ICP", "HPLC، GC، UV، KF و ICP"),
      bi("Validation, verification and transfer", "Validation، Verification و Transfer"),
    ],
    sections: [
      { id: "techniques", label: bi("Analytical techniques", "تکنیک‌های آنالیز") },
      { id: "sst", label: bi("System suitability", "System suitability") },
      { id: "validation", label: bi("Method validation", "اعتبارسنجی روش") },
      { id: "lifecycle", label: bi("Method lifecycle", "چرخه عمر روش") },
      { id: "standards", label: bi("Reference standards", "استانداردهای مرجع") },
    ],
  },
  {
    slug: "impurities",
    title: bi(
      "Impurities, residual solvents, elements and nitrosamines",
      "ناخالصی‌ها، حلال‌ها، فلزات و نیتروزآمین‌ها",
    ),
    lead: bi(
      "ICH Q3A/Q3B thresholds, Q3C(R9) residual solvents, Q3D(R2) elemental impurities, M7(R2) mutagenic impurities and nitrosamine limits.",
      "آستانه‌های ICH Q3A/Q3B، حلال‌های باقی‌مانده Q3C(R9)، ناخالصی‌های عنصری Q3D(R2)، ناخالصی‌های جهش‌زای M7(R2) و حدود نیتروزآمین.",
    ),
    highlights: [
      bi("Q3C Class 2 solvents including CPME, TBA and MIBK", "حلال‌های رده 2 شامل CPME، TBA و MIBK"),
      bi("Q3D cutaneous PDEs and nitrosamine AI", "PDE پوستی Q3D و AI نیتروزآمین"),
    ],
    sections: [
      { id: "imp", label: bi("Impurity thresholds", "آستانه‌های ناخالصی") },
      { id: "solvents", label: bi("Residual solvents", "حلال‌های باقی‌مانده") },
      { id: "elements", label: bi("Elemental impurities", "ناخالصی‌های عنصری") },
      { id: "m7", label: bi("Mutagenic impurities", "ناخالصی‌های جهش‌زا") },
      { id: "nitro", label: bi("Nitrosamines", "نیتروزآمین‌ها") },
    ],
  },
  {
    slug: "stability",
    title: bi("Stability studies in the QC laboratory", "مطالعات پایداری در آزمایشگاه QC"),
    lead: bi(
      "Testing frequency, significant change, photostability, storage conditions and climatic zones, aligned with ICH Q1 (Step 4, 17 November 2026).",
      "تناوب آزمون، تغییر قابل توجه، Photostability، شرایط نگهداری و مناطق اقلیمی، هم‌راستا با ICH Q1، پذیرش Step 4 در 17 November 2026.",
    ),
    highlights: [
      bi("Long-term, accelerated and intermediate frequency", "تناوب بلندمدت، تسریع‌شده و میانی"),
      bi("Link to the regulatory ICH Q1 guide", "پیوند به راهنمای رگولاتوری ICH Q1"),
    ],
    sections: [
      { id: "stab", label: bi("Frequency and significant change", "تناوب و تغییر قابل توجه") },
      { id: "conditions", label: bi("Storage conditions and zones", "شرایط نگهداری و مناطق اقلیمی") },
      { id: "oot-stab", label: bi("Stability OOT", "OOT پایداری") },
    ],
  },
  {
    slug: "microbiology-sterile",
    title: bi(
      "Microbiology, pharmaceutical water and sterile products",
      "میکروبیولوژی، آب دارویی و فرآورده‌های استریل",
    ),
    lead: bi(
      "Non-sterile microbial limits, PW/WFI, sterility, bacterial endotoxins, sub-visible particles, reference strains and Annex 1 environmental monitoring.",
      "حدود میکروبی غیراستریل، PW/WFI، استریلیتی، اندوتوکسین باکتریایی، ذرات زیرمرئی، سویه‌های مرجع و پایش محیطی Annex 1.",
    ),
    highlights: [
      bi("USP <71>, <85>, <86> and <788>", "USP <71>، <85>، <86> و <788>"),
      bi("Annex 1 classification and monitoring", "Classification و پایش Annex 1"),
    ],
    sections: [
      { id: "micro", label: bi("Non-sterile microbial limits", "حدود میکروبی غیراستریل") },
      { id: "water", label: bi("Pharmaceutical water", "آب دارویی") },
      { id: "sterility", label: bi("Sterility testing", "آزمون استریلیتی") },
      { id: "bet", label: bi("Bacterial endotoxins", "اندوتوکسین باکتریایی") },
      { id: "particles", label: bi("Sub-visible particles", "ذرات زیرمرئی") },
      { id: "strains", label: bi("Reference strains", "سویه‌های مرجع") },
      { id: "em", label: bi("Clean-room monitoring", "پایش اتاق تمیز") },
    ],
  },
  {
    slug: "lab-operations",
    title: bi(
      "Lab operations, OOS/OOT and data integrity",
      "عملیات آزمایشگاه، OOS/OOT و یکپارچگی داده",
    ),
    lead: bi(
      "FDA OOS investigation, OOT, sampling, instrument qualification, balances, ALCOA+, retention samples and the QC SOP directory.",
      "بررسی OOS طبق FDA، OOT، نمونه‌برداری، Qualification دستگاه، ترازو، ALCOA+، نمونه‌های نگهداری و فهرست SOPهای QC.",
    ),
    highlights: [
      bi("OOS Phase Ia / Ib / II", "OOS مرحله Ia / Ib / II"),
      bi("USP <41> balances and ALCOA+", "ترازوهای USP <41> و ALCOA+"),
    ],
    sections: [
      { id: "oos", label: bi("OOS investigation", "بررسی OOS") },
      { id: "oot", label: bi("OOT investigation", "بررسی OOT") },
      { id: "sampling", label: bi("Sampling plans", "طرح‌های نمونه‌برداری") },
      { id: "aiq", label: bi("Instrument qualification", "Qualification دستگاه") },
      { id: "balance", label: bi("Analytical balances", "ترازوهای آنالیتیک") },
      { id: "di", label: bi("Data integrity", "یکپارچگی داده") },
      { id: "ret", label: bi("Reference and retention samples", "نمونه‌های مرجع و نگهداری") },
      { id: "sops", label: bi("QC and microbiology SOPs", "دستورالعمل‌های QC و میکروبیولوژی") },
    ],
  },
];

export const qcCategoryBySlug = Object.fromEntries(qcCategories.map((c) => [c.slug, c])) as Record<string, QcCategory>;

/** Old single-page hashes mapped to the new subpage that holds the same section. */
export const qcLegacyHash: Record<string, QcSlug> = {
  tests: "specifications-physicochemical",
  spec: "specifications-physicochemical",
  disso: "specifications-physicochemical",
  dissoacc: "specifications-physicochemical",
  f2: "specifications-physicochemical",
  techniques: "analytical-methods",
  sst: "analytical-methods",
  validation: "analytical-methods",
  lifecycle: "analytical-methods",
  standards: "analytical-methods",
  imp: "impurities",
  solvents: "impurities",
  elements: "impurities",
  m7: "impurities",
  nitro: "impurities",
  stab: "stability",
  conditions: "stability",
  micro: "microbiology-sterile",
  water: "microbiology-sterile",
  sterility: "microbiology-sterile",
  bet: "microbiology-sterile",
  particles: "microbiology-sterile",
  strains: "microbiology-sterile",
  em: "microbiology-sterile",
  oos: "lab-operations",
  oot: "lab-operations",
  sampling: "lab-operations",
  aiq: "lab-operations",
  balance: "lab-operations",
  di: "lab-operations",
  ret: "lab-operations",
  sops: "lab-operations",
  areas: "lab-operations",
};
