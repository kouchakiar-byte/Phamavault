import { bi, type Bi } from "./math";
import { q3cSolvents, q3dClass, q3dElements, solutes, vitaminForms } from "./engine";

export type FieldKind = "number" | "text" | "list" | "choice";

export type CalcField = {
  id: string;
  kind: FieldKind;
  label: Bi;
  options?: { value: string; label: Bi }[];
};

const n = (id: string, en: string, fa: string): CalcField => ({ id, kind: "number", label: bi(en, fa) });
const t = (id: string, en: string, fa: string): CalcField => ({ id, kind: "text", label: bi(en, fa) });
const l = (id: string, en: string, fa: string): CalcField => ({ id, kind: "list", label: bi(en, fa) });
const c = (id: string, en: string, fa: string, options: { value: string; label: Bi }[]): CalcField => ({
  id, kind: "choice", label: bi(en, fa), options,
});

const opt = (value: string, en: string, fa = en) => ({ value, label: bi(en, fa) });

const saltForms = [
  opt("0", "Claim on the same form (SF = 1)", "ادعای برچسب بر همان فرم (SF = 1)"),
  opt("1", "Amlodipine besylate → amlodipine", "آملودیپین بزیلات ← آملودیپین"),
  opt("2", "Atorvastatin calcium trihydrate → atorvastatin", "آتورواستاتین کلسیم تری‌هیدرات ← آتورواستاتین"),
  opt("3", "Ciprofloxacin HCl monohydrate → ciprofloxacin", "سیپروفلوکساسین HCl مونوهیدرات ← سیپروفلوکساسین"),
  opt("4", "Sertraline HCl → sertraline", "سرترالین HCl ← سرترالین"),
];

const potencyModes = [
  opt("pct", "Assay in % (chemical APIs)", "Assay به درصد (مواد مؤثره شیمیایی)"),
  opt("ugmg", "Potency in µg of active per mg (antibiotics)", "Potency به میکروگرم ماده فعال در هر میلی‌گرم (آنتی‌بیوتیک‌ها)"),
  opt("iumg", "Potency in IU per mg (biologics, some antibiotics)", "Potency به واحد بین‌المللی در هر میلی‌گرم (بیولوژیک‌ها و برخی آنتی‌بیوتیک‌ها)"),
];

const potencyBases = [
  opt("dried", "Dried, anhydrous or solvent-free basis", "بر پایه ماده خشک، بدون آب یا بدون حلال"),
  opt("asis", "As-is basis (no correction)", "بر پایه as is (بدون اصلاح)"),
];

const soluteOptions = solutes.map((s, i) => opt(String(i), s.name));

export const calcFields: Record<string, CalcField[]> = {
  pot: [
    c("p-mode", "How potency is reported", "نحوه گزارش Potency", potencyModes),
    n("p-lc", "Label claim per unit (mg or IU)", "ادعای برچسب در هر واحد (mg یا IU)"),
    n("p-pot", "Assay / potency on the CoA", "Assay یا Potency در برگه آنالیز"),
    c("p-basis", "Basis of the assay", "مبنای گزارش Assay", potencyBases),
    n("p-w", "Water content (KF) or LOD (%)", "مقدار آب (کارل فیشر) یا LOD (%)"),
    n("p-rs", "Residual solvents (%)", "حلال باقیمانده (%)"),
    c("p-salt", "Salt / hydrate form", "فرم نمکی یا هیدرات", saltForms),
    n("p-mws", "MW of the material weighed (g/mol)", "وزن مولکولی ماده توزین‌شده (g/mol)"),
    n("p-mwb", "MW of the form in the label claim (g/mol)", "وزن مولکولی فرم ادعای برچسب (g/mol)"),
    n("p-units", "Batch size (units)", "اندازه بچ (تعداد واحد)"),
  ],
  asy: [
    n("a-lc", "Label claim per unit (mg)", "ادعای برچسب در هر واحد (میلی‌گرم)"),
    c("a-salt", "Salt / hydrate form", "فرم نمکی یا هیدرات", saltForms),
    n("a-mws", "MW of the salt weighed (g/mol)", "وزن مولکولی نمک توزین‌شده (g/mol)"),
    n("a-mwb", "MW of the base in the label claim (g/mol)", "وزن مولکولی باز در ادعای برچسب (g/mol)"),
    n("a-assay", "Assay on the CoA (%)", "Assay در برگه آنالیز (%)"),
    c("a-basis", "Basis of the assay", "مبنای گزارش Assay", potencyBases),
    n("a-lod", "LOD or water content (KF) (%)", "LOD یا مقدار آب (کارل فیشر) (%)"),
    n("a-units", "Batch size (units)", "اندازه بچ (تعداد واحد)"),
  ],
  salt: [
    c("sl-id", "Salt", "نمک", [opt("custom", "Custom salt (enter MW)", "نمک دلخواه (وزن مولکولی را وارد کنید)"), opt("Tofacitinib Citrate", "Tofacitinib Citrate")]),
    n("sl-hw", "Water of crystallisation (H2O per formula unit)", "آب تبلور (تعداد H2O در هر واحد فرمولی)"),
    t("sl-cms", "Salt: molecular formula or MW (g/mol)", "نمک: فرمول مولکولی یا وزن مولکولی (g/mol)"),
    t("sl-cmb", "Active moiety: molecular formula or MW (g/mol)", "Base: فرمول مولکولی یا وزن مولکولی (g/mol)"),
    n("sl-cn", "Molecules of active moiety per salt formula unit (n)", "تعداد مولکول Base در هر واحد فرمولی نمک (n)"),
    c("sl-dir", "Direction", "جهت محاسبه", [opt("b2s", "Active moiety → salt to weigh", "مقدار Base ← مقدار نمک برای توزین"), opt("s2b", "Salt weighed → active moiety", "مقدار نمک ← معادل Base")]),
    n("sl-amt", "Amount (mg)", "مقدار (mg)"),
    n("sl-assay", "Assay of the salt on the CoA (%)", "Assay نمک در برگه آنالیز (%)"),
    c("sl-basis", "Basis of the assay", "مبنای گزارش Assay", [opt("asis", "As-is basis", "بر پایه as is"), opt("dried", "Dried or anhydrous basis", "بر پایه ماده خشک یا بدون آب")]),
    n("sl-lod", "LOD or water (KF) on the CoA (%)", "LOD یا آب (KF) در برگه آنالیز (%)"),
    n("sl-ov", "Overage (%)", "Overage (%)"),
  ],
  bat: [
    n("x-units", "Batch size (units)", "اندازه بچ (تعداد واحد)"),
    n("x-ov", "Manufacturing excess (%)", "اضافه ساخت (%)"),
    l("x-mg", "mg per unit of each ingredient", "میلی‌گرم هر جزء در هر واحد"),
  ],
  hlb: [
    n("h-lo", "HLB of low-HLB emulsifier", "HLB امولسیون‌کننده با HLB پایین"),
    n("h-hi", "HLB of high-HLB emulsifier", "HLB امولسیون‌کننده با HLB بالا"),
    n("h-req", "Required HLB of the oil phase", "HLB موردنیاز فاز روغنی"),
    n("h-mass", "Total emulsifier (g)", "مقدار کل امولسیون‌کننده (گرم)"),
  ],
  flow: [
    n("fl-m", "Powder mass (g)", "جرم پودر (گرم)"),
    n("fl-v0", "Bulk volume V₀ (mL)", "حجم توده V₀ (میلی‌لیتر)"),
    n("fl-vf", "Tapped volume V_f (mL)", "حجم پس از ضربه V_f (میلی‌لیتر)"),
    n("fl-h", "Cone height (cm)", "ارتفاع مخروط (سانتی‌متر)"),
    n("fl-r", "Cone base radius (cm)", "شعاع قاعده مخروط (سانتی‌متر)"),
  ],
  caps: [
    n("cp-fill", "Fill weight per capsule (mg)", "وزن پرکردن هر کپسول (میلی‌گرم)"),
    n("cp-rho", "Blend density (g/mL)", "دانسیته مخلوط (g/mL)"),
  ],
  tab: [
    n("tb-f", "Breaking force F (N)", "نیروی شکست F (نیوتن)"),
    n("tb-d", "Diameter D (mm)", "قطر D (میلی‌متر)"),
    n("tb-t", "Thickness t (mm)", "ضخامت t (میلی‌متر)"),
    n("tb-w", "Tablet weight (mg)", "وزن قرص (میلی‌گرم)"),
    n("tb-rho", "True density (g/cm³)", "دانسیته حقیقی (g/cm³)"),
  ],
  coat: [
    n("co-b", "Core batch weight (kg)", "وزن هسته‌ها در بچ (کیلوگرم)"),
    n("co-wg", "Target weight gain (%)", "افزایش وزن هدف (%)"),
    n("co-sol", "Solids content (% w/w)", "درصد جامد (% وزنی/وزنی)"),
    n("co-eff", "Coating efficiency (%)", "راندمان روکش‌دهی (%)"),
    n("co-rate", "Spray rate (g/min)", "سرعت اسپری (گرم در دقیقه)"),
  ],
  sup: [
    n("s-cap", "Mould capacity (g of base)", "ظرفیت قالب (گرم پایه)"),
    n("s-dose", "Drug per suppository (mg)", "دارو در هر شیاف (میلی‌گرم)"),
    n("s-dv", "Displacement value", "ضریب جابه‌جایی"),
    n("s-n", "Number of suppositories", "تعداد شیاف"),
    n("s-ov", "Extra units for losses (%)", "اضافه برای اتلاف (%)"),
  ],
  wv: [
    c("wv-form", "Dosage form", "شکل دارویی", [
      opt("tab", "Tablets, uncoated or film-coated", "قرص بدون روکش یا روکش فیلمی"),
      opt("cap", "Capsules, single-dose granules or powders", "کپسول، گرانول یا پودر تک‌دوز"),
      opt("par", "Powders for parenteral use", "پودر تزریقی"),
      opt("sup", "Suppositories and pessaries", "شیاف و شیاف واژینال"),
    ]),
    l("wv-x", "Masses of 20 units (mg)", "وزن 20 واحد (میلی‌گرم)"),
  ],
  fri: [
    n("fr-m", "Mass of one tablet (mg)", "وزن یک قرص (میلی‌گرم)"),
    n("fr-w1", "Mass before the test W₁ (g)", "وزن پیش از آزمون W₁ (گرم)"),
    n("fr-w2", "Mass after 100 rotations W₂ (g)", "وزن پس از 100 دور W₂ (گرم)"),
  ],
  moist: [
    n("mo-m", "Current mass of the wet material (kg)", "وزن فعلی ماده مرطوب (کیلوگرم)"),
    n("mo-x0", "Current moisture, LOD wet basis (%)", "رطوبت فعلی، LOD بر پایه وزن مرطوب (%)"),
    n("mo-xt", "Target moisture, LOD wet basis (%)", "رطوبت هدف، LOD بر پایه وزن مرطوب (%)"),
  ],
  maco: [
    n("ma-pde", "Product A: PDE / ADE (mg/day)", "محصول A: PDE یا ADE (میلی‌گرم در روز)"),
    n("ma-std", "Product A: smallest therapeutic daily dose (mg)", "محصول A: کمترین دوز درمانی روزانه (میلی‌گرم)"),
    n("ma-sf", "Safety factor for the dose criterion", "ضریب اطمینان معیار دوز"),
    n("ma-mbs", "Product B: minimum batch size (kg)", "محصول B: کوچک‌ترین اندازه بچ (کیلوگرم)"),
    n("ma-mdd", "Product B: maximum daily dose (mg)", "محصول B: حداکثر دوز روزانه (میلی‌گرم)"),
    n("ma-area", "Shared product-contact surface (cm²)", "سطح مشترک در تماس با محصول (سانتی‌متر مربع)"),
    n("ma-swab", "Swabbed area (cm²)", "سطح نمونه‌برداری‌شده با Swab (cm²)"),
    n("ma-vext", "Swab extraction volume (mL)", "حجم استخراج Swab (mL)"),
    n("ma-rec", "Swab recovery (%)", "Recovery نمونه‌برداری Swab (%)"),
    n("ma-rinse", "Final rinse volume (L)", "حجم شست‌وشوی نهایی (لیتر)"),
  ],
  yld: [
    n("yd-th", "Theoretical quantity", "مقدار تئوری"),
    n("yd-good", "Good output", "محصول قابل‌قبول"),
    n("yd-qc", "QC and retention samples", "نمونه‌های کنترل کیفیت و نگهداری"),
    n("yd-rej", "Rejects", "ضایعات مردودی"),
    n("yd-loss", "Documented process losses", "افت مستند فرایند"),
    n("yd-ymin", "Minimum yield (%)", "حداقل بازده (%)"),
    n("yd-rmin", "Reconciliation lower limit (%)", "حد پایین تطبیق مقادیر (%)"),
    n("yd-rmax", "Reconciliation upper limit (%)", "حد بالای تطبیق مقادیر (%)"),
  ],
  samp: [n("sp-n", "Number of containers (N)", "تعداد ظروف محموله (N)")],
  iso: [
    n("i-c", "Drug concentration (% w/v)", "غلظت دارو (% وزنی/حجمی)"),
    n("i-e", "Sodium chloride equivalent (E)", "معادل سدیم کلراید (E)"),
    n("i-v", "Volume to prepare (mL)", "حجم ساخت (میلی‌لیتر)"),
    n("i-ea", "E of the tonicity agent", "E ماده تنظیم‌کننده"),
  ],
  fpd: [
    n("fp-c", "Drug concentration (% w/v)", "غلظت دارو (% وزنی/حجمی)"),
    n("fp-d1", "Freezing-point depression of a 1% drug solution (°C)", "کاهش نقطه انجماد محلول 1% دارو (درجه سانتی‌گراد)"),
    n("fp-v", "Volume to prepare (mL)", "حجم ساخت (میلی‌لیتر)"),
    n("fp-b", "ΔTf of a 1% solution of the agent (°C)", "ΔTf محلول 1% ماده تنظیم‌کننده (درجه)"),
  ],
  osm: [
    c("os-s1", "Solute 1", "ماده 1", soluteOptions), n("os-c1", "Solute 1 (mg/mL)", "ماده 1 (mg/mL)"),
    c("os-s2", "Solute 2", "ماده 2", soluteOptions), n("os-c2", "Solute 2 (mg/mL)", "ماده 2 (mg/mL)"),
    c("os-s3", "Solute 3", "ماده 3", soluteOptions), n("os-c3", "Solute 3 (mg/mL)", "ماده 3 (mg/mL)"),
    c("os-s4", "Solute 4", "ماده 4", soluteOptions), n("os-c4", "Solute 4 (mg/mL)", "ماده 4 (mg/mL)"),
  ],
  buf: [
    n("b-pka", "pKa", "pKa"), n("b-ph", "Target pH", "pH هدف"),
    n("b-c", "Total buffer concentration (mM)", "غلظت کل بافر (میلی‌مولار)"),
    n("b-v", "Volume (mL)", "حجم (میلی‌لیتر)"),
    n("b-mwa", "MW of the acid form (g/mol)", "وزن مولکولی فرم اسیدی (g/mol)"),
    n("b-mwb", "MW of the base form (g/mol)", "وزن مولکولی فرم بازی (g/mol)"),
    n("b-za", "Charge of the acid form (z)", "بار الکتریکی فرم اسیدی (z)"),
  ],
  bcap: [
    n("c-pka", "pKa", "pKa"), n("c-ph", "Buffer pH", "pH بافر"),
    n("c-c", "Total buffer concentration (mM)", "غلظت کل بافر (میلی‌مولار)"),
    n("c-v", "Volume (mL)", "حجم (میلی‌لیتر)"),
    n("c-base", "Strong base added (mmol)", "باز قوی افزوده‌شده (میلی‌مول)"),
    n("c-acid", "Strong acid added (mmol)", "اسید قوی افزوده‌شده (میلی‌مول)"),
  ],
  dil: [
    n("d-hi", "Higher strength", "غلظت بالاتر"),
    n("d-lo", "Lower strength (0 for a plain diluent)", "غلظت پایین‌تر (برای حلال خالص 0)"),
    n("d-t", "Target strength", "غلظت هدف"),
    n("d-q", "Final quantity", "مقدار نهایی"),
  ],
  conc: [
    n("cn-x", "Concentration", "غلظت"),
    c("cn-unit", "Unit", "واحد", [
      opt("pct", "% w/v (g/100 mL)", "% w/v (گرم در 100 میلی‌لیتر)"),
      opt("mgml", "mg/mL"), opt("ugml", "µg/mL"), opt("ppm", "ppm (mg/L)"),
      opt("molar", "mol/L (M)"), opt("mm", "mmol/L (mM)"), opt("ratio", "Ratio strength 1 : x", "نسبت 1 : x"),
    ]),
    n("cn-mw", "Molecular weight (g/mol)", "وزن مولکولی (g/mol)"),
  ],
  meq: [
    n("m-mw", "Molecular weight (g/mol)", "وزن مولکولی (g/mol)"),
    n("m-val", "Valence", "ظرفیت"),
    n("m-amt", "Amount", "مقدار"),
    c("m-unit", "Unit of the amount", "واحد مقدار", [opt("mg", "mg"), opt("mmol", "mmol"), opt("mEq", "mEq")]),
  ],
  vit: [
    c("v-form", "Vitamin and chemical form", "ویتامین و فرم شیمیایی", vitaminForms.map((f, i) => opt(String(i), f.name))),
    n("v-amt", "Amount", "مقدار"),
    c("v-unit", "Unit of the amount", "واحد مقدار", [opt("IU", "IU"), opt("µg", "µg"), opt("mg", "mg"), opt("g", "g")]),
  ],
  kin: [
    c("kn-ord", "Reaction order", "مرتبه واکنش", [opt("1", "First order", "مرتبه اول"), opt("0", "Zero order", "مرتبه صفر")]),
    n("kn-k", "Rate constant k₁ at T₁", "ثابت سرعت k₁ در دمای T₁"),
    n("kn-t1", "T₁ (°C)", "T₁ (درجه سانتی‌گراد)"),
    n("kn-ea", "Activation energy Ea (kJ/mol)", "انرژی فعال‌سازی Ea (کیلوژول بر مول)"),
    n("kn-t2", "T₂ (°C)", "T₂ (درجه سانتی‌گراد)"),
    n("kn-c0", "Initial content (% of label)", "مقدار اولیه (% ادعای برچسب)"),
    n("kn-lim", "Lower specification limit (%)", "حد پایین Specification (%)"),
  ],
  mkt: [
    l("mk-t", "Temperatures (°C)", "دماها (درجه سانتی‌گراد)"),
    n("mk-h", "Activation energy ΔH (kJ/mol)", "انرژی فعال‌سازی ΔH (کیلوژول بر مول)"),
  ],
  q1e: [
    l("q1-t", "Time points (months)", "نقاط زمانی (ماه)"),
    l("q1-y", "Results at each time point", "نتیجه هر نقطه زمانی"),
    c("q1-dir", "Attribute", "نوع ویژگی", [opt("down", "Decreasing (lower limit)", "کاهشی (حد پایین)"), opt("up", "Increasing (upper limit)", "افزایشی (حد بالا)")]),
    n("q1-spec", "Acceptance criterion", "معیار پذیرش"),
  ],
  hplc: [
    n("hp-au", "Mean peak area of the sample", "میانگین سطح پیک نمونه"),
    n("hp-as", "Mean peak area of the standard", "میانگین سطح پیک استاندارد"),
    n("hp-ws", "Standard weighed (mg)", "وزن استاندارد (میلی‌گرم)"),
    n("hp-vs", "Standard dilution volume (mL)", "حجم کل رقت استاندارد (میلی‌لیتر)"),
    n("hp-p", "Standard potency, as is (%)", "خلوص استاندارد، as is (%)"),
    n("hp-wu", "Sample powder weighed (mg)", "وزن پودر نمونه (میلی‌گرم)"),
    n("hp-vu", "Sample dilution volume (mL)", "حجم کل رقت نمونه (میلی‌لیتر)"),
    n("hp-avg", "Average unit weight (mg)", "میانگین وزن هر واحد (میلی‌گرم)"),
    n("hp-lc", "Label claim (mg per unit)", "ادعای برچسب (میلی‌گرم در هر واحد)"),
  ],
  imp: [
    n("im-ai", "Impurity peak area", "سطح پیک ناخالصی"),
    n("im-as", "Peak area of the diluted standard", "سطح پیک استاندارد رقیق‌شده"),
    n("im-cs", "Diluted standard concentration (mg/mL)", "غلظت استاندارد رقیق‌شده (mg/mL)"),
    n("im-cu", "Sample concentration (mg/mL)", "غلظت نمونه (mg/mL)"),
    n("im-rrf", "Relative response factor (RRF)", "ضریب پاسخ نسبی (RRF)"),
    n("im-lim", "Specification limit (%)", "حد Specification (%)"),
  ],
  uv: [
    n("uv-a", "Measured absorbance A", "جذب اندازه‌گیری‌شده A"),
    n("uv-a1", "Specific absorbance A(1%, 1 cm)", "جذب ویژه A(1%, 1 cm)"),
    n("uv-b", "Path length (cm)", "طول مسیر نور (سانتی‌متر)"),
    n("uv-v", "Total dilution volume (mL)", "حجم کل رقت نمونه (میلی‌لیتر)"),
    n("uv-exp", "Expected amount (mg)", "مقدار مورد انتظار (میلی‌گرم)"),
    n("uv-mw", "Molecular weight (g/mol)", "وزن مولکولی (g/mol)"),
  ],
  tit: [
    c("ti-mode", "Type of titration", "نوع تیتراسیون", [opt("direct", "Direct titration", "تیتراسیون مستقیم"), opt("back", "Back titration", "تیتراسیون برگشتی")]),
    n("ti-w", "Sample weight (mg)", "وزن نمونه (میلی‌گرم)"),
    n("ti-v", "Titrant volume for the sample (mL)", "حجم تیترانت نمونه (میلی‌لیتر)"),
    n("ti-vb", "Titrant volume for the blank (mL)", "حجم تیترانت بلانک (میلی‌لیتر)"),
    n("ti-m", "Actual molarity (M)", "مولاریته واقعی (M)"),
    n("ti-mn", "Nominal molarity (M)", "مولاریته اسمی (M)"),
    n("ti-e", "Equivalence (mg/mL)", "هم‌ارزی (میلی‌گرم بر میلی‌لیتر)"),
    n("ti-lod", "Water or LOD (%)", "رطوبت یا LOD (%)"),
  ],
  kf: [
    n("kf-sw", "KF standard: water (mg)", "استاندارد KF: مقدار آب (میلی‌گرم)"),
    n("kf-sv", "KF standard: reagent (mL)", "استاندارد KF: معرف (میلی‌لیتر)"),
    n("kf-w", "Sample weight (mg)", "وزن نمونه (میلی‌گرم)"),
    n("kf-v", "Reagent consumed (mL)", "معرف مصرفی (میلی‌لیتر)"),
    n("kf-w1", "LOD: weight before drying (g)", "LOD: وزن پیش از خشک کردن (گرم)"),
    n("kf-w2", "LOD: weight after drying (g)", "LOD: وزن پس از خشک کردن (گرم)"),
  ],
  sst: [
    n("ss-t1", "Retention time, peak 1 (min)", "زمان بازداری پیک 1 (دقیقه)"),
    n("ss-t2", "Retention time, peak 2 (min)", "زمان بازداری پیک 2 (دقیقه)"),
    n("ss-w1", "Width at half height, peak 1 (min)", "پهنای پیک 1 در نصف ارتفاع (دقیقه)"),
    n("ss-w2", "Width at half height, peak 2 (min)", "پهنای پیک 2 در نصف ارتفاع (دقیقه)"),
    n("ss-w05", "Peak 2 width at 5% height (min)", "پهنای پیک 2 در 5% ارتفاع (دقیقه)"),
    n("ss-f", "Front half-width at 5% height (min)", "نیم‌پهنای جلویی در 5% ارتفاع (دقیقه)"),
    l("ss-areas", "Peak areas of replicate injections", "سطح پیک تزریق‌های تکراری"),
  ],
  lin: [
    l("ln-x", "Concentrations (x)", "غلظت‌ها (x)"),
    l("ln-y", "Responses (y)", "پاسخ‌ها (y)"),
  ],
  std: [
    n("sd-e", "mg of standard per mL of 1 M titrant", "میلی‌گرم استاندارد به ازای هر میلی‌لیتر تیترانت 1 مولار"),
    n("sd-nom", "Nominal molarity (M)", "مولاریته اسمی (M)"),
    n("sd-w", "Mass of primary standard (mg)", "وزن استاندارد اولیه (میلی‌گرم)"),
    n("sd-p", "Purity of the standard (%)", "خلوص استاندارد (%)"),
    n("sd-v", "Titrant volume (mL)", "حجم تیترانت (میلی‌لیتر)"),
    n("sd-b", "Blank (mL)", "بلانک (میلی‌لیتر)"),
    l("sd-rep", "Replicate molarities (optional)", "مولاریته‌های تکراری (اختیاری)"),
  ],
  rot: [
    c("ro-mode", "Sample", "نمونه", [opt("sol", "Solution", "محلول"), opt("neat", "Neat liquid", "مایع خالص")]),
    n("ro-a", "Observed angle α (°)", "زاویه مشاهده‌شده α (درجه)"),
    n("ro-ab", "Blank reading (°)", "قرائت بلانک (درجه)"),
    n("ro-l", "Path length l (dm)", "طول مسیر l (دسی‌متر)"),
    n("ro-w", "Sample mass (g)", "وزن نمونه (گرم)"),
    n("ro-vol", "Volume of solution (mL)", "حجم محلول (میلی‌لیتر)"),
    n("ro-lod", "Water or LOD (%)", "آب یا LOD (%)"),
    n("ro-rho", "Density (g/mL)", "چگالی (گرم بر میلی‌لیتر)"),
    n("ro-min", "Monograph lower limit", "حد پایین مونوگراف"),
    n("ro-max", "Monograph upper limit", "حد بالای مونوگراف"),
  ],
  q3c: [
    c("rs-sol", "Solvent", "حلال", q3cSolvents.map((s, i) => opt(String(i), s[0], s[1]))),
    n("rs-pde", "PDE (mg/day)", "PDE (میلی‌گرم در روز)"),
    n("rs-dose", "Maximum daily dose (g/day)", "حداکثر دوز روزانه (گرم در روز)"),
    l("rs-m", "Option 2: daily mass of every component (g/day)", "روش 2: مقدار روزانه همه اجزا (گرم در روز)"),
    l("rs-ppm", "Option 2: concentration in each component (ppm)", "روش 2: غلظت در هر جزء (ppm)"),
  ],
  q3d: [
    c("q3-el", "Element", "عنصر", q3dElements.map(([s, en, fa]) => opt(s, `${en} (${s}) · class ${q3dClass[s]}`, `${fa} (${s}) · کلاس ${q3dClass[s]}`))),
    c("q3-route", "Route", "راه تجویز", [opt("oral", "Oral", "خوراکی"), opt("par", "Parenteral", "تزریقی"), opt("inh", "Inhalation", "استنشاقی")]),
    n("q3-dose", "Maximum daily dose (g/day)", "حداکثر دوز روزانه (گرم در روز)"),
    n("q3-c", "Concentration (µg/g)", "غلظت (میکروگرم بر گرم)"),
  ],
  nitro: [
    n("ni-ai", "Acceptable intake AI (ng/day)", "دریافت قابل قبول AI (نانوگرم در روز)"),
    n("ni-mdd", "Maximum daily dose (mg/day)", "حداکثر دوز روزانه (میلی‌گرم در روز)"),
    n("ni-c", "Measured level (ppm)", "مقدار اندازه‌گیری‌شده (ppm)"),
  ],
  lodq: [
    l("lq-x", "Concentrations", "غلظت‌ها"),
    l("lq-y", "Responses", "پاسخ‌ها"),
    c("lq-basis", "σ taken from", "مبنای σ", [opt("res", "Residual SD of the regression", "انحراف معیار باقیمانده رگرسیون"), opt("int", "SD of the y-intercept", "انحراف معیار عرض از مبدأ")]),
  ],
  cpk: [
    l("ck-x", "Results", "نتایج"),
    n("ck-lsl", "Lower specification limit (LSL)", "حد پایین Specification (LSL)"),
    n("ck-usl", "Upper specification limit (USL)", "حد بالای Specification (USL)"),
  ],
  diss: [
    n("ds-lc", "Label claim (mg per unit)", "ادعای برچسب (میلی‌گرم در هر واحد)"),
    n("ds-v", "Medium volume (mL)", "حجم Medium (mL)"),
    n("ds-s", "Sample volume withdrawn (mL)", "حجم نمونه برداشته‌شده (میلی‌لیتر)"),
    c("ds-rep", "Medium replacement", "جایگزینی Medium", [opt("yes", "Replaced", "جایگزین می‌شود"), opt("no", "Not replaced", "جایگزین نمی‌شود")]),
    l("ds-t", "Time points (min)", "زمان‌های نمونه‌برداری (دقیقه)"),
    l("ds-c", "Concentration (mg/mL)", "غلظت (mg/mL)"),
  ],
  f2: [
    l("f2-r", "Reference: mean % dissolved", "مرجع: میانگین درصد انحلال"),
    l("f2-t", "Test: mean % dissolved", "آزمون: میانگین درصد انحلال"),
  ],
  udu: [l("ud-x", "Individual contents, % of label (10 or 30 units)", "مقدار تک‌تک واحدها، % ادعای برچسب (10 یا 30 واحد)")],
  eli: [
    c("el-route", "Route", "راه تجویز", [
      opt("par", "Parenteral (K = 5.0 EU/kg)", "تزریقی (K = 5.0 EU/kg)"),
      opt("it", "Intrathecal (K = 0.2 EU/kg)", "اینتراتکال (K = 0.2 EU/kg)"),
      opt("rad", "Radiopharmaceutical, parenteral", "رادیوداروی تزریقی"),
      opt("radit", "Radiopharmaceutical, intrathecal", "رادیوداروی اینتراتکال"),
      opt("custom", "Other K (EU/kg)", "K دیگر (EU/kg)"),
    ]),
    n("el-k", "K (EU/kg)", "K (EU/kg)"),
    c("el-unit", "Dose unit", "واحد دوز", [opt("mg", "mg"), opt("mL", "mL"), opt("U", "Units")]),
    n("el-dose", "Maximum dose in one hour", "حداکثر دوز در یک ساعت"),
    n("el-mass", "Body mass (kg)", "وزن بدن (کیلوگرم)"),
    n("el-v", "Maximum recommended dose V (mL)", "حداکثر دوز توصیه‌شده V (میلی‌لیتر)"),
    n("el-c", "Concentration of the test solution (per mL)", "غلظت محلول آزمون (در هر میلی‌لیتر)"),
    n("el-lam", "Lysate sensitivity λ (EU/mL)", "حساسیت لیزات λ (EU/mL)"),
  ],
  lal: [
    l("la-c", "Standard concentrations (EU/mL)", "غلظت‌های استاندارد (EU/mL)"),
    l("la-t", "Mean reaction times (s)", "میانگین زمان واکنش (ثانیه)"),
    n("la-ts", "Sample reaction time (s)", "زمان واکنش نمونه (ثانیه)"),
    n("la-tp", "Spiked sample reaction time (s)", "زمان واکنش نمونه اسپایک‌شده (ثانیه)"),
    n("la-sp", "Endotoxin spike (EU/mL)", "اندوتوکسین اسپایک‌شده (EU/mL)"),
    n("la-d", "Dilution factor", "ضریب رقت"),
    n("la-lim", "Endotoxin limit (EU/mL; 0 = not checked)", "حد اندوتوکسین (EU/mL؛ صفر = بدون مقایسه)"),
    c("la-control", "Negative control", "کنترل منفی", [
      opt("unknown", "Not entered", "وارد نشده"),
      opt("pass", "Meets the criterion", "منطبق با معیار"),
      opt("fail", "Does not meet the criterion", "نامنطبق با معیار"),
    ]),
  ],
  gel: [
    n("ge-lam", "Labelled lysate sensitivity λ (EU/mL)", "حساسیت برچسب لیزات λ (EU/mL)"),
    l("ge-w", "End-points in water (EU/mL)", "نقطه‌های پایانی در آب (EU/mL)"),
    l("ge-p", "End-points in the product (EU/mL)", "نقطه‌های پایانی در فرآورده (EU/mL)"),
    n("ge-d", "Limit-test dilution", "رقت آزمون حدی"),
  ],
  f0: [
    l("f0-t", "Product temperatures (°C)", "دمای محصول (درجه سانتی‌گراد)"),
    n("f0-dt", "Interval Δt (min)", "فاصله Δt (دقیقه)"),
    n("f0-z", "z-value (°C)", "مقدار z (درجه سانتی‌گراد)"),
    n("f0-ref", "Reference temperature (°C)", "دمای مرجع (درجه سانتی‌گراد)"),
  ],
  sal: [
    n("sa-n0", "Initial count N₀", "تعداد اولیه N₀"),
    n("sa-n", "Survivors N", "تعداد زنده‌مانده N"),
    n("sa-t", "Exposure time (min)", "زمان مواجهه (دقیقه)"),
    n("sa-d", "D-value (min)", "مقدار D (دقیقه)"),
    n("sa-f", "Lethality F (min)", "کشندگی F (دقیقه)"),
    n("sa-b", "Bioburden per unit", "بار میکروبی هر واحد"),
  ],
  ach: [
    n("ac-l", "Room length (m)", "طول اتاق (متر)"),
    n("ac-w", "Room width (m)", "عرض اتاق (متر)"),
    n("ac-h", "Room height (m)", "ارتفاع اتاق (متر)"),
    n("ac-q", "Supply air flow", "دبی هوای ورودی"),
    c("ac-unit", "Air flow unit", "واحد دبی هوا", [opt("m3h", "m³/h"), opt("cfm", "CFM")]),
  ],
  cfu: [
    c("cf-type", "Count", "نوع شمارش", [opt("tamc", "TAMC"), opt("tymc", "TYMC")]),
    l("cf-counts", "Colonies per plate", "تعداد کلنی در هر پلیت"),
    n("cf-dil", "Dilution factor", "ضریب رقت"),
    n("cf-vol", "Volume plated (mL)", "حجم کشت‌داده‌شده (میلی‌لیتر)"),
    c("cf-unit", "Result", "نتیجه", [opt("g", "per g", "در هر گرم"), opt("mL", "per mL", "در هر میلی‌لیتر")]),
    c("cf-lim", "Acceptance criterion", "معیار پذیرش", [opt("1", "10¹ cfu"), opt("2", "10² cfu"), opt("3", "10³ cfu"), opt("4", "10⁴ cfu")]),
  ],
  bsa: [
    n("bs-h", "Height (cm)", "قد (سانتی‌متر)"),
    n("bs-w", "Weight (kg)", "وزن (کیلوگرم)"),
    c("bs-sex", "Sex", "جنس", [opt("m", "Male", "مرد"), opt("f", "Female", "زن")]),
  ],
  crcl: [
    n("cr-age", "Age (years)", "سن (سال)"),
    c("cr-sex", "Sex", "جنس", [opt("m", "Male", "مرد"), opt("f", "Female", "زن")]),
    n("cr-w", "Weight (kg)", "وزن (کیلوگرم)"),
    n("cr-h", "Height (cm)", "قد (سانتی‌متر)"),
    n("cr-scr", "Serum creatinine", "کراتینین سرم"),
    c("cr-unit", "Creatinine unit", "واحد کراتینین", [opt("mgdl", "mg/dL"), opt("umol", "µmol/L")]),
    c("cr-wt", "Weight for Cockcroft–Gault", "وزن مبنای کاکرافت–گالت", [
      opt("actual", "Actual body weight", "وزن واقعی"),
      opt("ideal", "Ideal body weight", "وزن ایده‌آل"),
      opt("adjusted", "Adjusted body weight", "وزن اصلاح‌شده"),
    ]),
  ],
  inf: [
    c("in-mode", "Ordered dose", "دوز دستورشده", [opt("mgh", "mg/h"), opt("mcgkgmin", "µg/kg/min"), opt("uh", "units/h")]),
    n("in-amt", "Drug in the bag", "مقدار دارو در کیسه"),
    n("in-vol", "Bag volume (mL)", "حجم کیسه (میلی‌لیتر)"),
    n("in-rate", "Ordered dose rate", "سرعت دوز دستورشده"),
    n("in-w", "Patient weight (kg)", "وزن بیمار (کیلوگرم)"),
    c("in-df", "Drop factor", "ضریب قطره", [opt("10", "10 drops/mL", "10 قطره در میلی‌لیتر"), opt("15", "15 drops/mL", "15 قطره در میلی‌لیتر"), opt("20", "20 drops/mL", "20 قطره در میلی‌لیتر"), opt("60", "60 drops/mL", "60 قطره در میلی‌لیتر")]),
  ],
  pk: [
    n("pk-c1", "Concentration C₁ (mg/L)", "غلظت C₁ (میلی‌گرم در لیتر)"),
    n("pk-t1", "Time of C₁ (h)", "زمان C₁ (ساعت)"),
    n("pk-c2", "Concentration C₂ (mg/L)", "غلظت C₂ (میلی‌گرم در لیتر)"),
    n("pk-t2", "Time of C₂ (h)", "زمان C₂ (ساعت)"),
    n("pk-vd", "Volume of distribution Vd (L)", "حجم توزیع Vd (لیتر)"),
    n("pk-f", "Bioavailability F (0–1)", "فراهمی زیستی F (0 تا 1)"),
    n("pk-d", "Maintenance dose (mg)", "دوز نگهدارنده (میلی‌گرم)"),
    n("pk-tau", "Dosing interval τ (h)", "فاصله دوز τ (ساعت)"),
    n("pk-ct", "Target average concentration (mg/L)", "غلظت میانگین هدف (میلی‌گرم در لیتر)"),
  ],
  hed: [
    c("hd-sp", "Species", "گونه حیوان", [
      opt("mouse", "Mouse (Km = 3)", "موش سوری (Km = 3)"), opt("hamster", "Hamster (Km = 5)", "همستر (Km = 5)"),
      opt("rat", "Rat (Km = 6)", "موش صحرایی (Km = 6)"), opt("ferret", "Ferret (Km = 7)", "راسو (Km = 7)"),
      opt("guinea", "Guinea pig (Km = 8)", "خوکچه هندی (Km = 8)"), opt("rabbit", "Rabbit (Km = 12)", "خرگوش (Km = 12)"),
      opt("dog", "Dog (Km = 20)", "سگ (Km = 20)"), opt("monkey", "Monkey (Km = 12)", "میمون (Km = 12)"),
      opt("marmoset", "Marmoset (Km = 6)", "مارموست (Km = 6)"), opt("squirrel", "Squirrel monkey (Km = 7)", "میمون سنجابی (Km = 7)"),
      opt("baboon", "Baboon (Km = 20)", "بابون (Km = 20)"), opt("micropig", "Micro-pig (Km = 27)", "میکروپیگ (Km = 27)"),
      opt("minipig", "Mini-pig (Km = 35)", "مینی‌پیگ (Km = 35)"),
    ]),
    n("hd-dose", "Animal NOAEL (mg/kg)", "NOAEL حیوانی (میلی‌گرم بر کیلوگرم)"),
    n("hd-sf", "Safety factor", "ضریب اطمینان"),
    n("hd-bw", "Human body weight (kg)", "وزن انسان (کیلوگرم)"),
  ],
};

export const saltFormPresets: Record<string, [string, string]> = {
  "0": ["1", "1"],
  "1": ["567.05", "408.88"],
  "2": ["604.70", "558.64"],
  "3": ["385.82", "331.34"],
  "4": ["342.69", "306.23"],
};
