import { bi, type Bi } from "@/i18n/bi";
import { oralQuinolones, quinoloneEffect, quinoloneTiming, sjwClopidogrel, sjwVoriconazole, type Ref as DrugRef } from "@/data/interactions";
import { attachEvidence, type EvidenceFields, type RuleRef } from "@/data/supplement-evidence";

export type { RuleRef };

/*
 * Interactions of supplement and herbal ingredients with medicines, written between an
 * ingredient and a drug class or a drug, so a product is checked through what it contains.
 * Compiled Dey 1405 (December 2026) from the interaction sections of FDA product labels
 * (DailyMed), the Memorial Sloan Kettering herb monographs, NCCIH, the EMA herbal
 * monographs and NIH ODS. `evidence` says how well each one is supported:
 *   label        stated in an official product label
 *   clinical     human studies or case reports
 *   theoretical  laboratory data or pharmacology only
 * Ingredient ids are those of supplement-ingredients.json.
 */

export type SupplementSeverity = "contraindicated" | "major" | "moderate" | "minor";
export type Evidence = "label" | "clinical" | "theoretical";

export type IngredientRule = {
  id: string;
  ing: string[];
  to: DrugRef[];
  drugs: Bi;
  severity: SupplementSeverity;
  evidence: Evidence;
  effect: Bi;
  action: Bi;
  refs: RuleRef[];
  /** This intestinal absorption/timing rule is applicable only to the oral medicine. */
  oralOnly?: boolean;
  /** Present when the cited interaction depends on a daily amount the brand row does not record. */
  dose?: { note: Bi };
} & EvidenceFields;

/** Medicines that matter for supplements but are not in the drug–drug checker, which must not appear to clear them. */
export const extraDrugs: { id: string; en: string; fa: string; aliases?: string[] }[] = [
  { id: "levodopa", en: "Levodopa / carbidopa", fa: "لوودوپا / کاربیدوپا", aliases: ["levodopa", "carbidopa", "sinemet", "madopar", "لوودوپا", "سینمت", "مادوپار"] },
  { id: "isotretinoin", en: "Isotretinoin", fa: "ایزوترتینوئین", aliases: ["roaccutane", "راکوتان", "آکوتان"] },
  { id: "acitretin", en: "Acitretin", fa: "آسیترتین", aliases: ["neotigason", "نئوتیگازون"] },
  { id: "orlistat", en: "Orlistat", fa: "اورلیستات", aliases: ["xenical", "زنیکال"] },
  { id: "nadolol", en: "Nadolol", fa: "نادولول" },
  { id: "mycophenolate", en: "Mycophenolate", fa: "مایکوفنولات", aliases: ["cellcept", "سل‌سپت"] },
  { id: "sirolimus", en: "Sirolimus", fa: "سیرولیموس" },
  { id: "nifedipine", en: "Nifedipine", fa: "نیفدیپین" },
  { id: "felodipine", en: "Felodipine", fa: "فلودیپین" },
  { id: "methimazole", en: "Methimazole / propylthiouracil", fa: "متی‌مازول / پروپیل‌تیواوراسیل", aliases: ["methimazole", "carbimazole", "propylthiouracil", "ptu", "متی مازول", "پروپیل تیواوراسیل"] },
  { id: "cefdinir", en: "Cefdinir", fa: "سفدینیر" },
  { id: "biktarvy", en: "Biktarvy (bictegravir / emtricitabine / tenofovir alafenamide)", fa: "بیکتاروی (بیکتگراویر / امتریسیتابین / تنوفوویر آلافنامید)", aliases: ["بیکتاروی", "بیکتگراویر", "bictegravir", "Biktarvy"] },
  { id: "dolutegravir", en: "Dolutegravir", fa: "دولوتگراویر" },
  { id: "eltrombopag", en: "Eltrombopag", fa: "الترومبوپاگ" },
  { id: "penicillamine", en: "Penicillamine", fa: "پنی‌سیلامین" },
  { id: "hivpi", en: "HIV protease inhibitors (saquinavir, darunavir)", fa: "مهارکننده‌های پروتئاز HIV (ساکویناویر، داروناویر)", aliases: ["saquinavir", "darunavir", "atazanavir", "ساکویناویر", "داروناویر", "آتازاناویر"] },
  { id: "efavirenz", en: "Efavirenz", fa: "افاویرنز" },
  { id: "dopamineagonist", en: "Dopamine agonists (bromocriptine, cabergoline, pramipexole)", fa: "آگونیست‌های دوپامین (بروموکریپتین، کابرگولین، پرامی‌پکسول)", aliases: ["bromocriptine", "cabergoline", "pramipexole", "بروموکریپتین", "کابرگولین", "پرامی پکسول"] },
  { id: "anticholinergic", en: "Antimuscarinics (trihexyphenidyl, oxybutynin, hyoscine)", fa: "داروهای آنتی‌موسکارینی (تری‌هگزی‌فنیدیل، اکسی‌بوتینین، هیوسین)", aliases: ["trihexyphenidyl", "oxybutynin", "hyoscine", "tolterodine", "تری هگزی فنیدیل", "اکسی بوتینین", "هیوسین", "تولترودین"] },
  { id: "donepezil", en: "Cholinesterase inhibitors (donepezil, rivastigmine)", fa: "مهارکننده‌های کولین‌استراز (دونپزیل، ریواستیگمین)", aliases: ["donepezil", "rivastigmine", "galantamine", "دونپزیل", "ریواستیگمین", "گالانتامین"] },
  { id: "capecitabine", en: "Capecitabine / fluorouracil", fa: "کاپسیتابین / فلوئورواوراسیل", aliases: ["capecitabine", "xeloda", "fluorouracil", "کاپسیتابین", "زلودا"] },
  { id: "imatinib", en: "Imatinib", fa: "ایماتینیب", aliases: ["gleevec", "گلیوک"] },
  { id: "irinotecan", en: "Irinotecan / docetaxel", fa: "ایرینوتکان / دوستاکسل", aliases: ["irinotecan", "docetaxel", "ایرینوتکان", "دوستاکسل"] },
];

const dm = (name: string, setid: string): RuleRef => ({ kind: "fda-label", label: `FDA label — ${name}`, url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}` });
const msk = (name: string, slug: string): RuleRef => ({ kind: "mskcc", label: `MSKCC — ${name}`, url: `https://www.mskcc.org/cancer-care/integrative-medicine/herbs/${slug}` });
const nccih = (name: string, slug: string): RuleRef => ({ kind: "nccih", label: `NCCIH — ${name}`, url: `https://www.nccih.nih.gov/health/${slug}` });
const ods = (name: string, slug: string): RuleRef => ({ kind: "ods", label: `NIH ODS — ${name}`, url: `https://ods.od.nih.gov/factsheets/${slug}-HealthProfessional/` });
const ema = (name: string, slug: string): RuleRef => ({ kind: "ema-hmpc", label: `EMA — ${name}`, url: `https://www.ema.europa.eu/en/medicines/herbal/${slug}` });
/** PubMed search links are not primary sources. */
const pm = (terms: string): RuleRef => ({ kind: "pubmed-search", label: `PubMed — ${terms}`, url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(terms)}` });

const L = {
  levothyroxine: dm("levothyroxine", "008de8fd-150f-4022-8ccb-c8bfa94875c7"),
  ciprofloxacin: dm("ciprofloxacin", "6fd3da0b-7428-ac8f-e053-2a91aa0aed9f"),
  levofloxacin: dm("levofloxacin", "4be13bd5-0c39-43c3-9232-b1226ccd4dbc"),
  moxifloxacin: dm("moxifloxacin", "182ecd0f-714f-42f0-9b16-fb604cf15786"),
  ofloxacin: dm("ofloxacin", "93ed9f70-b44f-496b-bdfc-c1bd5f1c260b"),
  doxycycline: dm("doxycycline (updated 2026-05-01)", "00b2aa98-dea2-90c3-e063-6294a90a35d6"),
  alendronate: dm("alendronate + D3", "10307e7e-9a84-4aa1-8c5c-4b209cffe4d1"),
  warfarin: dm("warfarin", "0cbce382-9c88-4f58-ae0f-532a841e8f95"),
  levodopa: dm("carbidopa–levodopa", "015bc056-ee86-4006-ae7c-689b95e566f4"),
  phenytoin: dm("phenytoin", "035a8d4e-2063-4240-83cb-d7eebcabe301"),
  methotrexate: dm("methotrexate", "04a95db9-a124-4b97-bd71-1c37a6b3b0c8"),
  spironolactone: dm("spironolactone", "0c8c973f-13a2-4883-8316-4006398e2931"),
  lithium: dm("lithium", "01c4facd-ed79-4078-ba33-2044de372d0f"),
  theophylline: dm("theophylline", "04f1d1da-ce61-45b3-acf4-903cc81d16da"),
  isotretinoin: dm("isotretinoin", "189c014a-1d66-4ba9-ae47-9ed6138ca82b"),
  acitretin: dm("acitretin", "08ce9fdd-1e84-4043-b085-91053f975b64"),
  mycophenolate: dm("mycophenolate mofetil", "0694b4b3-52e3-499b-85d9-a46df11aba67"),
  dolutegravir: dm("dolutegravir", "63df5af3-b8ac-4e76-9830-2dbb340af922"),
  orlistat: dm("orlistat", "6240792b-9224-2d10-e053-2a91aa0a2c3e"),
  digoxin: dm("digoxin (updated 2025-04-10)", "1b7e5c6e-e052-41b0-a4ce-05dfe62faaaf"),
  atorvastatin: dm("atorvastatin", "00afce9b-48c9-487a-a738-e359c005c707"),
  simvastatin: dm("ezetimibe–simvastatin", "023ca87a-1b04-8c17-dc4f-e2758b0771e2"),
  cyclosporine: dm("cyclosporine", "64ec430a-e930-145c-e766-13fb49b64644"),
  tacrolimus: dm("tacrolimus", "0addf3f5-9bd5-4ef3-8c7f-52be20c16cf9"),
  sertraline: dm("sertraline", "00179766-980b-44b0-99d3-1fee2bb27e37"),
  fluvoxamine: dm("fluvoxamine", "0a6836ab-bd0e-410b-82af-07720e386532"),
  phenelzine: dm("phenelzine", "40483372-448f-4284-976c-8462ef256661"),
  clozapine: dm("clozapine", "09231d80-6343-4a34-bd5b-100c547fd3c9"),
  apixaban: dm("apixaban", "095a08ac-cf0e-497e-a682-ddef38d6b29c"),
  eltrombopag: dm("eltrombopag", "05acf38e-7870-4809-a045-fc38e66b1110"),
  levocarnitine: dm("levocarnitine", "05ab18c1-fb01-48fa-8f05-0200bb8a5edf"),
  quinapril: dm("quinapril–hydrochlorothiazide", "50a58159-9572-4445-9859-b392632597da"),
  glargine: dm("insulin glargine", "0ad21db3-2b1c-4ed9-a687-bdd6a74d0aae"),
  cefdinir: dm("cefdinir", "06fbdb63-d32f-4212-9962-f1de15597dda"),
  ergocalciferol: dm("ergocalciferol (updated 2026-05-20)", "0d230fd8-2ea7-4dd6-a506-5f7804e539fc"),
  verzenio: dm("VERZENIO (abemaciclib), effective 2026-09-18", "be4bc0de-0fdc-4d46-8d25-be43c79e6a06"),
  emflaza: dm("EMFLAZA (deflazacort), effective 2026-10-13", "31b347d2-f156-4055-9d8f-7cf0df420296"),
  kerendia: dm("KERENDIA (finerenone), effective 2026-12-17", "fc726765-5d5a-4d6e-b037-b847bda9fb7c"),
  addyi: dm("ADDYI (flibanserin), effective 2025-12-22", "3819daf3-e935-2c53-c527-e1d57922f394"),
  torsemide: dm("Torsemide tablets, updated 2026-12-03", "a3d68763-95e0-4ad6-89c2-c4b1c0b43948"),
  frovatriptan: dm("frovatriptan, effective 2026-11-17", "92c91060-c06e-4a8a-b586-a3fb25c33433"),
  austedo: dm("AUSTEDO (deutetrabenazine), effective 2025-02-28", "7ea3c60a-45c7-44cc-afc2-d87fa53993c0"),
};
const melatoninSmpc: RuleRef = { kind: "smpc", label: "emc — Melatonin oral solution SmPC", url: "https://www.medicines.org.uk/emc/product/15093/smpc", version: "SmPC revision 28/10/2024" };

/* Drug groups used again and again */
const VKA: DrugRef[] = ["c:vka"];
const CLOT: DrugRef[] = ["c:vka", "c:doac", "c:heparin", "c:antiplatelet", "c:nsaid"];
const GLUC: DrugRef[] = ["c:insulin", "c:sulfonylurea", "d:metformin", "c:sglt2", "c:glp1"];
const BP: DrugRef[] = ["c:acei", "c:arb", "c:betaBlocker", "c:ndhp", "c:thiazide", "c:loop", "c:kSparing", "c:alpha", "d:amlodipine", "d:nifedipine", "d:felodipine", "d:nadolol"];
const SED: DrugRef[] = ["c:benzo", "c:cnsDep", "c:opioid"];
const IMM: DrugRef[] = ["c:calcineurin", "c:corticosteroid", "d:azathioprine", "d:mercaptopurine", "d:methotrexate", "d:mycophenolate", "d:sirolimus"];
const SERO: DrugRef[] = ["c:sero"];

const D = {
  vka: bi("Warfarin", "وارفارین"),
  clot: bi("Warfarin, direct oral anticoagulants, heparins, aspirin, clopidogrel, NSAIDs", "وارفارین، ضدانعقادهای خوراکی مستقیم (DOAC)، هپارین‌ها، آسپرین، کلوپیدوگرل، داروهای NSAID"),
  gluc: bi("Insulin and blood-glucose-lowering medicines", "انسولین و داروهای کاهنده قند خون"),
  bp: bi("Blood-pressure-lowering medicines", "داروهای ضدفشار خون"),
  sed: bi("Benzodiazepines, sleeping tablets, opioids, sedating antihistamines, pregabalin, gabapentin, alcohol", "بنزودیازپین‌ها، داروهای خواب‌آور، اپیوئیدها، آنتی‌هیستامین‌های خواب‌آور، پرگابالین، گاباپنتین، الکل"),
  imm: bi("Immunosuppressants (ciclosporin, tacrolimus, mycophenolate, azathioprine, corticosteroids)", "داروهای سرکوب‌کننده ایمنی (سیکلوسپورین، تاکرولیموس، مایکوفنولات، آزاتیوپرین، کورتیکواستروئیدها)"),
  sero: bi("SSRIs, SNRIs, tricyclics, triptans, tramadol, linezolid", "داروهای SSRI و SNRI، ضدافسردگی‌های سه‌حلقه‌ای، تریپتان‌ها، ترامادول، لینزولید"),
};

const A = {
  inr: bi("Tell the prescriber before starting or stopping it. Check INR within 1 to 2 weeks of any change and watch for bruising or bleeding.", "شروع یا قطع آن با اطلاع پزشک باشد. INR طی 1 تا 2 هفته پس از هر تغییر کنترل و به کبودی یا خونریزی توجه شود."),
  bleed: bi("Avoid with anticoagulants or dual antiplatelet therapy unless the prescriber agrees; watch for bleeding. Ask about it before surgery.", "همراه ضدانعقاد یا دو داروی ضدپلاکت جز با موافقت پزشک مصرف نشود؛ به خونریزی توجه شود. پیش از جراحی درباره مصرف آن پرسیده شود."),
  gluc: bi("Check blood glucose more often when it is started or stopped; the medicine's dose may need to change.", "هنگام شروع یا قطع، قند خون در فاصله‌های کوتاه‌تر کنترل شود؛ ممکن است دوز دارو نیاز به تغییر داشته باشد."),
  bp: bi("Check blood pressure after starting it; warn about dizziness on standing.", "پس از شروع، فشار خون کنترل شود؛ درباره سرگیجه هنگام برخاستن هشدار داده شود."),
  sed: bi("Avoid together, or start with low doses at night. No driving when drowsy; no alcohol.", "از مصرف هم‌زمان پرهیز شود یا با دوز کم و هنگام شب آغاز شود. در صورت خواب‌آلودگی رانندگی نشود و الکل مصرف نشود."),
  imm: bi("Do not use after a transplant or in autoimmune disease treated with these medicines without the specialist's agreement.", "پس از پیوند عضو یا در بیماری خودایمنی تحت درمان با این داروها، بدون موافقت پزشک متخصص مصرف نشود."),
};

const r = (
  id: string, ing: string | string[], to: DrugRef[], drugs: Bi, severity: SupplementSeverity, evidence: Evidence,
  effect: Bi, action: Bi, ...refs: RuleRef[]
): Omit<IngredientRule, keyof EvidenceFields> => ({ id, ing: [ing].flat(), to, drugs, severity, evidence, effect, action, refs });

const bleed = (id: string, ing: string | string[], severity: SupplementSeverity, evidence: Evidence, effect: Bi, ...refs: RuleRef[]) =>
  r(id, ing, CLOT, D.clot, severity, evidence, effect, A.bleed, ...refs);
const inr = (id: string, ing: string | string[], severity: SupplementSeverity, evidence: Evidence, effect: Bi, ...refs: RuleRef[]) =>
  r(id, ing, VKA, D.vka, severity, evidence, effect, A.inr, ...refs, L.warfarin);
const glucose = (id: string, ing: string | string[], severity: SupplementSeverity, evidence: Evidence, effect: Bi, ...refs: RuleRef[]) =>
  r(id, ing, GLUC, D.gluc, severity, evidence, effect, A.gluc, ...refs);
const pressure = (id: string, ing: string | string[], severity: SupplementSeverity, evidence: Evidence, effect: Bi, ...refs: RuleRef[]) =>
  r(id, ing, BP, D.bp, severity, evidence, effect, A.bp, ...refs);
const sedation = (id: string, ing: string | string[], severity: SupplementSeverity, evidence: Evidence, effect: Bi, ...refs: RuleRef[]) =>
  r(id, ing, SED, D.sed, severity, evidence, effect, A.sed, ...refs);

const biktarvyLabel = dm("Biktarvy", "664cb8f0-1f65-441b-b0d9-ba3d798be309");
const biktarvy = bi("Biktarvy (bictegravir combination)", "بیکتاروی (ترکیب حاوی بیکتگراویر)");

const rawRules: Omit<IngredientRule, keyof EvidenceFields>[] = [
  r("sjw-biktarvy", "sjw", ["d:biktarvy"], biktarvy, "major", "label",
    bi("May lower bictegravir and tenofovir alafenamide exposure.", "ممکن است سطح بیکتگراویر و تنوفوویر آلافنامید کاهش یابد."),
    bi("Coadministration is not recommended. Contact the prescribing team without interrupting antiretroviral therapy.", "مصرف هم‌زمان توصیه نمی‌شود. بدون قطع خودسرانه درمان، با پزشک تجویزکننده تماس بگیرید."), biktarvyLabel),
  r("ca-fe-biktarvy", ["calcium", "iron"], ["d:biktarvy"], biktarvy, "moderate", "label",
    bi("Taking these minerals while fasting may reduce bictegravir absorption.", "مصرف ناشتا با این املاح ممکن است جذب بیکتگراویر را کاهش دهد."),
    bi("Calcium or iron supplements may be taken with Biktarvy with food. Ask the pharmacist about fasting or mixed products.", "مصرف مکمل کلسیم یا آهن همراه بیکتاروی با غذا امکان‌پذیر است. برای مصرف ناشتا یا فرآورده‌های ترکیبی با داروساز مشورت کنید."), biktarvyLabel),
  r("mg-biktarvy", "magnesium", ["d:biktarvy"], biktarvy, "moderate", "label",
    bi("Magnesium-containing antacids can reduce bictegravir absorption.", "آنتی‌اسیدهای حاوی منیزیم می‌توانند جذب بیکتگراویر را کم کنند."),
    bi("For magnesium-containing antacids take Biktarvy at least 2 hours before or 6 hours after. Check other formulations with a pharmacist.", "در مورد آنتی‌اسید حاوی منیزیم، بیکتاروی دست‌کم 2 ساعت قبل یا 6 ساعت بعد از آن مصرف شود. درباره سایر فرآورده‌ها با داروساز مشورت کنید."), biktarvyLabel),
  // ---------------------------------------------------------------- minerals
  r("cation-levothyroxine", ["calcium", "iron"], ["d:levothyroxine"], bi("Levothyroxine", "لووتیروکسین"), "moderate", "label",
    bi("Binds levothyroxine in the gut and lowers its absorption; TSH may rise.", "با لووتیروکسین در روده پیوند می‌دهد و جذب آن را کم می‌کند؛ ممکن است TSH بالا برود."),
    bi("Take levothyroxine at least 4 hours apart from the supplement and keep the routine the same every day.", "لووتیروکسین دست‌کم 4 ساعت جدا از مکمل و هر روز با همان نظم مصرف شود."), L.levothyroxine),
  r("mgzn-levothyroxine", ["magnesium", "zinc"], ["d:levothyroxine"], bi("Levothyroxine", "لووتیروکسین"), "minor", "theoretical",
    bi("Other polyvalent cations may also bind levothyroxine.", "سایر کاتیون‌های چندظرفیتی نیز ممکن است با لووتیروکسین پیوند دهند."),
    bi("As a precaution, separate the two by 4 hours.", "برای احتیاط، دو فرآورده با 4 ساعت فاصله مصرف شوند."), ods("Magnesium", "Magnesium"), ods("Zinc", "Zinc")),
  ...oralQuinolones.map((q) => r(`cation-${q.id}`, q.calcium ? ["calcium", "iron", "magnesium", "zinc"] : ["iron", "magnesium", "zinc"],
    [`d:${q.id}`], q.name, "major", "label", quinoloneEffect, quinoloneTiming(q), L[q.id])),
  r("cation-tetracycline", ["calcium", "iron", "magnesium", "zinc"], ["c:tetracycline"], bi("Doxycycline, tetracycline, minocycline", "داکسی‌سایکلین، تتراسایکلین، مینوسایکلین"), "moderate", "label",
    bi("Calcium, magnesium and iron impair the absorption of tetracyclines; zinc can do the same.", "کلسیم، منیزیم و آهن جذب تتراسایکلین‌ها را مختل می‌کنند؛ روی نیز می‌تواند همین اثر را داشته باشد."),
    bi("NIH ODS: take the antibiotic at least 2 hours before or 4 to 6 hours after zinc or magnesium. The doxycycline label states impaired absorption with aluminium, calcium or magnesium antacids and with iron, without a clock interval.", "طبق NIH ODS، آنتی‌بیوتیک دست‌کم 2 ساعت قبل یا 4 تا 6 ساعت بعد از روی یا منیزیم مصرف شود. برچسب داکسی‌سایکلین اختلال جذب با آنتی‌اسید آلومینیوم، کلسیم یا منیزیم و با آهن را ذکر می‌کند و فاصله زمانی نمی‌دهد."), L.doxycycline, ods("Zinc (updated 2026-01-06)", "Zinc"), ods("Magnesium (updated 2026-01-06)", "Magnesium")),
  r("cation-bisphosphonate", ["calcium", "iron", "magnesium", "zinc"], ["d:alendronate"], bi("Alendronate, risedronate, ibandronate", "آلندرونات، ریزدرونات، ایباندرونات"), "moderate", "label",
    bi("Multivalent cations interfere with the absorption of the bisphosphonate, which is already very low.", "کاتیون‌های چندظرفیتی جذب بیس‌فسفونات را، که خود بسیار کم است، مختل می‌کنند."),
    bi("Take the bisphosphonate first, fasting, with plain water; wait at least 30 minutes (ibandronate 60 minutes) before the supplement.", "بیس‌فسفونات ناشتا و با آب ساده مصرف شود؛ مکمل دست‌کم 30 دقیقه بعد (برای ایباندرونات 60 دقیقه) مصرف شود."), L.alendronate),
  r("cation-dolutegravir", ["calcium", "iron"], ["d:dolutegravir"], bi("Dolutegravir and other integrase inhibitors", "دولوتگراویر و سایر مهارکننده‌های Integrase"), "major", "label",
    bi("Lowers the drug's blood level when taken together fasting, with a risk of treatment failure.", "در صورت مصرف هم‌زمان در حالت ناشتا، سطح خونی دارو را کم می‌کند و خطر شکست درمان دارد."),
    bi("Take dolutegravir 2 hours before or 6 hours after the supplement, or both together with a meal.", "دولوتگراویر 2 ساعت قبل یا 6 ساعت بعد از مکمل، یا هر دو همراه غذا مصرف شوند."), L.dolutegravir),
  r("cation-eltrombopag", ["calcium", "iron", "magnesium", "zinc", "selenium"], ["d:eltrombopag"], bi("Eltrombopag", "الترومبوپاگ"), "major", "label",
    bi("Eltrombopag chelates polyvalent cations and is then poorly absorbed.", "الترومبوپاگ با کاتیون‌های چندظرفیتی Chelate می‌سازد و جذب آن بسیار کم می‌شود."),
    bi("Take eltrombopag at least 2 hours before or 4 hours after the supplement.", "الترومبوپاگ دست‌کم 2 ساعت قبل یا 4 ساعت بعد از مکمل مصرف شود."), L.eltrombopag),
  r("iron-levodopa", "iron", ["d:levodopa"], bi("Levodopa / carbidopa", "لوودوپا / کاربیدوپا"), "moderate", "label",
    bi("Iron forms chelates with levodopa and carbidopa and lowers their bioavailability; Parkinson's symptoms may worsen.", "آهن با لوودوپا و کاربیدوپا Chelate می‌سازد و فراهمی زیستی آن‌ها را کم می‌کند؛ علائم پارکینسون ممکن است تشدید شود."),
    bi("Separate the two by at least 2 hours and watch symptom control. Multivitamins with iron count too.", "دست‌کم 2 ساعت فاصله رعایت و کنترل علائم پایش شود. مولتی‌ویتامین حاوی آهن نیز مشمول است."), L.levodopa),
  r("iron-cefdinir", "iron", ["d:cefdinir"], bi("Cefdinir", "سفدینیر"), "moderate", "label",
    bi("60 mg of elemental iron lowered cefdinir absorption by 80%, and a multivitamin with 10 mg by 31%.", "60 mg آهن عنصری جذب سفدینیر را 80% و مولتی‌ویتامین حاوی 10 mg آهن جذب آن را 31% کم کرده است."),
    bi("Take cefdinir at least 2 hours before or after iron.", "سفدینیر دست‌کم 2 ساعت قبل یا بعد از آهن مصرف شود."), L.cefdinir),
  r("iron-ppi", "iron", ["c:ppi"], bi("Omeprazole, pantoprazole and other PPIs", "امپرازول، پنتوپرازول و سایر داروهای PPI"), "minor", "clinical",
    bi("Less stomach acid means less iron absorbed, so the response to iron can be slow.", "کاهش اسید معده جذب آهن را کم می‌کند و پاسخ به درمان با آهن ممکن است کند شود."),
    bi("If haemoglobin or ferritin does not rise, review the need for the PPI or the form of iron.", "اگر هموگلوبین یا فریتین بالا نرفت، ضرورت PPI یا نوع فرآورده آهن بازبینی شود."), ods("Iron", "Iron")),
  r("magnesium-mycophenolate", "magnesium", ["d:mycophenolate"], bi("Mycophenolate", "مایکوفنولات"), "moderate", "label",
    bi("Magnesium-containing antacids lower exposure to mycophenolic acid.", "آنتی‌اسیدهای حاوی منیزیم مواجهه با مایکوفنولیک اسید را کم می‌کنند."),
    bi("Take the magnesium product at least 2 hours after mycophenolate.", "فرآورده منیزیم دست‌کم 2 ساعت پس از مایکوفنولات مصرف شود."), L.mycophenolate),
  r("calcium-thiazide", ["vitd"], ["c:thiazide"], bi("Thiazide diuretics in hypoparathyroidism treated with ergocalciferol", "دیورتیک‌های تیازیدی در هیپوپاراتیروئیدی درمان‌شده با ارگوکلسیفرول"), "moderate", "label",
    bi("The ergocalciferol label states that thiazide diuretics given to hypoparathyroid patients treated with ergocalciferol may cause hypercalcemia.", "برچسب ارگوکلسیفرول می‌گوید تجویز دیورتیک تیازیدی برای بیمار هیپوپاراتیروئید تحت درمان با ارگوکلسیفرول ممکن است هایپرکلسمی ایجاد کند."),
    bi("In that setting, check serum calcium. The label does not extend this statement to every person taking a thiazide with a calcium supplement.", "در این وضعیت کلسیم خون کنترل شود. برچسب این توصیه را به هر مصرف‌کننده تیازید همراه مکمل کلسیم تعمیم نمی‌دهد."), L.ergocalciferol),
  r("calcium-digoxin", ["calcium", "vitd"], ["d:digoxin"], bi("Digoxin", "دیگوکسین"), "moderate", "label",
    bi("The digoxin label states that hypercalcemia increases the risk of digoxin toxicity, and that calcium given rapidly by the intravenous route can produce serious arrhythmias in digitalized patients. It does not describe oral calcium or vitamin D supplements.", "برچسب دیگوکسین می‌گوید هایپرکلسمی خطر مسمومیت با دیگوکسین را افزایش می‌دهد و کلسیم وریدی سریع در بیمار دیژیتالیزه می‌تواند آریتمی جدی ایجاد کند. درباره مکمل خوراکی کلسیم یا ویتامین D مطلبی ندارد."),
    bi("Avoid rapid intravenous calcium. The link from an oral calcium or vitamin D supplement to this label statement is نیازمند راستی‌آزمایی.", "از کلسیم وریدی سریع پرهیز شود. پیوند مکمل خوراکی کلسیم یا ویتامین D با این عبارت برچسب نیازمند راستی‌آزمایی است."), L.digoxin),
  r("potassium-raas", "potassium", ["c:acei", "c:arb", "c:kSparing", "c:calcineurin"], bi("ACE inhibitors, ARBs, spironolactone, amiloride, ciclosporin, tacrolimus", "مهارکننده‌های ACE، داروهای ARB، اسپیرونولاکتون، آمیلوراید، سیکلوسپورین، تاکرولیموس"), "major", "label",
    bi("Risk of severe hyperkalaemia and dangerous heart rhythms.", "خطر هایپرکالمی شدید و آریتمی خطرناک قلبی."),
    bi("Only on a doctor's prescription, with potassium and kidney function checked.", "فقط با تجویز پزشک و کنترل پتاسیم خون و عملکرد کلیه."), L.spironolactone, L.quinapril),
  r("iodine-antithyroid", ["iodine", "kelp"], ["d:methimazole"], bi("Methimazole, propylthiouracil", "متی‌مازول، پروپیل‌تیواوراسیل"), "moderate", "clinical",
    bi("Extra iodine changes thyroid hormone production and works against or unpredictably adds to antithyroid treatment.", "ید اضافی تولید هورمون تیروئید را تغییر می‌دهد و می‌تواند اثر درمان ضدتیروئید را خنثی یا به‌شکل پیش‌بینی‌ناپذیر تشدید کند."),
    bi("Do not take iodine or kelp in treated hyperthyroidism without the specialist's advice.", "در پرکاری تیروئید تحت درمان، بدون نظر پزشک متخصص ید یا کلپ مصرف نشود."), ods("Iodine", "Iodine")),
  r("iodine-lithium", ["iodine", "kelp"], ["d:lithium"], bi("Lithium", "لیتیم"), "moderate", "label",
    bi("Iodide with lithium may cause hypothyroidism.", "یدید همراه لیتیم ممکن است کم‌کاری تیروئید ایجاد کند."),
    bi("Avoid iodine-rich products; monitor TSH if they are used.", "از فرآورده‌های پرید پرهیز و در صورت مصرف، TSH پایش شود."), L.lithium),
  r("kelp-levothyroxine", "kelp", ["d:levothyroxine"], bi("Levothyroxine", "لووتیروکسین"), "moderate", "theoretical",
    bi("The iodine content of seaweed is high and variable, so thyroid control can shift.", "مقدار ید جلبک دریایی زیاد و متغیر است و کنترل تیروئید ممکن است به هم بخورد."),
    bi("Avoid, or recheck TSH 6 to 8 weeks after starting.", "مصرف نشود یا 6 تا 8 هفته پس از شروع، TSH کنترل شود."), ods("Iodine", "Iodine")),
  glucose("chromium-glucose", "chromium", "minor", "theoretical", bi("Chromium may add to the glucose-lowering effect.", "کروم ممکن است اثر کاهنده قند خون را افزایش دهد."), ods("Chromium", "Chromium")),
  r("chromium-levothyroxine", "chromium", ["d:levothyroxine"], bi("Levothyroxine", "لووتیروکسین"), "minor", "clinical",
    bi("Chromium picolinate taken together may lower levothyroxine absorption.", "مصرف هم‌زمان کروم پیکولینات ممکن است جذب لووتیروکسین را کم کند."),
    bi("Separate the doses. NIH ODS Chromium (updated 2022-06-02) reports reduced levothyroxine absorption over 6 hours when chromium picolinate is taken at the same time, and does not give a recommended interval.", "دوزها جدا مصرف شوند. برگه NIH ODS کروم (به‌روزرسانی 2022-06-02) کاهش جذب لووتیروکسین را در بازه 6 ساعته هنگام مصرف هم‌زمان کروم پیکولینات گزارش می‌کند و فاصله توصیه‌شده‌ای نمی‌دهد."), ods("Chromium (updated 2022-06-02)", "Chromium")),
  r("zinc-penicillamine", ["zinc", "iron"], ["d:penicillamine"], bi("Penicillamine", "پنی‌سیلامین"), "moderate", "clinical",
    bi("Each lowers the absorption and effect of the other.", "هر یک جذب و اثر دیگری را کم می‌کند."),
    bi("Separate by at least 1 hour (2 hours for iron); the specialist decides in Wilson's disease.", "دست‌کم 1 ساعت (برای آهن 2 ساعت) فاصله رعایت شود؛ در بیماری ویلسون تصمیم با پزشک متخصص است."), ods("Zinc", "Zinc")),

  // ---------------------------------------------------------------- vitamins
  r("vita-retinoid", ["vita"], ["d:isotretinoin", "d:acitretin"], bi("Isotretinoin, acitretin", "ایزوترتینوئین، آسیترتین"), "major", "label",
    bi("The medicine is a vitamin A relative; together they add up to vitamin A toxicity.", "این داروها از خانواده ویتامین A هستند و مصرف هم‌زمان خطر مسمومیت با ویتامین A دارد."),
    bi("Do not take vitamin A supplements, including multivitamins that contain it, during treatment.", "در طول درمان، مکمل ویتامین A و مولتی‌ویتامین حاوی آن مصرف نشود."), L.isotretinoin, L.acitretin),
  r("fatsoluble-orlistat", ["vita", "betacarotene", "vitd", "vite", "vitk"], ["d:orlistat"], bi("Orlistat", "اورلیستات"), "minor", "label",
    bi("Orlistat lowers the absorption of fat-soluble vitamins.", "اورلیستات جذب ویتامین‌های محلول در چربی را کم می‌کند."),
    bi("Take the vitamin at least 2 hours before or after orlistat, or at bedtime.", "ویتامین دست‌کم 2 ساعت قبل یا بعد از اورلیستات یا هنگام خواب مصرف شود."), L.orlistat),
  { ...bleed("vite-bleeding", "vite", "moderate", "clinical", bi("NIH ODS: vitamin E can inhibit platelet aggregation and antagonize vitamin K-dependent clotting factors; the supplemental amounts needed for a clinically significant effect are unknown but probably exceed 400 IU/day.", "طبق NIH ODS، ویتامین E می‌تواند تجمع پلاکتی را مهار و با فاکتورهای انعقادی وابسته به ویتامین K مقابله کند؛ مقدار مکمل لازم برای اثر بالینی معلوم نیست ولی احتمالاً بیش از 400 IU در روز است."), ods("Vitamin E (updated 2026-10-19)", "VitaminE")),
    dose: { note: bi("Show only as a dose-dependent caution: the product amount is not recorded here, and the cited concern is for supplemental intakes probably above 400 IU/day.", "فقط به‌صورت احتیاط وابسته به دوز نمایش داده شود: مقدار فرآورده در این پایگاه ثبت نشده و نگرانی منبع برای دریافت مکمل احتمالاً بیش از 400 IU در روز است.") } },
  r("vitk-warfarin", "vitk", VKA, D.vka, "major", "label",
    bi("Vitamin K directly opposes warfarin; INR falls and the clotting risk rises.", "ویتامین K مستقیماً با وارفارین مقابله می‌کند؛ INR کاهش و خطر لخته افزایش می‌یابد."),
    bi("Do not start or stop it without the prescriber. If it is taken, the daily amount must stay constant, with INR checks. Vitamin K1 and K2 both count.", "بدون اطلاع پزشک شروع یا قطع نشود. در صورت مصرف، مقدار روزانه ثابت بماند و INR کنترل شود. ویتامین K1 و K2 هر دو مشمول‌اند."), L.warfarin, ods("Vitamin K", "VitaminK")),
  { ...r("niacin-statin", "niacin", ["c:statin"], bi("Statins", "استاتین‌ها"), "moderate", "label",
    bi("Myopathy and rhabdomyolysis have been seen with lipid-lowering doses of niacin (1 g a day or more).", "با دوزهای کاهنده چربی نیاسین (1 g در روز یا بیشتر) میوپاتی و رابدومیولیز گزارش شده است."),
    bi("The small amounts in multivitamins are fine; high-dose niacin only on prescription. Report muscle pain.", "مقدار کم موجود در مولتی‌ویتامین مشکلی ندارد؛ نیاسین با دوز بالا فقط با تجویز پزشک. درد عضلانی گزارش شود."), L.atorvastatin, L.simvastatin),
    dose: { note: bi("This alert applies to lipid-lowering niacin of 1 g a day or more. The amount in this product is not recorded here.", "این هشدار مربوط به نیاسین کاهنده چربی با مقدار 1 g در روز یا بیشتر است. مقدار این فرآورده در پایگاه ثبت نشده است.") } },
  { ...glucose("niacin-glucose", "niacin", "minor", "label", bi("High-dose niacin can raise blood glucose and weaken the treatment.", "نیاسین با دوز بالا می‌تواند قند خون را بالا ببرد و اثر درمان را کم کند."), L.glargine, ods("Niacin (updated 2022-11-18)", "Niacin")),
    dose: { note: bi("NIH ODS: nicotinic acid doses of 1.5 g/day or more are most likely to raise blood glucose. The amount in this product is not recorded here.", "طبق NIH ODS، دوزهای 1.5 g در روز یا بیشتر نیکوتینیک اسید بیشتر احتمال افزایش قند خون دارند. مقدار این فرآورده در پایگاه ثبت نشده است.") } },
  r("b6-levodopa", "vitb6", ["d:levodopa"], bi("Levodopa given without carbidopa or benserazide", "لوودوپا بدون کاربیدوپا یا بنسرازید"), "minor", "label",
    bi("Vitamin B6 speeds the breakdown of levodopa in the body; with carbidopa this effect is blocked.", "ویتامین B6 تجزیه لوودوپا را در بدن تسریع می‌کند؛ در حضور کاربیدوپا این اثر مهار می‌شود."),
    bi("No action for the usual combined tablets.", "برای قرص‌های ترکیبی معمول اقدامی لازم نیست."), L.levodopa),
  { ...r("b6-anticonvulsant", "vitb6", ["d:phenytoin", "d:phenobarbital"], bi("Phenytoin, phenobarbital", "فنی‌توئین، فنوباربیتال"), "minor", "clinical",
    bi("High doses of vitamin B6 (about 200 mg a day) have lowered the blood levels of these medicines.", "دوز بالای ویتامین B6 (حدود 200 mg در روز) سطح خونی این داروها را کم کرده است."),
    bi("Keep to usual supplement doses.", "دوز در حد معمول مکمل‌ها نگه داشته شود."), ods("Vitamin B6 (updated 2023-06-16)", "VitaminB6")),
    dose: { note: bi("NIH ODS cites pyridoxine 200 mg/day in the reports that lowered phenytoin and phenobarbital. The amount in this product is not recorded here.", "NIH ODS در گزارش‌های کاهش فنی‌توئین و فنوباربیتال به پیریدوکسین 200 mg در روز اشاره می‌کند. مقدار این فرآورده در پایگاه ثبت نشده است.") } },

  r("folate-anticonvulsant", "folate", ["d:phenytoin", "d:phenobarbital", "d:carbamazepine", "d:valproate"], bi("Phenytoin, phenobarbital, carbamazepine, valproate", "فنی‌توئین، فنوباربیتال، کاربامازپین، والپروات"), "moderate", "clinical",
    bi("Folic acid can lower phenytoin levels and may work against some anticonvulsants, while the anticonvulsants lower folate.", "فولیک اسید می‌تواند سطح فنی‌توئین را کم و اثر برخی داروهای ضدتشنج را تضعیف کند؛ خود این داروها نیز سطح فولات را کم می‌کنند."),
    bi("Do not start high doses alone. In women who may become pregnant folic acid is needed: the doctor sets the dose and checks drug levels.", "دوز بالا خودسرانه شروع نشود. در زنانی که احتمال بارداری دارند فولیک اسید لازم است؛ پزشک دوز را تعیین و سطح دارو را کنترل می‌کند."), msk("Folate", "folate"), L.phenytoin),
  r("folate-methotrexate", "folate", ["d:methotrexate"], bi("Methotrexate", "متوترکسات"), "moderate", "label",
    bi("Folic acid lowers the effect of methotrexate given for cancer. In rheumatoid arthritis and psoriasis it is given on purpose to reduce side effects.", "فولیک اسید اثر متوترکسات تجویزشده برای سرطان را کم می‌کند. در آرتریت روماتوئید و پسوریازیس عمداً برای کاهش عوارض تجویز می‌شود."),
    bi("In cancer treatment: only if the oncologist prescribes it. In arthritis or psoriasis: exactly on the prescribed days.", "در درمان سرطان فقط با تجویز انکولوژیست. در آرتریت یا پسوریازیس دقیقاً در روزهای تعیین‌شده."), L.methotrexate),
  r("folate-capecitabine", "folate", ["d:capecitabine"], bi("Capecitabine, fluorouracil", "کاپسیتابین، فلوئورواوراسیل"), "major", "clinical",
    bi("Folic acid supplements have been linked to more severe toxicity.", "مصرف مکمل فولیک اسید با سمیت شدیدتر همراه بوده است."),
    bi("Stop folic acid and multivitamins that contain it unless the oncologist says otherwise.", "فولیک اسید و مولتی‌ویتامین حاوی آن قطع شود، مگر با نظر انکولوژیست."), msk("Folate", "folate")),
  r("biotin-tests", "biotin", ["d:levothyroxine", "d:methimazole"], bi("Laboratory tests: thyroid hormones, troponin and other biotin–streptavidin immunoassays (also in people taking levothyroxine or methimazole)", "آزمایش‌ها: هورمون‌های تیروئید، تروپونین و سایر آزمون‌های بر پایه Biotin–Streptavidin (از جمله در مصرف‌کنندگان لووتیروکسین یا متی‌مازول)"), "moderate", "label",
    bi("Biotin does not change the medicine but can make the test result falsely high or low, leading to a wrong dose change or diagnosis.", "بیوتین اثر دارو را تغییر نمی‌دهد، اما می‌تواند نتیجه آزمایش را به‌طور کاذب بالا یا پایین نشان دهد و به تغییر نادرست دوز یا تشخیص اشتباه منجر شود."),
    bi("Tell the laboratory and prescriber your biotin dose and last use before testing. They will advise on any pause based on the dose and assay. Never delay urgent tests or stop prescribed medicines on your own.", "پیش از آزمایش، مقدار و زمان آخرین مصرف بیوتین را به آزمایشگاه و پزشک تجویزکننده بگویید. نیاز به وقفه و مدت آن را با توجه به دوز و نوع آزمایش از آن‌ها بپرسید. آزمایش فوری را به تأخیر نیندازید و داروی تجویزی را خودسرانه قطع نکنید."),
    L.levothyroxine, { kind: "fda", label: "FDA — Biotin interference with troponin lab tests", url: "https://www.fda.gov/medical-devices/in-vitro-diagnostics/biotin-interference-troponin-lab-tests-assays-subject-biotin-interference" }),
  r("vitc-aluminium", "vitc", ["d:antacid"], bi("Aluminium-containing antacids", "آنتی‌اسیدهای حاوی آلومینیوم"), "minor", "clinical",
    bi("Vitamin C raises aluminium absorption, which matters in kidney disease.", "ویتامین C جذب آلومینیوم را بالا می‌برد که در بیماری کلیه اهمیت دارد."),
    bi("Avoid together in kidney disease; otherwise separate by 2 hours or more.", "در بیماری کلیه هم‌زمان مصرف نشود؛ در سایر موارد دست‌کم 2 ساعت فاصله رعایت شود."), pm("ascorbic acid aluminium hydroxide absorption")),

  // ---------------------------------------------------------------- fats, amino acids and other supplements
  bleed("omega3-bleeding", "omega3", "minor", "clinical", bi("Usual doses rarely matter; raised INR has been reported at 2 g a day with warfarin, and bleeding at much higher doses.", "دوز معمول به‌ندرت مشکل‌ساز است؛ با 2 g در روز همراه وارفارین افزایش INR و با دوزهای بسیار بالاتر خونریزی گزارش شده است."), msk("Omega-3", "omega-3")),
  inr("carnitine-warfarin", "carnitine", "moderate", "label", bi("Raised INR has been reported.", "افزایش INR گزارش شده است."), L.levocarnitine, msk("Carnitine", "carnitine")),
  inr("coq10-warfarin", "coq10", "moderate", "clinical", bi("CoQ10 resembles vitamin K and may weaken warfarin; more bleeding has also been reported.", "کوآنزیم Q10 شبیه ویتامین K است و ممکن است اثر وارفارین را کم کند؛ افزایش خونریزی نیز گزارش شده است."), nccih("Coenzyme Q10", "coenzyme-q10"), msk("Coenzyme Q10", "coenzyme-q10")),
  r("coq10-insulin", "coq10", ["c:insulin"], bi("Insulin", "انسولین"), "minor", "clinical", bi("May change the insulin requirement.", "ممکن است نیاز به انسولین را تغییر دهد."), A.gluc, nccih("Coenzyme Q10", "coenzyme-q10")),
  inr("glucosamine-warfarin", ["glucosamine", "chondroitin"], "moderate", "clinical", bi("Glucosamine–chondroitin may strengthen warfarin and raise INR.", "گلوکوزامین–کندرویتین ممکن است اثر وارفارین را تقویت و INR را بالا ببرد."), msk("Glucosamine", "glucosamine")),
  r("melatonin-fluvoxamine", "melatonin", ["d:fluvoxamine"], bi("Fluvoxamine", "فلووکسامین"), "major", "clinical",
    bi("Fluvoxamine blocks the breakdown of melatonin (CYP1A2), so its level rises many times over.", "فلووکسامین متابولیسم ملاتونین (CYP1A2) را مهار می‌کند و سطح خونی آن چندین برابر می‌شود."),
    bi("Avoid together.", "هم‌زمان مصرف نشود."), melatoninSmpc, msk("Melatonin", "melatonin")),
  inr("melatonin-warfarin", "melatonin", "moderate", "clinical", bi("Melatonin may change the anticoagulant effect of warfarin.", "ملاتونین ممکن است اثر ضدانعقادی وارفارین را تغییر دهد."), melatoninSmpc, nccih("Melatonin", "melatonin-what-you-need-to-know")),
  sedation("melatonin-sedation", "melatonin", "moderate", "clinical", bi("Adds to the sedative effect.", "اثر خواب‌آور را تقویت می‌کند."), melatoninSmpc),
  r("melatonin-nifedipine", "melatonin", ["d:nifedipine"], bi("Nifedipine", "نیفدیپین"), "moderate", "clinical", bi("Blood pressure and heart rate have risen when melatonin was added.", "با افزودن ملاتونین، فشار خون و ضربان قلب بالا رفته است."), A.bp, msk("Melatonin", "melatonin")),
  pressure("arginine-bp", ["arginine", "citrulline"], "moderate", "clinical", bi("Arginine widens blood vessels (citrulline is converted to it), so blood pressure can fall further.", "آرژنین عروق را گشاد می‌کند (سیترولین نیز به آن تبدیل می‌شود) و فشار خون ممکن است بیشتر افت کند."), msk("Arginine", "arginine")),
  r("arginine-nitrate", ["arginine", "citrulline"], ["c:nitrate", "c:pde5"], bi("Nitroglycerin, isosorbide, sildenafil, tadalafil", "نیتروگلیسرین، ایزوسورباید، سیلدنافیل، تادالافیل"), "moderate", "theoretical",
    bi("All act through nitric oxide; together they may cause a marked fall in blood pressure.", "همگی از مسیر نیتریک اکساید اثر می‌کنند و مصرف هم‌زمان ممکن است افت شدید فشار خون ایجاد کند."),
    bi("Avoid with nitrates; caution with sildenafil or tadalafil.", "همراه نیترات‌ها مصرف نشود؛ همراه سیلدنافیل یا تادالافیل با احتیاط."), msk("Arginine", "arginine")),
  r("tyrosine-maoi", "tyrosine", ["c:maoi"], bi("MAO inhibitors (phenelzine, tranylcypromine)", "مهارکننده‌های MAO (فنلزین، ترانیل‌سیپرومین)"), "contraindicated", "label",
    bi("Risk of hypertensive crisis.", "خطر بحران فشار خون."), bi("Do not take together.", "هم‌زمان مصرف نشود."), L.phenelzine),
  r("tryptophan-maoi", "tryptophan", ["c:maoi", "c:maoAnti"], bi("MAO inhibitors, linezolid", "مهارکننده‌های MAO، لینزولید"), "contraindicated", "label",
    bi("Serotonin syndrome with confusion, muscle jerks and fever has been reported.", "سندرم سروتونین با گیجی، پرش عضلانی و تب گزارش شده است."), bi("Do not take together.", "هم‌زمان مصرف نشود."), L.phenelzine),
  r("tryptophan-sero", "tryptophan", SERO, D.sero, "major", "label",
    bi("The serotonin precursor adds to the medicine: risk of serotonin syndrome.", "پیش‌ساز سروتونین به اثر دارو افزوده می‌شود: خطر سندرم سروتونین."),
    bi("Avoid together. Agitation, tremor, sweating or fever: stop and seek help.", "هم‌زمان مصرف نشود. در صورت بی‌قراری، لرزش، تعریق یا تب، مصرف قطع و به پزشک مراجعه شود."), L.sertraline, L.fluvoxamine),
  r("protein-levodopa", ["whey", "bcaa", "tyrosine"], ["d:levodopa"], bi("Levodopa / carbidopa", "لوودوپا / کاربیدوپا"), "moderate", "label",
    bi("High protein or amino-acid intake can delay and lower levodopa uptake.", "دریافت زیاد پروتئین یا آمینواسید می‌تواند جذب لوودوپا را به تأخیر بیندازد و کم کند."),
    bi("Take levodopa 30 to 60 minutes before the protein or amino-acid product.", "لوودوپا 30 تا 60 دقیقه پیش از فرآورده پروتئینی یا آمینواسیدی مصرف شود."), L.levodopa),
  r("caffeine-1a2", ["caffeine", "guarana"], ["d:theophylline", "d:clozapine"], bi("Theophylline, clozapine", "تئوفیلین، کلوزاپین"), "moderate", "label",
    bi("Competes for CYP1A2, so the medicine's level can rise; stopping caffeine suddenly has the opposite effect.", "در متابولیسم با CYP1A2 رقابت می‌کند و سطح دارو ممکن است بالا برود؛ قطع ناگهانی کافئین اثر معکوس دارد."),
    bi("Keep caffeine intake steady and moderate; avoid high-dose caffeine products.", "دریافت کافئین ثابت و در حد متوسط بماند؛ فرآورده‌های پرکافئین مصرف نشود."), L.clozapine, L.theophylline),
  r("caffeine-cipro", ["caffeine", "guarana"], ["d:ciprofloxacin", "d:fluvoxamine"], bi("Ciprofloxacin, fluvoxamine", "سیپروفلوکساسین، فلووکسامین"), "moderate", "label",
    bi("The medicine slows caffeine clearance: palpitations, tremor, insomnia.", "دارو پاک‌سازی کافئین را کند می‌کند: تپش قلب، لرزش، بی‌خوابی."),
    bi("Avoid caffeine products during the course.", "در طول درمان، فرآورده‌های کافئین‌دار مصرف نشود."), L.ciprofloxacin),
  r("caffeine-stimulant", ["caffeine", "guarana"], ["c:sympathomimetic", "c:maoi"], bi("Pseudoephedrine and other stimulants, MAO inhibitors", "سودوافدرین و سایر محرک‌ها، مهارکننده‌های MAO"), "moderate", "label",
    bi("Adds to the rise in heart rate and blood pressure.", "افزایش ضربان قلب و فشار خون را تشدید می‌کند."),
    bi("Avoid high-dose caffeine and pre-workout products.", "فرآورده‌های پرکافئین و Pre-workout مصرف نشود."), L.phenelzine, ema("Guarana seed", "paulliniae-semen"), nccih("Ephedra", "ephedra")),
  r("nac-nitrate", "nac", ["c:nitrate"], bi("Nitroglycerin and other nitrates", "نیتروگلیسرین و سایر نیترات‌ها"), "moderate", "clinical",
    bi("Stronger vasodilation: severe headache and a fall in blood pressure.", "گشادشدن بیشتر عروق: سردرد شدید و افت فشار خون."), bi("Avoid together; if needed, monitor blood pressure.", "هم‌زمان مصرف نشود؛ در صورت ضرورت فشار خون پایش شود."), msk("N-acetylcysteine", "n-acetylcysteine")),
  glucose("ala-glucose", "ala", "minor", "clinical", bi("May add to the glucose-lowering effect.", "ممکن است اثر کاهنده قند خون را افزایش دهد."), msk("Alpha-lipoic acid", "alpha-lipoic-acid")),
  inr("quercetin-warfarin", "quercetin", "moderate", "clinical", bi("A patient on stable warfarin had a raised INR after starting quercetin; it returned to normal when quercetin was stopped.", "در بیماری با وارفارین پایدار، پس از شروع کوئرستین INR بالا رفت و با قطع آن طبیعی شد."), msk("Quercetin", "quercetin")),
  bleed("resveratrol-bleeding", "resveratrol", "minor", "theoretical", bi("May inhibit platelets; at 1 g a day it also inhibited CYP2C9, CYP2D6 and CYP3A4 in volunteers.", "ممکن است پلاکت را مهار کند؛ با 1 g در روز، در داوطلبان CYP2C9، CYP2D6 و CYP3A4 را نیز مهار کرده است."), msk("Resveratrol", "resveratrol")),
  r("redyeast-statin", "redyeast", ["c:statin"], bi("Statins (atorvastatin, rosuvastatin, simvastatin …)", "استاتین‌ها (آتورواستاتین، رزوواستاتین، سیمواستاتین و …)"), "major", "clinical",
    bi("Monacolin K in red yeast rice is lovastatin itself: a double statin dose, with muscle and liver damage.", "موناکولین K موجود در برنج مخمر قرمز همان لوواستاتین است: دوز دوبرابر استاتین، با خطر آسیب عضلانی و کبدی."),
    bi("Do not take together. Report muscle pain or dark urine.", "هم‌زمان مصرف نشود. درد عضلانی یا تیره‌شدن ادرار گزارش شود."), nccih("Red yeast rice", "red-yeast-rice"), msk("Red yeast rice", "red-yeast-rice")),
  r("redyeast-3a4", "redyeast", ["c:strong3a4", "c:mod3a4", "c:calcineurin", "d:gemfibrozil", "c:vka"], bi("Clarithromycin, erythromycin, azole antifungals, HIV protease inhibitors, diltiazem, verapamil, ciclosporin, gemfibrozil, warfarin, grapefruit", "کلاریترومایسین، اریترومایسین، ضدقارچ‌های آزولی، مهارکننده‌های پروتئاز HIV، دیلتیازم، وراپامیل، سیکلوسپورین، جم‌فیبروزیل، وارفارین، گریپ‌فروت"), "major", "clinical",
    bi("The same interactions as lovastatin: its level rises, with a risk of rhabdomyolysis.", "همان تداخل‌های لوواستاتین: سطح آن بالا می‌رود و خطر رابدومیولیز دارد."), bi("Avoid.", "مصرف نشود."), nccih("Red yeast rice", "red-yeast-rice")),
  r("fibre-absorption", ["psyllium", "fibre", "flaxseed"], ["d:levothyroxine", "d:digoxin", "d:lithium", "d:carbamazepine", "c:vka", "d:metformin"], bi("Levothyroxine, digoxin, lithium, carbamazepine, vitamin K antagonists, metformin", "لووتیروکسین، دیگوکسین، لیتیم، کاربامازپین، آنتاگونیست‌های ویتامین K، متفورمین"), "moderate", "label",
    bi("The gel or mucilage can delay and lower absorption.", "ژل یا موسیلاژ می‌تواند جذب را به تأخیر بیندازد و کم کند."),
    bi("Take the named medicines at least 1 hour before the fibre product (levothyroxine 4 hours) and drink enough water. The EMA ispaghula summary advises at least half an hour to one hour before or after other medicines; this rule is limited to the six targets listed here.", "داروهای نام‌برده دست‌کم 1 ساعت پیش از فرآورده فیبری (لووتیروکسین 4 ساعت) مصرف و آب کافی نوشیده شود. خلاصه EMA اسفرزه دست‌کم نیم تا یک ساعت فاصله از سایر داروها را توصیه می‌کند؛ این قاعده به شش هدف فهرست‌شده محدود است."), ema("Ispaghula", "plantaginis-ovatae-seminis-tegumentum"), ema("Linseed", "lini-semen"), L.levothyroxine),
  glucose("psyllium-glucose", ["psyllium", "fibre"], "minor", "clinical", bi("Slows glucose absorption after meals.", "جذب گلوکز پس از غذا را کند می‌کند."), ema("Ispaghula", "plantaginis-ovatae-seminis-tegumentum")),
  r("probiotic-antibiotic", "probiotic", ["c:fluoroquinolone", "c:tetracycline", "d:amoxicillin", "d:cefalexin", "d:azithromycin", "d:clarithromycin", "d:erythromycin", "d:metronidazole", "d:cotrimoxazole"], bi("Antibiotics", "آنتی‌بیوتیک‌ها"), "minor", "clinical",
    bi("The antibiotic can kill the live bacteria; the antibiotic itself is not weakened.", "آنتی‌بیوتیک می‌تواند باکتری‌های زنده را از بین ببرد؛ اثر خود آنتی‌بیوتیک کم نمی‌شود."), bi("Take the probiotic at least 2 hours after the antibiotic.", "پروبیوتیک دست‌کم 2 ساعت پس از آنتی‌بیوتیک مصرف شود."), ods("Probiotics", "Probiotics")),
  r("probiotic-immuno", ["probiotic", "boulardii"], IMM, D.imm, "moderate", "clinical", bi("Live organisms can rarely cause a serious infection in people with severely weakened immunity.", "میکروارگانیسم زنده در افراد با ضعف شدید ایمنی به‌ندرت می‌تواند عفونت جدی ایجاد کند."),
    bi("Avoid in severe immunosuppression, critical illness or with a central venous line.", "در سرکوب شدید ایمنی، بیماری بحرانی یا وجود کاتتر ورید مرکزی مصرف نشود."), nccih("Probiotics", "probiotics-usefulness-and-safety")),
  r("boulardii-antifungal", "boulardii", ["d:fluconazole", "d:ketoconazole", "d:itraconazole", "d:voriconazole", "d:posaconazole"], bi("Oral or systemic antifungals (fluconazole, itraconazole …)", "ضدقارچ‌های خوراکی یا سیستمیک (فلوکونازول، ایتراکونازول و …)"), "moderate", "theoretical",
    bi("S. boulardii is a yeast, so the antifungal kills it.", "S. boulardii مخمر است و داروی ضدقارچ آن را از بین می‌برد."), bi("Do not combine; choose a bacterial probiotic if one is needed.", "هم‌زمان مصرف نشود؛ در صورت نیاز، پروبیوتیک باکتریایی انتخاب شود."), pm("Saccharomyces boulardii antifungal susceptibility")),
  inr("royaljelly-warfarin", "royaljelly", "moderate", "clinical", bi("Raised INR and bleeding were reported in a patient on warfarin.", "در بیمار مصرف‌کننده وارفارین افزایش INR و خونریزی گزارش شده است."), msk("Royal jelly", "royal-jelly")),
  inr("beepollen-warfarin", "beepollen", "moderate", "clinical", bi("A raised INR has been reported.", "افزایش INR گزارش شده است."), pm("bee pollen warfarin interaction")),
  bleed("nattokinase-bleeding", "nattokinase", "major", "clinical", bi("Dissolves fibrin and prolongs clotting; brain haemorrhage was reported with aspirin.", "فیبرین را حل و انعقاد را طولانی می‌کند؛ همراه آسپرین خونریزی مغزی گزارش شده است."), msk("Nattokinase", "nattokinase")),
  inr("vinpocetine-warfarin", "vinpocetine", "minor", "clinical", bi("A small change in the effect of warfarin has been measured.", "تغییر اندکی در اثر وارفارین اندازه‌گیری شده است."), pm("vinpocetine warfarin interaction")),
  bleed("policosanol-bleeding", "policosanol", "minor", "clinical", bi("Has shown an antiplatelet effect.", "اثر ضدپلاکتی نشان داده است."), pm("policosanol platelet aggregation aspirin")),
  r("huperzine-cholinergic", "huperzine", ["d:donepezil", "d:anticholinergic"], bi("Donepezil, rivastigmine; antimuscarinic medicines", "دونپزیل، ریواستیگمین؛ داروهای آنتی‌موسکارینی"), "moderate", "theoretical",
    bi("Huperzine A inhibits cholinesterase: it adds to donepezil and opposes antimuscarinics.", "هوپرزین A کولین‌استراز را مهار می‌کند: اثر دونپزیل را تشدید و با داروهای آنتی‌موسکارینی مقابله می‌کند."), bi("Do not combine.", "هم‌زمان مصرف نشود."), pm("huperzine A cholinesterase inhibitor donepezil")),

  // ---------------------------------------------------------------- herbs
  r("sjw-major", "sjw", ["c:oc", "c:vka", "c:doac", "c:calcineurin", "d:digoxin", "d:hivpi", "d:ritonavir", "d:dolutegravir", "d:efavirenz", "d:theophylline", "d:imatinib", "d:irinotecan", "d:sirolimus"],
    bi("Contraceptive pills, warfarin, apixaban, rivaroxaban, dabigatran, ciclosporin, tacrolimus, digoxin, HIV medicines, theophylline, some cancer medicines", "قرص‌های ضدبارداری، وارفارین، آپیکسابان، ریواروکسابان، دابیگاتران، سیکلوسپورین، تاکرولیموس، دیگوکسین، داروهای HIV، تئوفیلین، برخی داروهای سرطان"), "contraindicated", "label",
    bi("Induces CYP3A4, CYP2C9 and P-glycoprotein and lowers these medicines: pregnancy, clots, transplant rejection or treatment failure have followed.", "CYP3A4، CYP2C9 و P-glycoprotein را القا و سطح این داروها را کم می‌کند؛ بارداری ناخواسته، لخته، رد پیوند یا شکست درمان گزارش شده است."),
    bi("Do not take together. The effect lasts about 2 weeks after stopping; stopping suddenly can raise drug levels, so tell the prescriber.", "هم‌زمان مصرف نشود. اثر تا حدود 2 هفته پس از قطع باقی می‌ماند و قطع ناگهانی می‌تواند سطح دارو را بالا ببرد؛ به پزشک اطلاع داده شود."), nccih("St. John's Wort", "st-johns-wort"), L.cyclosporine, L.apixaban, L.tacrolimus),
  r("sjw-sero", "sjw", [...SERO, "c:maoi"], bi("SSRIs, SNRIs, tricyclics, MAO inhibitors, triptans, tramadol", "داروهای SSRI و SNRI، ضدافسردگی‌های سه‌حلقه‌ای، مهارکننده‌های MAO، تریپتان‌ها، ترامادول"), "major", "label",
    bi("Risk of serotonin syndrome.", "خطر سندرم سروتونین."), bi("Do not take together; leave 2 weeks between them.", "هم‌زمان مصرف نشود؛ بین آن‌ها 2 هفته فاصله باشد."), L.sertraline, nccih("St. John's Wort", "st-johns-wort")),
  r("sjw-voriconazole", "sjw", ["d:voriconazole"], bi("Voriconazole", "وریکونازول"), "contraindicated", "label",
    sjwVoriconazole.effect, sjwVoriconazole.action, dm("VFEND", "ce3ef5cf-3087-4d92-9d94-9eb8287228db")),
  r("sjw-clopidogrel", "sjw", ["d:clopidogrel"], bi("Clopidogrel", "کلوپیدوگرل"), "major", "clinical",
    sjwClopidogrel.effect, sjwClopidogrel.action, { kind: "other", label: "Lau et al. — PMID 20980920", url: "https://pubmed.ncbi.nlm.nih.gov/20980920/" },
    dm("clopidogrel", "e5ee3807-5c9d-4b65-b188-4159a0fb1c85")),
  r("sjw-3a4", "sjw", ["c:benzo3a4", "c:statin3a4", "d:atorvastatin", "c:ndhp", "d:amlodipine", "d:nifedipine", "d:felodipine", "c:opioid3a4", "d:phenytoin", "d:phenobarbital", "d:carbamazepine", "d:clozapine", "c:ppi"], bi("Alprazolam, midazolam, simvastatin, atorvastatin, amlodipine, diltiazem, methadone, oxycodone, phenytoin, clozapine, omeprazole", "آلپرازولام، میدازولام، سیمواستاتین، آتورواستاتین، آملودیپین، دیلتیازم، متادون، اکسی‌کدون، فنی‌توئین، کلوزاپین، امپرازول"), "major", "label",
    bi("Enzyme induction lowers the medicine's level and effect.", "القای آنزیمی سطح و اثر دارو را کم می‌کند."), bi("Avoid; choose another treatment for low mood with the doctor.", "مصرف نشود؛ برای خلق پایین، درمان دیگری با نظر پزشک انتخاب شود."), msk("St. John's Wort", "st-john-wort"), L.phenytoin),
  bleed("ginkgo-bleeding", "ginkgo", "moderate", "clinical", bi("Prolonged bleeding time and bleeding have been reported; warfarin studies found no clear interaction. Ginkgo may also raise dabigatran levels.", "افزایش زمان خونریزی و موارد خونریزی گزارش شده است؛ مطالعات با وارفارین تداخل روشنی نشان نداده‌اند. جینکو ممکن است سطح دابیگاتران را نیز بالا ببرد."), ema("Ginkgo leaf", "ginkgo-folium"), nccih("Ginkgo", "ginkgo"), msk("Ginkgo", "ginkgo")),
  r("ginkgo-seizure", "ginkgo", ["d:phenytoin", "d:valproate", "d:carbamazepine", "d:phenobarbital", "d:lamotrigine", "d:levetiracetam", "d:chlorpromazine", "d:clozapine", "d:bupropion"], bi("Anticonvulsants; medicines that lower the seizure threshold", "داروهای ضدتشنج؛ داروهای کاهنده آستانه تشنج"), "moderate", "clinical",
    bi("Seizures have been reported.", "تشنج گزارش شده است."), bi("Avoid in epilepsy.", "در صرع مصرف نشود."), msk("Ginkgo", "ginkgo")),
  r("ginkgo-efavirenz", "ginkgo", ["d:efavirenz"], bi("Efavirenz", "افاویرنز"), "major", "label", bi("Lower efavirenz levels with loss of viral control have been reported.", "کاهش سطح افاویرنز و از دست رفتن کنترل ویروس گزارش شده است."), bi("Do not take together.", "هم‌زمان مصرف نشود."), ema("Ginkgo leaf", "ginkgo-folium")),
  r("ginkgo-nifedipine", "ginkgo", ["d:nifedipine"], bi("Nifedipine", "نیفدیپین"), "moderate", "label", bi("Peak nifedipine levels rose by up to 100% in some people, with dizziness and hot flushes.", "در برخی افراد حداکثر سطح نیفدیپین تا 100% بالا رفت و سرگیجه و گرگرفتگی ایجاد شد."), A.bp, ema("Ginkgo leaf", "ginkgo-folium")),
  bleed("garlic-bleeding", "garlic", "moderate", "clinical", bi("Garlic supplements inhibit platelets and may increase bleeding; garlic as food is fine.", "مکمل سیر پلاکت را مهار می‌کند و ممکن است خونریزی را بیشتر کند؛ سیر در حد غذا مشکلی ندارد."), nccih("Garlic", "garlic"), msk("Garlic", "garlic")),
  r("garlic-hiv", "garlic", ["d:hivpi", "d:ritonavir"], bi("Saquinavir, darunavir", "ساکویناویر، داروناویر"), "contraindicated", "label", bi("Garlic supplements halved saquinavir levels in volunteers; viral rebound was reported with darunavir.", "مکمل سیر سطح ساکویناویر را در داوطلبان تقریباً نصف کرد؛ با داروناویر بازگشت ویروس گزارش شده است."), bi("Do not take garlic supplements with these medicines.", "مکمل سیر همراه این داروها مصرف نشود."), ema("Garlic", "allii-sativi-bulbus"), msk("Garlic", "garlic")),
  inr("ginseng-warfarin", "ginseng", "moderate", "clinical", bi("Has been reported to weaken warfarin; studies disagree.", "کاهش اثر وارفارین گزارش شده است؛ نتایج مطالعات یکسان نیست."), msk("Asian ginseng", "ginseng-asian")),
  glucose("ginseng-glucose", "ginseng", "moderate", "clinical", bi("May strengthen insulin and sulfonylureas.", "ممکن است اثر انسولین و سولفونیل‌اوره‌ها را تقویت کند."), msk("Asian ginseng", "ginseng-asian")),
  r("ginseng-maoi", "ginseng", ["c:maoi"], bi("MAO inhibitors", "مهارکننده‌های MAO"), "moderate", "clinical", bi("Mania-like symptoms, headache and tremor have been reported.", "علائم شبه‌مانیا، سردرد و لرزش گزارش شده است."), bi("Avoid together.", "هم‌زمان مصرف نشود."), msk("Asian ginseng", "ginseng-asian")),
  r("ginseng-imatinib", "ginseng", ["d:imatinib"], bi("Imatinib", "ایماتینیب"), "moderate", "clinical", bi("Liver toxicity was reported in one patient.", "در یک بیمار سمیت کبدی گزارش شده است."), bi("Avoid during treatment.", "در طول درمان مصرف نشود."), msk("Asian ginseng", "ginseng-asian")),
  r("eleuthero-digoxin", "eleuthero", ["d:digoxin"], bi("Digoxin", "دیگوکسین"), "minor", "clinical", bi("A falsely raised digoxin test result has been reported.", "افزایش کاذب نتیجه آزمایش دیگوکسین گزارش شده است."), bi("Tell the laboratory; judge by symptoms and ECG as well.", "به آزمایشگاه اطلاع داده شود؛ علائم بالینی و ECG نیز ملاک باشد."), pm("Siberian ginseng digoxin serum level")),
  r("licorice-potassium", "licorice", ["c:thiazide", "c:loop", "d:digoxin", "c:corticosteroid"], bi("Thiazide and loop diuretics, digoxin, corticosteroids", "دیورتیک‌های تیازیدی و لوپ، دیگوکسین، کورتیکواستروئیدها"), "major", "label",
    bi("Glycyrrhizin acts like aldosterone: potassium falls and digoxin becomes more toxic; it also prolongs the effect of corticosteroids.", "گلیسیریزین اثری شبیه آلدوسترون دارد: پتاسیم خون کاهش و سمیت دیگوکسین افزایش می‌یابد؛ اثر کورتیکواستروئید را نیز طولانی می‌کند."),
    bi("Avoid, especially for more than a few days. Products without glycyrrhizin (DGL) do not have this effect.", "به‌ویژه برای بیش از چند روز مصرف نشود. فرآورده‌های بدون گلیسیریزین (DGL) این اثر را ندارند."), ema("Liquorice root", "liquiritiae-radix"), msk("Licorice", "licorice"), nccih("Licorice Root", "licorice-root")),
  r("licorice-bp", "licorice", BP, D.bp, "moderate", "label", bi("Raises blood pressure and works against the treatment.", "فشار خون را بالا می‌برد و با درمان مقابله می‌کند."), bi("Avoid in high blood pressure, heart failure or kidney disease.", "در فشار خون بالا، نارسایی قلبی یا بیماری کلیه مصرف نشود."), ema("Liquorice root", "liquiritiae-radix"), msk("Licorice", "licorice")),
  r("licorice-other", "licorice", ["c:vka", "c:calcineurin"], bi("Warfarin, ciclosporin", "وارفارین، سیکلوسپورین"), "minor", "theoretical", bi("May speed the clearance of these medicines.", "ممکن است پاک‌سازی این داروها را تسریع کند."), bi("Avoid regular use, or monitor INR or drug levels.", "از مصرف منظم پرهیز یا INR و سطح دارو پایش شود."), msk("Licorice", "licorice")),
  bleed("turmeric-bleeding", "turmeric", "moderate", "clinical", bi("Medicinal doses may increase bleeding; one case with warfarin has been reported. As a spice it is fine.", "دوز دارویی ممکن است خونریزی را بیشتر کند؛ یک مورد همراه وارفارین گزارش شده است. مصرف به‌عنوان ادویه مشکلی ندارد."), msk("Turmeric", "turmeric"), { kind: "other", label: "NHS Wales — Turmeric interactions", url: "https://www.wmic.wales.nhs.uk/turmeric-potential-interactions/" }),
  r("piperine-levels", "pepper", ["d:phenytoin", "d:propranolol", "d:theophylline", "d:carbamazepine"], bi("Phenytoin, propranolol, theophylline, carbamazepine", "فنی‌توئین، پروپرانولول، تئوفیلین، کاربامازپین"), "minor", "clinical", bi("Piperine, added to raise absorption, has also raised the blood levels of these medicines.", "پیپرین که برای افزایش جذب افزوده می‌شود، سطح خونی این داروها را نیز بالا برده است."), bi("Watch for side effects; check levels where they are measured.", "به عوارض توجه و در صورت امکان سطح دارو کنترل شود."), pm("piperine phenytoin propranolol theophylline pharmacokinetics")),
  bleed("ginger-bleeding", "ginger", "minor", "theoretical", bi("May inhibit platelets at medicinal doses; the evidence is inconclusive.", "در دوز دارویی ممکن است پلاکت را مهار کند؛ شواهد قطعی نیست."), msk("Ginger", "ginger")),
  glucose("ginger-glucose", "ginger", "minor", "theoretical", bi("May lower blood glucose a little further.", "ممکن است قند خون را اندکی بیشتر کم کند."), msk("Ginger", "ginger")),
  r("greentea-uptake", "greentea", ["d:nadolol", "d:rosuvastatin"], bi("Nadolol, rosuvastatin", "نادولول، رزوواستاتین"), "moderate", "clinical", bi("Green tea extract lowered the blood levels of these medicines in volunteers.", "عصاره چای سبز سطح خونی این داروها را در داوطلبان کم کرده است."), bi("Avoid the extract; do not take the medicine with green tea.", "عصاره مصرف نشود؛ دارو همراه چای سبز خورده نشود."), msk("Green tea", "green-tea"), nccih("Green Tea", "green-tea")),
  inr("greentea-warfarin", "greentea", "minor", "theoretical", bi("Very large amounts may supply enough vitamin K to weaken warfarin.", "مقادیر بسیار زیاد ممکن است آن‌قدر ویتامین K برساند که اثر وارفارین کم شود."), msk("Green tea", "green-tea")),
  inr("milkthistle-warfarin", "milkthistle", "moderate", "clinical", bi("INR rose from 2.64 to 4.12 in a man on warfarin who took a product with milk thistle.", "در مردی تحت درمان با وارفارین که فرآورده حاوی خار مریم مصرف کرده بود، INR از 2.64 به 4.12 رسید."), msk("Milk thistle", "milk-thistle")),
  r("milkthistle-sirolimus", "milkthistle", ["d:sirolimus"], bi("Sirolimus", "سیرولیموس"), "moderate", "clinical", bi("May slow the clearance of sirolimus.", "ممکن است پاک‌سازی سیرولیموس را کند کند."), bi("Monitor sirolimus levels.", "سطح خونی سیرولیموس پایش شود."), msk("Milk thistle", "milk-thistle")),
  r("echinacea-immuno", "echinacea", IMM, D.imm, "moderate", "theoretical", bi("Stimulates immunity and may work against these medicines.", "ایمنی را تحریک می‌کند و ممکن است با اثر این داروها مقابله کند."), A.imm, nccih("Echinacea", "echinacea"), msk("Echinacea", "echinacea")),
  bleed("sawpalmetto-bleeding", "sawpalmetto", "moderate", "label", bi("Bleeding and raised INR with warfarin have been described in case reports.", "در گزارش‌های موردی خونریزی و افزایش INR همراه وارفارین توصیف شده است."), ema("Saw palmetto fruit", "sabalis-serrulatae-fructus"), msk("Saw palmetto", "saw-palmetto")),
  inr("cranberry-warfarin", "cranberry", "moderate", "clinical", bi("Large amounts may raise INR; the evidence conflicts.", "مقادیر زیاد ممکن است INR را بالا ببرد؛ شواهد متناقض است."), nccih("Cranberry", "cranberry"), msk("Cranberry", "cranberry")),
  r("cranberry-tacrolimus", "cranberry", ["d:tacrolimus"], bi("Tacrolimus", "تاکرولیموس"), "moderate", "clinical", bi("Low tacrolimus levels were reported in a transplant patient taking cranberry extract.", "در بیمار پیوندی مصرف‌کننده عصاره کرنبری، سطح پایین تاکرولیموس گزارش شده است."), bi("Avoid the extract after a transplant.", "پس از پیوند، عصاره مصرف نشود."), msk("Cranberry", "cranberry")),
  bleed("bilberry-bleeding", "bilberry", "minor", "clinical", bi("One case of bleeding has been reported.", "یک مورد خونریزی گزارش شده است."), msk("Bilberry", "bilberry-fruit")),
  inr("fenugreek-warfarin", "fenugreek", "moderate", "clinical", bi("Raised INR has been reported.", "افزایش INR گزارش شده است."), msk("Fenugreek", "fenugreek")),
  glucose("fenugreek-glucose", "fenugreek", "moderate", "clinical", bi("Large amounts lower blood glucose.", "مقادیر زیاد قند خون را کم می‌کند."), nccih("Fenugreek", "fenugreek")),
  glucose("cinnamon-glucose", "cinnamon", "minor", "theoretical", bi("Supplement doses may lower blood glucose a little further.", "دوز مکمل ممکن است قند خون را اندکی بیشتر کم کند."), nccih("Cinnamon", "cinnamon")),
  r("cinnamon-statin", "cinnamon", ["c:statin", "d:paracetamol", "d:methotrexate"], bi("Statins and other medicines that can harm the liver", "استاتین‌ها و سایر داروهای با احتمال آسیب کبدی"), "minor", "clinical", bi("Cassia cinnamon contains coumarin; hepatitis was reported with a statin.", "دارچین Cassia حاوی کومارین است؛ همراه استاتین هپاتیت گزارش شده است."), bi("Avoid long use of high doses, above all in liver disease.", "به‌ویژه در بیماری کبدی، از مصرف طولانی با دوز بالا پرهیز شود."), msk("Cinnamon", "cinnamon")),
  glucose("gymnema-glucose", "gymnema", "moderate", "clinical", bi("Lowers blood glucose and has allowed smaller doses of diabetes medicines.", "قند خون را کم می‌کند و در مطالعات نیاز به داروی دیابت را کاهش داده است."), pm("Gymnema sylvestre insulin glibenclamide diabetes")),
  glucose("bittermelon-glucose", "bittermelon", "moderate", "clinical", bi("Adds to insulin and other glucose-lowering medicines.", "اثر انسولین و سایر داروهای کاهنده قند خون را افزایش می‌دهد."), msk("Bitter melon", "bitter-melon")),
  r("nigella-cyp", "nigella", ["d:dextromethorphan", "d:metoprolol", "d:codeine", "d:tramadol", "c:benzo3a4", "c:calcineurin"], bi("Medicines cleared by CYP2D6 or CYP3A4", "داروهای متابولیزه با CYP2D6 یا CYP3A4"), "minor", "clinical", bi("Black seed inhibits CYP2D6 and CYP3A4 and may raise their levels.", "سیاه‌دانه CYP2D6 و CYP3A4 را مهار می‌کند و ممکن است سطح آن‌ها را بالا ببرد."), bi("Watch for side effects at medicinal doses.", "در دوز دارویی به عوارض توجه شود."), msk("Nigella sativa", "nigella-sativa")),
  inr("nigella-warfarin", "nigella", "minor", "theoretical", bi("Its constituent thymoquinone affected warfarin metabolism in the laboratory.", "تیموکینون موجود در آن در آزمایشگاه بر متابولیسم وارفارین اثر گذاشته است."), msk("Nigella sativa", "nigella-sativa")),
  r("laxative-potassium", ["senna", "aloe"], ["d:digoxin", "c:thiazide", "c:loop", "c:corticosteroid", "c:qt"], bi("Digoxin, thiazide and loop diuretics, corticosteroids, medicines that prolong QT", "دیگوکسین، دیورتیک‌های تیازیدی و لوپ، کورتیکواستروئیدها، داروهای طولانی‌کننده QT"), "moderate", "label",
    bi("Long use or overuse lowers potassium, which raises digoxin toxicity and the risk of arrhythmia. For aloe this applies to the latex, not the inner gel.", "مصرف طولانی یا بیش از حد پتاسیم را کم می‌کند و سمیت دیگوکسین و خطر آریتمی را بالا می‌برد. در آلوئه‌ورا این موضوع مربوط به شیره (Latex) است، نه ژل داخلی برگ."),
    bi("No more than 1 to 2 weeks without a doctor; avoid with licorice.", "بدون نظر پزشک بیش از 1 تا 2 هفته مصرف نشود؛ همراه شیرین‌بیان مصرف نشود."), ema("Senna leaf", "sennae-folium")),
  r("blackcohosh-liver", "blackcohosh", ["c:statin", "d:tamoxifen", "d:methotrexate", "d:paracetamol"], bi("Statins, tamoxifen, medicines that can harm the liver", "استاتین‌ها، تاموکسیفن، داروهای با احتمال آسیب کبدی"), "minor", "clinical", bi("Rare liver injury has been reported with products labelled black cohosh; it may interfere with tamoxifen.", "با فرآورده‌های کوهوش سیاه به‌ندرت آسیب کبدی گزارش شده است؛ ممکن است با تاموکسیفن تداخل کند."), bi("Stop if there is dark urine, jaundice or marked tiredness; ask the oncologist in breast cancer.", "در صورت تیرگی ادرار، زردی یا خستگی شدید قطع شود؛ در سرطان پستان با انکولوژیست مشورت شود."), nccih("Black Cohosh", "black-cohosh"), msk("Black cohosh", "black-cohosh")),
  r("vitex-dopamine", ["vitex"], ["d:dopamineagonist", "d:levodopa", "d:haloperidol", "d:risperidone", "d:chlorpromazine", "d:metoclopramide", "d:domperidone", "c:oc"], bi("Bromocriptine, cabergoline, levodopa; metoclopramide, haloperidol, risperidone; hormonal contraceptives", "بروموکریپتین، کابرگولین، لوودوپا؛ متوکلوپرامید، هالوپریدول، ریسپریدون؛ ضدبارداری‌های هورمونی"), "moderate", "theoretical", bi("Acts on dopamine receptors and has hormonal effects, so it may add to or oppose these medicines.", "بر گیرنده‌های دوپامین و مسیرهای هورمونی اثر می‌گذارد و ممکن است اثر این داروها را تشدید یا تضعیف کند."), bi("Avoid together without medical advice.", "بدون نظر پزشک هم‌زمان مصرف نشود."), msk("Chasteberry", "chasteberry"), ema("Agnus castus", "agni-casti-fructus")),
  inr("dongquai-warfarin", "dongquai", "moderate", "clinical", bi("May add to the anticoagulant effect.", "ممکن است اثر ضدانعقادی را افزایش دهد."), msk("Dong quai", "dong-quai")),
  bleed("redclover-bleeding", "redclover", "minor", "theoretical", bi("May increase the effect of these medicines.", "ممکن است اثر این داروها را افزایش دهد."), msk("Red clover", "red-clover")),
  r("phytoestrogen-tamoxifen", ["redclover", "soy"], ["d:tamoxifen"], bi("Tamoxifen, aromatase inhibitors", "تاموکسیفن، مهارکننده‌های آروماتاز"), "moderate", "theoretical", bi("Concentrated isoflavones act weakly like oestrogen and may work against the treatment.", "ایزوفلاون تغلیظ‌شده اثر ضعیف استروژنی دارد و ممکن است با درمان مقابله کند."), bi("Avoid isoflavone supplements during breast cancer treatment unless the oncologist agrees; soy foods are a separate question.", "در طول درمان سرطان پستان، مکمل ایزوفلاون جز با موافقت انکولوژیست مصرف نشود؛ غذاهای حاوی سویا موضوع جداگانه‌ای است."), msk("Soy", "soy")),
  r("redclover-methotrexate", "redclover", ["d:methotrexate"], bi("Methotrexate", "متوترکسات"), "moderate", "clinical", bi("Severe vomiting and stomach pain were reported with methotrexate injections.", "همراه تزریق متوترکسات، استفراغ و درد شدید معده گزارش شده است."), bi("Do not take together.", "هم‌زمان مصرف نشود."), msk("Red clover", "red-clover")),
  r("soy-levothyroxine", "soy", ["d:levothyroxine"], bi("Levothyroxine", "لووتیروکسین"), "moderate", "label", bi("Soy can bind levothyroxine and lower its absorption.", "سویا می‌تواند با لووتیروکسین پیوند دهد و جذب آن را کم کند."), bi("Separate by 4 hours and keep soy intake steady.", "4 ساعت فاصله رعایت و مصرف سویا ثابت نگه داشته شود."), L.levothyroxine),
  r("hawthorn-digoxin", "hawthorn", ["d:digoxin"], bi("Digoxin", "دیگوکسین"), "minor", "theoretical", bi("Acts on the heart and may add to digoxin or disturb its assay; a small human study found no change in levels.", "بر قلب اثر می‌گذارد و ممکن است به اثر دیگوکسین افزوده یا آزمایش آن را مختل کند؛ در یک مطالعه کوچک انسانی سطح دارو تغییر نکرد."), bi("Only with the cardiologist's agreement.", "فقط با موافقت پزشک متخصص قلب."), msk("Hawthorn", "hawthorn")),
  pressure("hawthorn-bp", "hawthorn", "minor", "clinical", bi("May lower blood pressure a little further.", "ممکن است فشار خون را اندکی بیشتر کم کند."), nccih("Hawthorn", "hawthorn")),
  r("yohimbe-antidepressant", "yohimbe", ["c:maoi", "c:tca", "c:snri"], bi("MAO inhibitors, tricyclic antidepressants", "مهارکننده‌های MAO، ضدافسردگی‌های سه‌حلقه‌ای"), "contraindicated", "clinical", bi("Raises noradrenaline: dangerous rises in blood pressure.", "نوراپی‌نفرین را بالا می‌برد: افزایش خطرناک فشار خون."), bi("Do not take together.", "هم‌زمان مصرف نشود."), nccih("Yohimbe", "yohimbe")),
  r("yohimbe-bp", "yohimbe", [...BP, "c:sympathomimetic"], bi("Blood-pressure medicines, stimulants, decongestants", "داروهای ضدفشار خون، محرک‌ها، ضداحتقان‌ها"), "major", "clinical", bi("Raises blood pressure and heart rate and opposes the treatment.", "فشار خون و ضربان قلب را بالا می‌برد و با درمان مقابله می‌کند."), bi("Avoid in heart disease, high blood pressure or anxiety.", "در بیماری قلبی، فشار خون بالا یا اضطراب مصرف نشود."), nccih("Yohimbe", "yohimbe")),
  r("bitterorange-stimulant", "bitterorange", ["c:maoi", "c:sympathomimetic", ...BP], bi("MAO inhibitors, stimulants, decongestants, blood-pressure medicines", "مهارکننده‌های MAO، محرک‌ها، ضداحتقان‌ها، داروهای ضدفشار خون"), "moderate", "theoretical", bi("Synephrine is a stimulant and can raise blood pressure and heart rate, more so with caffeine.", "سینفرین محرک است و می‌تواند فشار خون و ضربان قلب را بالا ببرد، به‌ویژه همراه کافئین."), bi("Do not take with MAO inhibitors; avoid in heart disease.", "همراه مهارکننده MAO مصرف نشود؛ در بیماری قلبی پرهیز شود."), nccih("Bitter Orange", "bitter-orange")),
  r("ashwagandha-thyroid", "ashwagandha", ["d:levothyroxine", "d:methimazole"], bi("Levothyroxine, antithyroid medicines", "لووتیروکسین، داروهای ضدتیروئید"), "moderate", "clinical", bi("May raise thyroid hormone; thyrotoxicosis has been reported.", "ممکن است هورمون تیروئید را بالا ببرد؛ تیروتوکسیکوز گزارش شده است."), bi("Avoid in thyroid disease, or recheck TSH.", "در بیماری تیروئید مصرف نشود یا TSH دوباره کنترل شود."), nccih("Ashwagandha", "ashwagandha")),
  sedation("ashwagandha-sedation", "ashwagandha", "moderate", "clinical", bi("Adds to sedation; may also interact with anticonvulsants.", "خواب‌آوری را بیشتر می‌کند؛ ممکن است با داروهای ضدتشنج نیز تداخل کند."), nccih("Ashwagandha", "ashwagandha"), msk("Ashwagandha", "ashwagandha")),
  glucose("ashwagandha-glucose", "ashwagandha", "moderate", "clinical", bi("May lower blood glucose further.", "ممکن است قند خون را بیشتر کم کند."), nccih("Ashwagandha", "ashwagandha")),
  pressure("ashwagandha-bp", "ashwagandha", "moderate", "clinical", bi("May lower blood pressure further.", "ممکن است فشار خون را بیشتر کم کند."), nccih("Ashwagandha", "ashwagandha")),
  r("ashwagandha-immuno", "ashwagandha", IMM, D.imm, "moderate", "clinical", bi("May stimulate immunity and work against these medicines.", "ممکن است ایمنی را تحریک و با اثر این داروها مقابله کند."), A.imm, nccih("Ashwagandha", "ashwagandha")),
  r("rhodiola-losartan", "rhodiola", ["d:losartan"], bi("Losartan", "لوزارتان"), "moderate", "clinical", bi("An interaction with losartan has been reported.", "تداخل با لوزارتان گزارش شده است."), A.bp, nccih("Rhodiola", "rhodiola")),
  r("rhodiola-other", "rhodiola", [...SERO, "c:vka", "d:phenytoin"], bi("Antidepressants; warfarin, phenytoin", "داروهای ضدافسردگی؛ وارفارین، فنی‌توئین"), "minor", "theoretical", bi("Has some MAO-inhibiting activity and modestly inhibits CYP2C9.", "تا حدی MAO را مهار و CYP2C9 را به‌طور خفیف مهار می‌کند."), bi("Avoid with antidepressants; monitor INR or phenytoin levels.", "همراه ضدافسردگی مصرف نشود؛ INR یا سطح فنی‌توئین پایش شود."), msk("Rhodiola", "rhodiola")),
  bleed("horsechestnut-bleeding", "horsechestnut", "minor", "theoretical", bi("Contains aesculin, a hydroxycoumarin; the EMA monograph reports no interaction.", "حاوی آسکولین (یک هیدروکسی‌کومارین) است؛ در مونوگراف EMA تداخلی گزارش نشده است."), msk("Horse chestnut", "horse-chestnut")),
  inr("devilsclaw-warfarin", "devilsclaw", "moderate", "clinical", bi("Bruising was reported in a patient on warfarin.", "در بیمار مصرف‌کننده وارفارین، کبودی گزارش شده است."), pm("devil's claw Harpagophytum warfarin")),
  bleed("feverfew-bleeding", "feverfew", "minor", "theoretical", bi("Its active constituent inhibits platelets.", "ماده مؤثر آن پلاکت را مهار می‌کند."), msk("Feverfew", "feverfew")),
  bleed("primrose-bleeding", "eveningprimrose", "minor", "clinical", bi("Several months of gamma-linolenic acid prolonged bleeding time in a small study.", "در یک مطالعه کوچک، مصرف چندماهه گاما لینولنیک اسید زمان خونریزی را طولانی کرد."), msk("Evening primrose oil", "evening-primrose-oil")),
  pressure("nettle-bp", "nettle", "minor", "theoretical", bi("May add to diuretics and blood-pressure medicines.", "ممکن است اثر دیورتیک و داروهای فشار خون را افزایش دهد."), msk("Nettle", "nettle")),
  r("dandelion-diuretic", "dandelion", ["c:thiazide", "c:loop", "c:kSparing", "d:lithium"], bi("Diuretics, lithium", "دیورتیک‌ها، لیتیم"), "minor", "theoretical", bi("Has a diuretic effect of its own.", "خود اثر دیورتیک دارد."), bi("Avoid regular use with these medicines.", "همراه این داروها به‌طور منظم مصرف نشود."), nccih("Dandelion", "dandelion"), msk("Dandelion", "dandelion")),
  glucose("dandelion-glucose", "dandelion", "minor", "theoretical", bi("May lower blood glucose.", "ممکن است قند خون را کم کند."), nccih("Dandelion", "dandelion")),
  r("berberine-ciclosporin", "berberis", ["c:calcineurin"], bi("Ciclosporin, tacrolimus", "سیکلوسپورین، تاکرولیموس"), "major", "clinical", bi("Berberine raises ciclosporin levels. Barberry root and bark are rich in it; the fruit has very little.", "بربرین سطح سیکلوسپورین را بالا می‌برد. ریشه و پوست زرشک سرشار از آن است؛ میوه مقدار بسیار کمی دارد."), bi("Do not take berberine products after a transplant.", "پس از پیوند، فرآورده حاوی بربرین مصرف نشود."), nccih("Berberine", "berberine-and-weight-loss-what-you-need-to-know")),
  glucose("berberine-glucose", "berberis", "moderate", "clinical", bi("Berberine lowers blood glucose.", "بربرین قند خون را کم می‌کند."), pm("berberine metformin type 2 diabetes interaction")),
  bleed("andrographis-bleeding", "andrographis", "minor", "theoretical", bi("Inhibited platelets in the laboratory.", "در آزمایشگاه پلاکت را مهار کرده است."), msk("Andrographis", "andrographis")),
  pressure("andrographis-bp", "andrographis", "minor", "clinical", bi("Small, short falls in blood pressure were seen in healthy people.", "در افراد سالم افت اندک و گذرای فشار خون دیده شده است."), msk("Andrographis", "andrographis")),
  r("andrographis-theophylline", "andrographis", ["d:theophylline"], bi("Theophylline / aminophylline", "تئوفیلین / آمینوفیلین"), "moderate", "theoretical", bi("Inhibits CYP1A2 and may raise the level.", "CYP1A2 را مهار می‌کند و ممکن است سطح دارو را بالا ببرد."), bi("Avoid together.", "هم‌زمان مصرف نشود."), msk("Andrographis", "andrographis")),
  bleed("catsclaw-bleeding", "catsclaw", "minor", "theoretical", bi("May interact with anticoagulants and antiplatelets.", "ممکن است با ضدانعقادها و ضدپلاکت‌ها تداخل کند."), nccih("Cat's Claw", "cats-claw")),
  pressure("catsclaw-bp", "catsclaw", "minor", "theoretical", bi("May lower blood pressure further.", "ممکن است فشار خون را بیشتر کم کند."), nccih("Cat's Claw", "cats-claw")),
  bleed("grapeseed-bleeding", "grapeseed", "minor", "theoretical", bi("Has antiplatelet activity in the laboratory.", "در آزمایشگاه اثر ضدپلاکتی دارد."), msk("Grape seed", "grape-seed")),
  bleed("boswellia-bleeding", "boswellia", "minor", "theoretical", bi("Extracts can inhibit platelets; raised INR has been described.", "عصاره آن می‌تواند پلاکت را مهار کند؛ افزایش INR نیز توصیف شده است."), msk("Boswellia", "boswellia"), pm("Boswellia serrata warfarin INR")),
  bleed("bromelain-bleeding", "bromelain", "minor", "theoretical", bi("Has shown an antithrombotic effect.", "اثر ضدترومبوز نشان داده است."), msk("Bromelain", "bromelain")),
  r("bromelain-antibiotic", "bromelain", ["c:tetracycline", "d:amoxicillin"], bi("Tetracyclines, amoxicillin", "تتراسایکلین‌ها، آموکسی‌سیلین"), "minor", "clinical", bi("May raise the antibiotic's level.", "ممکن است سطح آنتی‌بیوتیک را بالا ببرد."), bi("Usually no action needed.", "معمولاً اقدامی لازم نیست."), msk("Bromelain", "bromelain")),
  r("astragalus-immuno", "astragalus", IMM, D.imm, "major", "clinical", bi("Stimulates immunity; tacrolimus levels fell by nearly half in one patient.", "ایمنی را تحریک می‌کند؛ در یک بیمار سطح تاکرولیموس تقریباً نصف شد."), A.imm, nccih("Astragalus", "astragalus"), msk("Astragalus", "astragalus")),
  bleed("reishi-bleeding", "reishi", "moderate", "clinical", bi("May increase bleeding.", "ممکن است خونریزی را بیشتر کند."), msk("Reishi", "reishi-mushroom")),
  r("mushroom-immuno", ["reishi", "mushroom"], IMM, D.imm, "moderate", "theoretical", bi("Stimulates the immune response.", "پاسخ ایمنی را تحریک می‌کند."), A.imm, msk("Reishi", "reishi-mushroom")),
  inr("maitake-warfarin", "mushroom", "moderate", "clinical", bi("Raised INR was reported with maitake.", "با مایتاکه افزایش INR گزارش شده است."), msk("Maitake", "maitake")),
  glucose("maitake-glucose", "mushroom", "minor", "clinical", bi("Maitake may add to diabetes medicines.", "مایتاکه ممکن است اثر داروهای دیابت را افزایش دهد."), msk("Maitake", "maitake")),
  inr("goji-warfarin", "goji", "moderate", "clinical", bi("Raised INR has been reported several times.", "افزایش INR چندین بار گزارش شده است."), pm("goji Lycium barbarum warfarin INR")),
  inr("pomegranate-warfarin", "pomegranate", "minor", "clinical", bi("One case report suggests an interaction with the juice.", "یک گزارش موردی از تداخل با آب انار وجود دارد."), msk("Pomegranate", "pomegranate")),
  r("harmala-sero", "harmala", [...SERO, "c:maoi", "c:sympathomimetic", "d:levodopa"], bi("SSRIs, SNRIs, tricyclics, tramadol, triptans, dextromethorphan, pseudoephedrine, levodopa", "داروهای SSRI و SNRI، ضدافسردگی‌های سه‌حلقه‌ای، ترامادول، تریپتان‌ها، دکسترومتورفان، سودوافدرین، لوودوپا"), "contraindicated", "clinical", bi("Harmine and harmaline inhibit MAO-A: serotonin syndrome or a dangerous rise in blood pressure.", "هارمین و هارمالین MAO-A را مهار می‌کنند: سندرم سروتونین یا افزایش خطرناک فشار خون."), bi("Do not take by mouth with these medicines.", "خوراکی همراه این داروها مصرف نشود."), pm("Peganum harmala harmaline monoamine oxidase serotonin syndrome")),
  r("belladonna-antimuscarinic", "belladonna", ["d:anticholinergic", "c:tca", "d:diphenhydramine", "d:promethazine", "d:hydroxyzine", "d:chlorpromazine", "d:clozapine", "d:olanzapine"], bi("Tricyclic antidepressants, sedating antihistamines, hyoscine, trihexyphenidyl, clozapine", "ضدافسردگی‌های سه‌حلقه‌ای، آنتی‌هیستامین‌های خواب‌آور، هیوسین، تری‌هگزی‌فنیدیل، کلوزاپین"), "major", "theoretical", bi("Atropine-like alkaloids add up: dry mouth, urinary retention, fast heartbeat, confusion.", "آلکالوئیدهای شبه‌آتروپین اثر افزایشی دارند: خشکی دهان، احتباس ادرار، تپش قلب، گیجی."), bi("Avoid, above all in older people, glaucoma or an enlarged prostate.", "به‌ویژه در سالمندان، گلوکوم یا بزرگی پروستات مصرف نشود."), pm("Atropa belladonna anticholinergic toxicity")),
  bleed("willow-bleeding", "willow", "moderate", "label", bi("Contains salicylates, relatives of aspirin.", "حاوی سالیسیلات‌ها، هم‌خانواده آسپرین، است."), ema("Willow bark", "salicis-cortex")),
  r("garcinia-sero", "garcinia", SERO, D.sero, "moderate", "clinical", bi("Serotonin toxicity has been reported with an SSRI.", "همراه SSRI سمیت سروتونین گزارش شده است."), bi("Avoid together.", "هم‌زمان مصرف نشود."), nccih("Garcinia Cambogia", "garcinia-cambogia")),
  r("garcinia-liver", "garcinia", ["c:statin", "d:paracetamol", "d:methotrexate", "d:valproate", "d:ketoconazole"], bi("Medicines that can harm the liver", "داروهای با احتمال آسیب کبدی"), "moderate", "clinical", bi("Garcinia itself has caused liver injury, sometimes severe.", "خود گارسینیا آسیب کبدی، گاه شدید، ایجاد کرده است."), bi("Avoid; stop at once if there is jaundice or dark urine.", "مصرف نشود؛ در صورت زردی یا تیرگی ادرار فوراً قطع شود."), nccih("Garcinia Cambogia", "garcinia-cambogia")),
  bleed("forskolin-bleeding", "forskolin", "minor", "theoretical", bi("Inhibits platelets in the laboratory.", "در آزمایشگاه پلاکت را مهار می‌کند."), pm("Coleus forskohlii platelet warfarin interaction")),
  pressure("forskolin-bp", "forskolin", "minor", "theoretical", bi("Widens blood vessels.", "عروق را گشاد می‌کند."), pm("forskolin blood pressure vasodilation")),
  r("spirulina-immuno", "spirulina", IMM, D.imm, "minor", "theoretical", bi("May stimulate immunity.", "ممکن است ایمنی را تحریک کند."), A.imm, pm("spirulina immunostimulant autoimmune")),
  inr("chlorella-warfarin", "spirulina", "minor", "clinical", bi("Chlorella contains vitamin K and has weakened warfarin.", "کلرلا حاوی ویتامین K است و اثر وارفارین را کم کرده است."), pm("Chlorella warfarin vitamin K")),
  r("schisandra-tacrolimus", "schisandra", ["c:calcineurin", "d:sirolimus", "c:benzo3a4"], bi("Tacrolimus, ciclosporin, sirolimus, midazolam", "تاکرولیموس، سیکلوسپورین، سیرولیموس، میدازولام"), "major", "label", bi("Inhibits CYP3A and P-glycoprotein and raises tacrolimus levels.", "CYP3A و P-glycoprotein را مهار می‌کند و سطح تاکرولیموس را بالا می‌برد."), bi("Do not take together outside specialist care.", "جز تحت نظر پزشک متخصص هم‌زمان مصرف نشود."), L.tacrolimus, msk("Schisandra", "schisandra")),
  pressure("oliveleaf-bp", "oliveleaf", "minor", "clinical", bi("Olive leaf extract may lower blood pressure further; the oil does not matter.", "عصاره برگ زیتون ممکن است فشار خون را بیشتر کم کند؛ روغن زیتون اهمیتی ندارد."), msk("Olive leaf", "olive-leaf")),
  r("guggul-3a4", "guggul", ["c:statin3a4", "d:atorvastatin", "c:ndhp", "d:propranolol", "c:oc"], bi("Diltiazem, propranolol, simvastatin, atorvastatin, contraceptive pills", "دیلتیازم، پروپرانولول، سیمواستاتین، آتورواستاتین، قرص‌های ضدبارداری"), "minor", "theoretical", bi("May induce CYP3A4 and lower the medicine's level.", "ممکن است CYP3A4 را القا و سطح دارو را کم کند."), bi("Watch the effect of the medicine.", "اثر دارو پایش شود."), msk("Guggul", "guggul")),
  r("mucuna-levodopa", "mucuna", ["d:levodopa", "d:dopamineagonist"], bi("Levodopa, dopamine agonists", "لوودوپا، آگونیست‌های دوپامین"), "major", "clinical", bi("Contains natural levodopa, so the doses add up: abnormal movements, nausea, low blood pressure.", "حاوی لوودوپای طبیعی است و دوزها با هم جمع می‌شوند: حرکات غیرارادی، تهوع، افت فشار خون."), bi("Do not combine without the neurologist.", "بدون نظر پزشک متخصص مغز و اعصاب هم‌زمان مصرف نشود."), pm("Mucuna pruriens levodopa Parkinson")),
  r("mucuna-maoi", "mucuna", ["c:maoi"], bi("MAO inhibitors", "مهارکننده‌های MAO"), "contraindicated", "label", bi("Levodopa with a non-selective MAO inhibitor can cause hypertensive crisis.", "لوودوپا همراه مهارکننده غیرانتخابی MAO می‌تواند بحران فشار خون ایجاد کند."), bi("Do not take together.", "هم‌زمان مصرف نشود."), L.phenelzine),
  inr("noscapine-warfarin", "noscapine", "major", "clinical", bi("Noscapine cough syrups have markedly raised INR in several reports.", "شربت‌های ضدسرفه حاوی نوسکاپین در چند گزارش INR را به‌شدت بالا برده‌اند."), pm("noscapine warfarin INR")),
  sedation("valerian-sedation", "valerian", "moderate", "clinical", bi("Adds to drowsiness.", "خواب‌آلودگی را بیشتر می‌کند."), nccih("Valerian", "valerian")),
  sedation("calming-herbs-sedation", ["lemonbalm", "passionflower", "hops", "lavender", "chamomile"], "minor", "clinical", bi("Mild calming herbs may add to drowsiness.", "گیاهان آرام‌بخش ملایم ممکن است خواب‌آلودگی را بیشتر کنند."), nccih("Lavender", "lavender"), msk("Passionflower", "passionflower"), msk("Chamomile", "chamomile-german")),
  inr("chamomile-warfarin", "chamomile", "moderate", "clinical", bi("Bleeding with a raised INR has been reported with heavy use.", "با مصرف زیاد، خونریزی همراه افزایش INR گزارش شده است."), nccih("Chamomile", "chamomile"), msk("Chamomile", "chamomile-german")),
  r("chamomile-ciclosporin", "chamomile", ["c:calcineurin"], bi("Ciclosporin", "سیکلوسپورین"), "moderate", "label", bi("Raised ciclosporin levels have been reported.", "افزایش سطح سیکلوسپورین گزارش شده است."), bi("Avoid medicinal amounts after a transplant.", "پس از پیوند، در مقادیر دارویی مصرف نشود."), ema("Matricaria flower", "matricariae-flos"), msk("Chamomile", "chamomile-german")),
  r("peppermint-acid", "peppermint", ["d:antacid", "c:ppi"], bi("Antacids, PPIs, H2 blockers", "آنتی‌اسیدها، داروهای PPI، مهارکننده‌های H2"), "minor", "label", bi("Enteric-coated peppermint oil capsules may dissolve too early and cause heartburn.", "کپسول روکش‌دار روده‌ای روغن نعناع ممکن است زودتر حل شود و سوزش سردل ایجاد کند."), bi("Separate from antacids by at least 2 hours. Applies to coated oil capsules only.", "دست‌کم 2 ساعت از آنتی‌اسید فاصله داده شود. فقط درباره کپسول روکش‌دار روغن نعناع است."), ema("Peppermint oil", "menthae-piperitae-aetheroleum")),
  r("peppermint-felodipine", "peppermint", ["d:felodipine", "c:calcineurin"], bi("Felodipine, ciclosporin", "فلودیپین، سیکلوسپورین"), "minor", "clinical", bi("The oil may change the levels of these medicines.", "روغن آن ممکن است سطح این داروها را تغییر دهد."), bi("Avoid high doses of the oil.", "از دوز بالای روغن پرهیز شود."), msk("Peppermint", "peppermint")),
  r("epimedium-pde5", "epimedium", ["c:nitrate", "c:pde5"], bi("Nitrates, sildenafil, tadalafil", "نیترات‌ها، سیلدنافیل، تادالافیل"), "moderate", "theoretical", bi("Icariin weakly inhibits PDE-5; products sold for sexual function have also been found to hide sildenafil.", "ایکارین PDE-5 را به‌طور ضعیف مهار می‌کند؛ در برخی فرآورده‌های تقویت جنسی نیز سیلدنافیل اعلام‌نشده یافت شده است."), bi("Do not take with nitrates.", "همراه نیترات‌ها مصرف نشود."), pm("icariin phosphodiesterase-5 inhibition")),
  pressure("hibiscus-bp", "hibiscus", "minor", "clinical", bi("Hibiscus tea lowers blood pressure and may add to the medicine.", "چای ترش فشار خون را کم می‌کند و ممکن است به اثر دارو افزوده شود."), pm("Hibiscus sabdariffa hypertension captopril lisinopril")),
  inr("melilot-warfarin", "melilot", "minor", "theoretical", bi("Contains coumarin; no interaction has been reported in the EMA monograph.", "حاوی کومارین است؛ در مونوگراف EMA تداخلی گزارش نشده است."), ema("Melilot", "meliloti-herba")),

  // ---------------------------------------------------------------- 1405 IDL medicines (DailyMed labels verified)
  r("grapefruit-abemaciclib", "grapefruit", ["d:abemaciclib"], bi("Abemaciclib (VERZENIO)", "آبماسیکلیب (ورزنیو)"), "major", "label",
    bi("The VERZENIO label tells patients to avoid grapefruit products.", "برچسب VERZENIO به بیمار می‌گوید از فرآورده‌های گریپ‌فروت پرهیز کند."),
    bi("Do not take grapefruit or grapefruit juice with abemaciclib.", "گریپ‌فروت یا آب گریپ‌فروت همراه آبماسیکلیب مصرف نشود."), L.verzenio),
  r("grapefruit-deflazacort", "grapefruit", ["d:deflazacort"], bi("Deflazacort (EMFLAZA)", "دفلازاکورت (امفلازا)"), "major", "label",
    bi("The EMFLAZA label says not to administer the medicine with grapefruit juice.", "برچسب EMFLAZA می‌گوید دارو با آب گریپ‌فروت داده نشود."),
    bi("Do not take EMFLAZA with grapefruit juice.", "امفلازا با آب گریپ‌فروت مصرف نشود."), L.emflaza),
  r("grapefruit-finerenone", "grapefruit", ["d:finerenone"], bi("Finerenone (KERENDIA)", "فینرنون (کرندیا)"), "major", "label",
    bi("The KERENDIA label says to avoid grapefruit or grapefruit juice.", "برچسب KERENDIA می‌گوید از گریپ‌فروت یا آب گریپ‌فروت پرهیز شود."),
    bi("Avoid grapefruit with finerenone.", "گریپ‌فروت همراه فینرنون مصرف نشود."), L.kerendia),
  r("grapefruit-flibanserin", "grapefruit", ["d:flibanserin"], bi("Flibanserin (ADDYI)", "فلیبانسرین (ادی)"), "contraindicated", "label",
    bi("The ADDYI label lists grapefruit juice as a moderate CYP3A4 inhibitor; use with moderate or strong CYP3A4 inhibitors is contraindicated. Grapefruit juice 240 mL increased flibanserin AUC 1.4-fold.", "برچسب ADDYI آب گریپ‌فروت را مهارکننده متوسط CYP3A4 می‌داند؛ مصرف همراه مهارکننده‌های متوسط یا قوی CYP3A4 منع شده است. آب گریپ‌فروت 240 mL مقدار AUC فلیبانسرین را 1.4 برابر کرد."),
    bi("Do not take grapefruit juice with flibanserin.", "آب گریپ‌فروت همراه فلیبانسرین مصرف نشود."), L.addyi),
  r("potassium-finerenone", "potassium", ["d:finerenone"], bi("Finerenone (KERENDIA)", "فینرنون (کرندیا)"), "major", "label",
    bi("The KERENDIA label asks patients to consult their physician before using potassium supplements or salt substitutes containing potassium, and to monitor potassium more often with supplements that increase serum potassium.", "برچسب KERENDIA از بیمار می‌خواهد پیش از مصرف مکمل پتاسیم یا جایگزین نمک حاوی پتاسیم با پزشک مشورت کند و با مکمل‌هایی که پتاسیم سرم را بالا می‌برند پتاسیم را بیشتر پایش کند."),
    bi("Do not start a potassium supplement or potassium salt substitute without the prescriber.", "مکمل پتاسیم یا جایگزین نمک حاوی پتاسیم بدون نظر پزشک شروع نشود."), L.kerendia),
  r("sjw-flibanserin", "sjw", ["d:flibanserin"], bi("Flibanserin (ADDYI)", "فلیبانسرین (ادی)"), "major", "label",
    bi("The ADDYI label lists St. John's Wort among CYP3A4 inducers and states that CYP3A4 inducers substantially decrease flibanserin exposure.", "برچسب ADDYI علف چای را در فهرست القاکننده‌های CYP3A4 آورده و می‌گوید این القاکننده‌ها مواجهه با فلیبانسرین را به‌طور قابل‌توجه کم می‌کنند."),
    bi("Concomitant use of ADDYI with CYP3A4 inducers is not recommended.", "مصرف هم‌زمان ADDYI با القاکننده‌های CYP3A4 توصیه نمی‌شود."), L.addyi),
];

// Explicit allow-list: these rules concern gastrointestinal absorption of the
// medicine or the supplement when the medicine is taken by mouth. Do not infer
// scope from the entire drug class or suppress unrelated systemic/lab risks.
const oralQuinoloneIds = new Set<string>(oralQuinolones.map((q) => `cation-${q.id}`));
const oralOnlyIds = new Set([
  ...oralQuinoloneIds,
  "cation-levothyroxine", "mgzn-levothyroxine", "cation-tetracycline",
  "cation-bisphosphonate", "cation-dolutegravir", "cation-eltrombopag",
  "iron-levodopa", "iron-cefdinir", "magnesium-mycophenolate",
  "chromium-levothyroxine", "zinc-penicillamine", "fibre-absorption",
  "soy-levothyroxine", "ca-fe-biktarvy", "mg-biktarvy", "fatsoluble-orlistat",
  "vitc-aluminium", "greentea-uptake",
]);

export const oralRuleScope = bi(
  "This rule applies only when the medicine is taken by mouth. Confirm the route before using its instructions; do not apply them to eye drops or other non-oral forms.",
  "این قاعده فقط برای مصرف خوراکی دارو است. پیش از به‌کارگیری توصیه، راه مصرف را مشخص کنید؛ آن را به قطره چشمی یا سایر اشکال غیرخوراکی تعمیم ندهید.",
);

export const ingredientRules: IngredientRule[] = rawRules.map((rule) => attachEvidence(
  oralOnlyIds.has(rule.id)
    ? { ...rule, oralOnly: true, action: oralQuinoloneIds.has(rule.id) ? rule.action : bi(`${oralRuleScope.en} ${rule.action.en}`, `${oralRuleScope.fa} ${rule.action.fa}`) }
    : rule,
));

/** Label statements that name a CYP3A inducer class without naming St John's wort. Not active rules. */
export const pendingVerification = [
  {
    id: "sjw-cyp3a-unverified",
    drugs: ["abemaciclib", "deflazacort", "finerenone"] as const,
    ingredient: "sjw",
    note: {
      en: "Needs verification (نیازمند راستی‌آزمایی): the abemaciclib, deflazacort and finerenone labels say to avoid moderate or strong CYP3A inducers, but they do not name St John's wort. No active rule assigns St John's wort to that class for these medicines.",
      fa: "نیازمند راستی‌آزمایی: برچسب آبماسیکلیب، دفلازاکورت و فینرنون پرهیز از القاکننده‌های متوسط یا قوی CYP3A را ذکر می‌کند، اما نام علف چای را نمی‌آورد. قاعده فعالی علف چای را برای این داروها به آن کلاس نسبت نمی‌دهد.",
    },
  },
];
