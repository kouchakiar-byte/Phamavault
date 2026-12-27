import type { DosageForm, Flags, Route } from "@/lib/formulation-advisor";

/** One labelled strength / fill of a reference product. */
export type ReferenceStrength = {
  /** Display label, e.g. "5 mg / 0.5 mL". */
  label: string;
  /** Value entered in the advisor strength field (mg/unit, mg/mL, mg/vial, mg/5 mL or % w/w). */
  advisorStrength: number;
  fillMl?: number;
  packG?: number;
};

export type ReferenceLinks = {
  dailymed: string;
  fdaLabel: string;
  emaSmpc: string;
  patents: string;
  orangeBook?: string;
  purpleBook?: string;
};

export type ReferenceKind = "small-molecule" | "peptide" | "biologic";

/** Verified official FDA Prescribing Information composition used as instant match and offline fallback. */
export type ReferenceProduct = {
  id: string;
  brandName: string;
  genericName: string;
  aliases: string[];
  kind: ReferenceKind;
  dosageForm: DosageForm;
  route: string;
  admin?: "iv" | "im" | "sc" | "ith" | "epi";
  multiDose?: boolean;
  strengths: ReferenceStrength[];
  inactiveIngredients: string[];
  /** Labelled amount in mg per mL (solutions) or mg per vial (lyophilized), keyed by the inactive-ingredient name. */
  amountsMg?: Record<string, number>;
  phRange?: string;
  storage?: string;
  sterilizationMethod?: string;
  inferredFlags: Partial<Flags>;
  recommendedRoute?: Route;
  formulationNotes: string;
  source: string;
  sourceRevision?: string;
  setId?: string;
  links: ReferenceLinks;
};

const dailymed = (q: string) => `https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(q)}`;
const dailymedSet = (setId: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`;
const fdaLabel = (q: string) => `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(`openfda.brand_name:"${q}"`)}&limit=1`;
const ema = (q: string) => `https://www.ema.europa.eu/en/search?search_api_fulltext=${encodeURIComponent(q)}`;
const patents = (q: string) => `https://patents.google.com/?q=${encodeURIComponent(q)}`;
const orange = (q: string) => `https://www.accessdata.fda.gov/scripts/cder/ob/search_product.cfm?generic_name=${encodeURIComponent(q)}`;
const purple = (q: string) => `https://purplebooksearch.fda.gov/index.cfm?event=advancedsearch&query=${encodeURIComponent(q)}`;

const linksFor = (brand: string, generic: string, kind: ReferenceKind, setId?: string): ReferenceLinks => ({
  dailymed: setId ? dailymedSet(setId) : dailymed(brand),
  fdaLabel: fdaLabel(brand),
  emaSmpc: ema(brand),
  patents: patents(`${brand} ${generic}`),
  ...(kind === "small-molecule" ? { orangeBook: orange(generic) } : { purpleBook: purple(generic) }),
});

const inj = (claimMg: number, fillMl: number): ReferenceStrength => ({
  label: `${claimMg} mg / ${fillMl} mL`,
  advisorStrength: fillMl > 0 ? claimMg / fillMl : claimMg,
  fillMl,
});

/**
 * Official compositions transcribed from current FDA Prescribing Information
 * (openFDA / DailyMed). Quantities are those printed on the label. No patent
 * numbers are stored; links open the official search pages.
 */
export const referenceProducts: ReferenceProduct[] = [
  {
    id: "mounjaro",
    brandName: "Mounjaro",
    genericName: "Tirzepatide",
    aliases: ["mounjaro", "tirzepatide", "مونجارو", "منجارو", "تیرزپاتاید", "تیرزپاتید"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: false,
    strengths: [2.5, 5, 7.5, 10, 12.5, 15].map((mg) => inj(mg, 0.5)),
    inactiveIngredients: ["sodium chloride", "sodium phosphate dibasic heptahydrate", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "sodium chloride": 8.2, "sodium phosphate dibasic heptahydrate": 1.4 },
    phRange: "6.5–7.5",
    storage: "Single-dose pen and vial: refrigerate at 2–8 °C. Protect from light.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration (peptide solution; refrigerated).",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each single-dose pen or vial contains 0.5 mL of 2.5–15 mg tirzepatide with sodium chloride (4.1 mg), sodium phosphate dibasic heptahydrate (0.7 mg) and water for injection. Hydrochloric acid and/or sodium hydroxide may adjust pH. Multi-dose vial / KwikPen (2.4 mL) additionally lists benzyl alcohol, glycerin and phenol.",
    source: "FDA Prescribing Information, MOUNJARO (tirzepatide) injection",
    sourceRevision: "2026-07-29",
    setId: "d2d7da5d-ad07-4228-955f-cf7e355c8cc0",
    links: linksFor("Mounjaro", "Tirzepatide", "peptide", "d2d7da5d-ad07-4228-955f-cf7e355c8cc0"),
  },
  {
    id: "zepbound",
    brandName: "Zepbound",
    genericName: "Tirzepatide",
    aliases: ["zepbound", "زپباند", "زپ باند"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    strengths: [2.5, 5, 7.5, 10, 12.5, 15].map((mg) => inj(mg, 0.5)),
    inactiveIngredients: ["sodium chloride", "sodium phosphate dibasic heptahydrate", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "sodium chloride": 8.2, "sodium phosphate dibasic heptahydrate": 1.4 },
    phRange: "6.5–7.5",
    storage: "Refrigerate; protect from light (see current Zepbound PI).",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: single-dose pen or vial, 0.5 mL, same labelled excipients as Mounjaro: sodium chloride (4.1 mg), sodium phosphate dibasic heptahydrate (0.7 mg) and water for injection; HCl/NaOH for pH.",
    source: "FDA Prescribing Information, ZEPBOUND (tirzepatide) injection",
    sourceRevision: "2026-12-17",
    setId: "487cd7e7-434c-4925-99fa-aa80b1cc776b",
    links: linksFor("Zepbound", "Tirzepatide", "peptide", "487cd7e7-434c-4925-99fa-aa80b1cc776b"),
  },
  {
    id: "ozempic",
    brandName: "Ozempic",
    genericName: "Semaglutide",
    aliases: ["ozempic", "اوزمپیک", "سماگلوتاید", "semaglutide"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: true,
    strengths: [
      { label: "2 mg / 3 mL (0.68 mg/mL)", advisorStrength: 0.68, fillMl: 3 },
      { label: "4 mg / 3 mL (1.34 mg/mL)", advisorStrength: 1.34, fillMl: 3 },
      { label: "8 mg / 3 mL (2.68 mg/mL)", advisorStrength: 2.68, fillMl: 3 },
    ],
    inactiveIngredients: ["disodium phosphate dihydrate", "propylene glycol", "phenol", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "disodium phosphate dihydrate": 1.42, "propylene glycol": 14, phenol: 5.5 },
    phRange: "approximately 7.4",
    storage: "Refrigerate; see current Ozempic PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI, 3 mL single-patient-use pen: each 1 mL contains disodium phosphate dihydrate 1.42 mg, propylene glycol 14 mg, phenol 5.5 mg and water for injections; HCl or NaOH may adjust pH. The 0.5 mL single-dose syringe presentation lists disodium phosphate dihydrate, sodium chloride and water for injection (no phenol).",
    source: "FDA Prescribing Information, OZEMPIC (semaglutide) injection",
    sourceRevision: "2026-07-30",
    setId: "42bdd912-2393-44c4-b7e0-47672ca28991",
    links: linksFor("Ozempic", "Semaglutide", "peptide", "42bdd912-2393-44c4-b7e0-47672ca28991"),
  },
  {
    id: "wegovy",
    brandName: "Wegovy",
    genericName: "Semaglutide",
    aliases: ["wegovy", "ویگووی", "ویگوی"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: false,
    strengths: [
      inj(0.25, 0.5),
      inj(0.5, 0.5),
      inj(1, 0.5),
      inj(1.7, 0.75),
      inj(2.4, 0.75),
    ],
    inactiveIngredients: ["disodium phosphate dihydrate", "sodium chloride", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "disodium phosphate dihydrate": 1.42, "sodium chloride": 8.25 },
    phRange: "approximately 7.4",
    storage: "Refrigerate; see current Wegovy PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each 1 mL contains disodium phosphate dihydrate 1.42 mg, sodium chloride 8.25 mg and water for injection; HCl or NaOH may adjust pH. Single-dose pens are preservative-free.",
    source: "FDA Prescribing Information, WEGOVY (semaglutide) injection",
    sourceRevision: "2024-04-23",
    setId: "f5e548d0-cc79-4c34-a3f5-e20a5b8b6564",
    links: linksFor("Wegovy", "Semaglutide", "peptide", "f5e548d0-cc79-4c34-a3f5-e20a5b8b6564"),
  },
  {
    id: "victoza",
    brandName: "Victoza",
    genericName: "Liraglutide",
    aliases: ["victoza", "ویکتوزا", "liraglutide", "لیراگلوتاید"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: true,
    strengths: [{ label: "6 mg/mL (18 mg / 3 mL)", advisorStrength: 6, fillMl: 3 }],
    inactiveIngredients: ["disodium phosphate dihydrate", "propylene glycol", "phenol", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "disodium phosphate dihydrate": 1.42, "propylene glycol": 14, phenol: 5.5 },
    phRange: "approximately 8.15",
    storage: "Before first use: refrigerate at 2–8 °C. Do not freeze.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each 1 mL contains 6 mg liraglutide, disodium phosphate dihydrate 1.42 mg, propylene glycol 14 mg, phenol 5.5 mg and water for injection; HCl or NaOH may adjust pH.",
    source: "FDA Prescribing Information, VICTOZA (liraglutide) injection",
    sourceRevision: "2025-10-14",
    setId: "5a9ef4ea-c76a-4d34-a604-27c5b505f5a4",
    links: linksFor("Victoza", "Liraglutide", "peptide", "5a9ef4ea-c76a-4d34-a604-27c5b505f5a4"),
  },
  {
    id: "saxenda",
    brandName: "Saxenda",
    genericName: "Liraglutide",
    aliases: ["saxenda", "ساکسندا"],
    kind: "peptide",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: true,
    strengths: [{ label: "6 mg/mL (3 mL pen)", advisorStrength: 6, fillMl: 3 }],
    inactiveIngredients: ["disodium phosphate dihydrate", "propylene glycol", "phenol", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "disodium phosphate dihydrate": 1.42, "propylene glycol": 14, phenol: 5.5 },
    storage: "Refrigerate; see current Saxenda PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    phRange: "approximately 8.15",
    formulationNotes:
      "FDA PI: inactive ingredients: disodium phosphate dihydrate 1.42 mg, propylene glycol 14 mg, phenol 5.5 mg and water for injection; HCl or NaOH may adjust pH. Each pen contains 3 mL (18 mg liraglutide).",
    source: "FDA Prescribing Information, SAXENDA (liraglutide) injection",
    sourceRevision: "2024-01-26",
    setId: "7b11f6ac-4c27-4748-9e65-22d4cf3adfb4",
    links: linksFor("Saxenda", "Liraglutide", "peptide", "7b11f6ac-4c27-4748-9e65-22d4cf3adfb4"),
  },
  {
    id: "trulicity",
    brandName: "Trulicity",
    genericName: "Dulaglutide",
    aliases: ["trulicity", "ترولیسیتی", "dulaglutide", "دولاگلوتاید"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    strengths: [0.75, 1.5, 3, 4.5].map((mg) => inj(mg, 0.5)),
    inactiveIngredients: ["citric acid anhydrous", "mannitol", "polysorbate 80", "trisodium citrate dihydrate", "water for injection"],
    storage: "Refrigerate; see current Trulicity PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each 0.5 mL single-dose pen contains citric acid anhydrous 0.07 mg, mannitol 23.2 mg, polysorbate 80 (0.10 mg for 0.75/1.5 mg; 0.125 mg for 3/4.5 mg), trisodium citrate dihydrate 1.37 mg, in water for injection.",
    source: "FDA Prescribing Information, TRULICITY (dulaglutide) injection",
    sourceRevision: "2023-08-05",
    setId: "0a4716d0-9c9c-4bc3-a8f1-6784599aae89",
    links: linksFor("Trulicity", "Dulaglutide", "biologic", "0a4716d0-9c9c-4bc3-a8f1-6784599aae89"),
  },
  {
    id: "lantus",
    brandName: "Lantus",
    genericName: "Insulin glargine",
    aliases: ["lantus", "لانتوس", "insulin glargine", "انسولین گلارژین", "lantus solostar"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    multiDose: true,
    strengths: [{ label: "100 units/mL (U-100)", advisorStrength: 3.6378, fillMl: 3 }],
    inactiveIngredients: ["glycerol 85%", "m-cresol", "zinc", "polysorbate 20", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    amountsMg: { "glycerol 85%": 20, "m-cresol": 2.7, zinc: 0.03, "polysorbate 20": 0.02 },
    phRange: "approximately 4",
    storage: "Refrigerate; see current Lantus PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each mL contains 100 units insulin glargine, glycerol 85% (20 mg), m-cresol (2.7 mg), zinc (30 mcg) and Water for Injection. The vial also contains polysorbate 20 (20 mcg). pH adjusted with hydrochloric acid and sodium hydroxide. Advisor strength uses 100 units ≈ 3.6378 mg/mL.",
    source: "FDA Prescribing Information, LANTUS (insulin glargine) injection",
    sourceRevision: "2023-07-22",
    setId: "3a97c40f-0c83-42d7-a8ee-484b208db4e3",
    links: linksFor("Lantus", "Insulin glargine", "biologic", "3a97c40f-0c83-42d7-a8ee-484b208db4e3"),
  },
  {
    id: "humira",
    brandName: "Humira",
    genericName: "Adalimumab",
    aliases: ["humira", "هومیرا", "adalimumab", "آدالیموماب"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    strengths: [
      inj(40, 0.4),
      inj(80, 0.8),
      inj(20, 0.2),
      inj(10, 0.1),
      { label: "40 mg / 0.8 mL (citrate presentation)", advisorStrength: 50, fillMl: 0.8 },
    ],
    inactiveIngredients: ["mannitol", "polysorbate 80", "water for injection"],
    phRange: "about 5.2",
    storage: "Refrigerate; protect from light; see current Humira PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI, citrate-free 40 mg/0.4 mL: adalimumab 40 mg, mannitol 16.8 mg, polysorbate 80 0.4 mg and Water for Injection. The 40 mg/0.8 mL presentation is the citrate formula (citric acid monohydrate, dibasic sodium phosphate dihydrate, mannitol, monobasic sodium phosphate dihydrate, polysorbate 80, sodium chloride, sodium citrate, WFI; NaOH as needed).",
    source: "FDA Prescribing Information, HUMIRA (adalimumab) injection",
    sourceRevision: "2025-12-23",
    setId: "4977567e-3525-44ac-9ff5-f1e74b053950",
    links: linksFor("Humira", "Adalimumab", "biologic", "4977567e-3525-44ac-9ff5-f1e74b053950"),
  },
  {
    id: "eylea",
    brandName: "Eylea",
    genericName: "Aflibercept",
    aliases: ["eylea", "آیلیا", "ایلیا", "aflibercept", "افلیبرسپت"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Intravitreal",
    strengths: [{ label: "2 mg / 0.05 mL (40 mg/mL)", advisorStrength: 40, fillMl: 0.05 }],
    inactiveIngredients: ["polysorbate 20", "sodium chloride", "sodium phosphate monobasic monohydrate", "sodium phosphate dibasic heptahydrate", "sucrose", "water for injection"],
    phRange: "6.2",
    storage: "Refrigerate; see current Eylea PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: 0.05 mL delivers 2 mg aflibercept with polysorbate 20 (0.015 mg), sodium chloride (0.117 mg), sodium phosphate monobasic monohydrate (0.055 mg), sodium phosphate dibasic heptahydrate (0.027 mg), sucrose (2.5 mg) and water for injection, pH 6.2. No antimicrobial preservative. EYLEA HD is a different composition (histidine / arginine buffer).",
    source: "FDA Prescribing Information, EYLEA (aflibercept) injection",
    sourceRevision: "2026-07-07",
    setId: "f96cfd69-da34-41ee-90a9-610a4655cd1c",
    links: linksFor("Eylea", "Aflibercept", "biologic", "f96cfd69-da34-41ee-90a9-610a4655cd1c"),
  },
  {
    id: "keytruda",
    brandName: "Keytruda",
    genericName: "Pembrolizumab",
    aliases: ["keytruda", "کیترودا", "pembrolizumab", "پمبرولیزوماب"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Intravenous",
    admin: "iv",
    strengths: [{ label: "100 mg / 4 mL (25 mg/mL)", advisorStrength: 25, fillMl: 4 }],
    inactiveIngredients: ["l-histidine", "polysorbate 80", "sucrose", "water for injection"],
    amountsMg: { "l-histidine": 1.55, "polysorbate 80": 0.2, sucrose: 70 },
    phRange: "5.5",
    storage: "Refrigerate at 2–8 °C in the original carton to protect from light.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes: "FDA PI: each 1 mL contains 25 mg pembrolizumab, L-histidine (1.55 mg), polysorbate 80 (0.2 mg), sucrose (70 mg) and Water for Injection.",
    source: "FDA Prescribing Information, KEYTRUDA (pembrolizumab) injection",
    sourceRevision: "2026-10-16",
    setId: "9333c79b-d487-4538-a9f0-71b91a02b287",
    links: linksFor("Keytruda", "Pembrolizumab", "biologic", "9333c79b-d487-4538-a9f0-71b91a02b287"),
  },
  {
    id: "veklury",
    brandName: "Veklury",
    genericName: "Remdesivir",
    aliases: ["veklury", "وکلیوری", "remdesivir", "رمدسیویر"],
    kind: "small-molecule",
    dosageForm: "lyo",
    route: "Intravenous",
    admin: "iv",
    strengths: [{ label: "100 mg / vial", advisorStrength: 100, fillMl: 20 }],
    inactiveIngredients: ["betadex sulfobutyl ether sodium", "hydrochloric acid", "sodium hydroxide", "water for injection"],
    phRange: "3.0–4.0",
    storage: "See current Veklury PI.",
    sterilizationMethod: "Aseptic filtration followed by lyophilization; WFI is removed on drying.",
    inferredFlags: { hydrolysable: true, poorlySoluble: true },
    recommendedRoute: "lyo",
    formulationNotes:
      "FDA PI: 100 mg remdesivir lyophilized powder; inactive ingredients are 3 g betadex sulfobutyl ether sodium and hydrochloric acid and/or sodium hydroxide. Water for injection is used to reconstitute and is not present in the dried cake.",
    source: "FDA Prescribing Information, VEKLURY (remdesivir) for injection",
    sourceRevision: "2026-12-16",
    setId: "c0978fa8-53ff-4ca2-82a7-567fd3e958ca",
    links: linksFor("Veklury", "Remdesivir", "small-molecule", "c0978fa8-53ff-4ca2-82a7-567fd3e958ca"),
  },
  {
    id: "diprivan",
    brandName: "Diprivan",
    genericName: "Propofol",
    aliases: ["diprivan", "دیپریوان", "propofol", "پروپوفول"],
    kind: "small-molecule",
    dosageForm: "inj_sol",
    route: "Intravenous",
    admin: "iv",
    strengths: [{ label: "10 mg/mL emulsion", advisorStrength: 10, fillMl: 20 }],
    inactiveIngredients: ["soybean oil", "glycerol", "egg lecithin", "disodium edetate", "sodium hydroxide", "water for injection"],
    phRange: "7–8.5",
    storage: "See current Diprivan PI.",
    sterilizationMethod: "Oil-in-water emulsion: aseptic manufacture; terminal sterilization only if the validated process and container allow it.",
    inferredFlags: { oxidizable: true, poorlySoluble: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each mL contains 10 mg propofol, 100 mg soybean oil, 22.5 mg glycerol, 12 mg purified egg phospholipids, 0.055 mg disodium edetate and sodium hydroxide to adjust pH, in water for injection.",
    source: "FDA Prescribing Information, DIPRIVAN (propofol) injectable emulsion",
    sourceRevision: "2025-04-21",
    setId: "d1ae9e26-ffd6-43df-bbd6-869cdede6afe",
    links: linksFor("Diprivan", "Propofol", "small-molecule", "d1ae9e26-ffd6-43df-bbd6-869cdede6afe"),
  },
  {
    id: "lovenox",
    brandName: "Lovenox",
    genericName: "Enoxaparin sodium",
    aliases: ["lovenox", "clexane", "کلگزان", "لاونوکس", "enoxaparin", "انوکساپارین"],
    kind: "biologic",
    dosageForm: "inj_sol",
    route: "Subcutaneous",
    admin: "sc",
    strengths: [
      inj(30, 0.3),
      inj(40, 0.4),
      inj(60, 0.6),
      inj(80, 0.8),
      inj(100, 1),
    ],
    inactiveIngredients: ["water for injection"],
    phRange: "5.5–7.5",
    storage: "See current Lovenox PI.",
    sterilizationMethod: "Aseptic processing with 0.22 µm sterile filtration.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: 100 mg/mL prefilled syringes contain enoxaparin sodium in Water for Injection (preservative-free). Multiple-dose vials, where marketed, contain benzyl alcohol. Clexane is the EU brand name of the same API; confirm the local SmPC.",
    source: "FDA Prescribing Information, LOVENOX (enoxaparin sodium) injection",
    sourceRevision: "2026-04-27",
    setId: "3d263380-4f44-4fd8-aa2a-e69702ab258f",
    links: linksFor("Lovenox", "Enoxaparin sodium", "biologic", "3d263380-4f44-4fd8-aa2a-e69702ab258f"),
  },
  {
    id: "rocephin",
    brandName: "Rocephin",
    genericName: "Ceftriaxone sodium",
    aliases: ["rocephin", "روسفین", "ceftriaxone", "سفتریاکسون"],
    kind: "small-molecule",
    dosageForm: "lyo",
    route: "Intravenous / Intramuscular",
    admin: "iv",
    strengths: [
      { label: "250 mg", advisorStrength: 250 },
      { label: "500 mg", advisorStrength: 500 },
      { label: "1 g", advisorStrength: 1000 },
      { label: "2 g", advisorStrength: 2000 },
    ],
    inactiveIngredients: [],
    storage: "See current ceftriaxone PI. Protect from light.",
    sterilizationMethod: "Sterile crystalline powder fill (no labelled excipient).",
    inferredFlags: { hydrolysable: true },
    recommendedRoute: "lyo",
    formulationNotes:
      "FDA PI for Rocephin / ceftriaxone sodium: sterile crystalline powder equivalent to 250 mg, 500 mg, 1 g or 2 g ceftriaxone; approximately 83 mg sodium per gram of ceftriaxone activity. No inactive ingredient is listed. The US brand Rocephin is discontinued; live lookup uses current ceftriaxone labels.",
    source: "FDA Prescribing Information, ROCEPHIN (ceftriaxone sodium)",
    sourceRevision: "2014-02-11",
    setId: "7cda60cf-ed56-467c-a731-3f9c5446b4b8",
    links: linksFor("Rocephin", "Ceftriaxone sodium", "small-molecule", "7cda60cf-ed56-467c-a731-3f9c5446b4b8"),
  },
  {
    id: "protonix-iv",
    brandName: "Protonix I.V.",
    genericName: "Pantoprazole sodium",
    aliases: ["protonix", "protonix iv", "pantoloc", "پنتوپرازول", "pantoprazole"],
    kind: "small-molecule",
    dosageForm: "lyo",
    route: "Intravenous",
    admin: "iv",
    strengths: [{ label: "40 mg / vial", advisorStrength: 40 }],
    inactiveIngredients: ["edetate disodium", "sodium hydroxide", "water for injection"],
    phRange: "9.0–10.5 (reconstituted)",
    storage: "See current Protonix I.V. PI.",
    sterilizationMethod: "Aseptic filtration followed by lyophilization.",
    inferredFlags: { hydrolysable: true },
    recommendedRoute: "lyo",
    formulationNotes: "FDA PI: each vial contains 40 mg pantoprazole (equivalent to 45.1 mg pantoprazole sodium), edetate disodium (1 mg) and sodium hydroxide to adjust pH.",
    source: "FDA Prescribing Information, PROTONIX I.V. (pantoprazole sodium)",
    sourceRevision: "2026-11-06",
    setId: "3cde88e6-28f2-4cbe-8c3f-770b05cc0e1b",
    links: linksFor("Protonix I.V.", "Pantoprazole sodium", "small-molecule", "3cde88e6-28f2-4cbe-8c3f-770b05cc0e1b"),
  },
  {
    id: "nexium",
    brandName: "Nexium",
    genericName: "Esomeprazole magnesium",
    aliases: ["nexium", "نکسیوم", "esomeprazole", "اس‌امپرازول", "اسموپرازول"],
    kind: "small-molecule",
    dosageForm: "dr",
    route: "Oral",
    strengths: [
      { label: "20 mg", advisorStrength: 20 },
      { label: "40 mg", advisorStrength: 40 },
    ],
    inactiveIngredients: [
      "glyceryl monostearate",
      "hydroxypropyl cellulose",
      "hypromellose",
      "magnesium stearate",
      "methacrylic acid copolymer type C",
      "polysorbate 80",
      "sugar spheres",
      "talc",
      "triethyl citrate",
    ],
    storage: "See current Nexium PI.",
    sterilizationMethod: "Not sterile. Delayed-release enteric-coated granules in a capsule.",
    inferredFlags: { hydrolysable: true },
    formulationNotes:
      "FDA PI: delayed-release capsules with enteric-coated granules. Inactive ingredients of the granules: glyceryl monostearate 40-55, hydroxypropyl cellulose, hypromellose, magnesium stearate, methacrylic acid copolymer type C, polysorbate 80, sugar spheres, talc and triethyl citrate.",
    source: "FDA Prescribing Information, NEXIUM (esomeprazole magnesium) delayed-release capsules",
    sourceRevision: "2025-12-19",
    setId: "f4853677-1622-4037-688b-fdf533a11d96",
    links: linksFor("Nexium", "Esomeprazole magnesium", "small-molecule", "f4853677-1622-4037-688b-fdf533a11d96"),
  },
  {
    id: "glucophage-xr",
    brandName: "Glucophage XR",
    genericName: "Metformin hydrochloride",
    aliases: ["glucophage xr", "glucophage", "گلوکوفاژ", "metformin", "متفورمین"],
    kind: "small-molecule",
    dosageForm: "er",
    route: "Oral",
    strengths: [
      { label: "500 mg", advisorStrength: 500 },
      { label: "750 mg", advisorStrength: 750 },
    ],
    inactiveIngredients: ["sodium carboxymethyl cellulose", "hypromellose", "microcrystalline cellulose", "magnesium stearate"],
    storage: "See current Glucophage XR PI.",
    sterilizationMethod: "Not sterile. Dual hydrophilic polymer matrix, extended-release tablet.",
    inferredFlags: {},
    recommendedRoute: "wg",
    formulationNotes:
      "FDA PI (2013): GLUCOPHAGE XR 500 mg tablets contain sodium carboxymethyl cellulose, hypromellose, microcrystalline cellulose and magnesium stearate. The 750 mg tablet lists sodium carboxymethyl cellulose, hypromellose and magnesium stearate.",
    source: "FDA Prescribing Information, GLUCOPHAGE XR (metformin hydrochloride) extended-release tablets",
    sourceRevision: "2013-08-06",
    setId: "0b904b8b-5cf7-4595-a62e-4f724a48fec5",
    links: linksFor("Glucophage XR", "Metformin hydrochloride", "small-molecule", "0b904b8b-5cf7-4595-a62e-4f724a48fec5"),
  },
  {
    id: "vigamox",
    brandName: "Vigamox",
    genericName: "Moxifloxacin hydrochloride",
    aliases: ["vigamox", "ویگاموکس", "moxeza", "moxifloxacin", "موکسی‌فلوکساسین"],
    kind: "small-molecule",
    dosageForm: "oph_sol",
    route: "Ophthalmic",
    strengths: [{ label: "0.5% (5 mg/mL)", advisorStrength: 5, fillMl: 3 }],
    inactiveIngredients: ["boric acid", "sodium chloride", "hydrochloric acid", "sodium hydroxide", "purified water"],
    phRange: "approximately 6.8",
    storage: "Store at 2–25 °C.",
    sterilizationMethod: "Aseptic filtration is the usual route for ophthalmic solutions in plastic bottles.",
    inferredFlags: {},
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: Active moxifloxacin 0.5% (5 mg/mL). Inactives: boric acid, purified water and sodium chloride. May also contain hydrochloric acid/sodium hydroxide to adjust pH to approximately 6.8. Preservative-free.",
    source: "FDA Prescribing Information, VIGAMOX (moxifloxacin ophthalmic solution) 0.5%",
    sourceRevision: "2026-01-22",
    setId: "12053b08-7e66-c6f3-e063-6394a90a9cd9",
    links: linksFor("Vigamox", "Moxifloxacin hydrochloride", "small-molecule", "12053b08-7e66-c6f3-e063-6394a90a9cd9"),
  },
  {
    id: "xalatan",
    brandName: "Xalatan",
    genericName: "Latanoprost",
    aliases: ["xalatan", "زالاتان", "latanoprost", "لاتانوپروست"],
    kind: "small-molecule",
    dosageForm: "oph_sol",
    route: "Ophthalmic",
    multiDose: true,
    strengths: [{ label: "0.005% (50 mcg/mL)", advisorStrength: 0.05, fillMl: 2.5 }],
    inactiveIngredients: ["benzalkonium chloride", "sodium chloride", "sodium dihydrogen phosphate monohydrate", "disodium phosphate anhydrous", "water for injection"],
    phRange: "approximately 6.7",
    storage: "Unopened: refrigerate at 2–8 °C. Protect from light.",
    sterilizationMethod: "Aseptic filtration is the usual route for ophthalmic solutions in plastic bottles.",
    inferredFlags: { heat: true },
    recommendedRoute: "af",
    formulationNotes:
      "FDA PI: each mL contains 50 mcg latanoprost. Benzalkonium chloride 0.02% is the preservative. Inactive ingredients: disodium phosphate anhydrous, sodium chloride, sodium dihydrogen phosphate monohydrate and water for injection. Restasis is a different product (ciclosporin emulsion), not latanoprost.",
    source: "FDA Prescribing Information, XALATAN (latanoprost ophthalmic solution) 0.005%",
    sourceRevision: "2023-05-15",
    setId: "a98595b3-9f47-48e0-b18d-550a2095f264",
    links: linksFor("Xalatan", "Latanoprost", "small-molecule", "a98595b3-9f47-48e0-b18d-550a2095f264"),
  },
];

export const REFERENCE_EXAMPLES = ["Mounjaro", "Ozempic", "Humira", "Keytruda", "Veklury", "Glucophage XR"] as const;
