import type { Bi } from "@/i18n/bi";

/*
 * Evidence layer for supplement–drug rules.
 *
 * Grade is separate from severity. It uses the best verified source attached to the rule:
 *   strong   — an official regulatory label or SmPC, an EMA HMPC monograph that states the
 *              interaction, a controlled human pharmacokinetic or clinical study, or a
 *              systematic review / meta-analysis / Cochrane review
 *   moderate — consistent human data from a smaller or uncontrolled study, or more than one
 *              well-documented case report, or an NIH ODS or NCCIH fact sheet when no
 *              controlled study is attached
 *   weak     — an isolated case report, in-vitro or animal data, or a theoretical mechanism only
 *
 * A primary source is a peer-reviewed article with a DOI checked against Crossref, an EMA
 * HMPC monograph whose interaction section was read, or a Cochrane review. If none of those
 * could be verified for the rule, primarySource is the exact phrase «نیازمند راستی‌آزمایی».
 * Memorial Sloan Kettering pages, PubMed search URLs, UpToDate, Lexicomp, Micromedex,
 * Natural Medicines and Stockley are not primary sources.
 */

export type RefKind =
  | "fda-label"
  | "smpc"
  | "ods"
  | "nccih"
  | "ema-hmpc"
  | "cochrane"
  | "article"
  | "fda"
  | "mskcc"
  | "pubmed-search"
  | "other";

export type StudyDesign =
  | "controlled-human"
  | "systematic-review"
  | "uncontrolled-human"
  | "case-report"
  | "multiple-case-reports"
  | "in-vitro"
  | "animal";

export type EvidenceGrade = "strong" | "moderate" | "weak";

export const PRIMARY_UNVERIFIED = "نیازمند راستی‌آزمایی";

export type RuleRef = {
  kind: RefKind;
  label: string;
  url: string;
  doi?: string;
  /** Label or monograph date, shown beside the citation. */
  version?: string;
  /** Short citation. Article fields match the Crossref record. */
  citation?: string;
  title?: string;
  authors?: string;
  year?: number;
  journal?: string;
  design?: StudyDesign;
  /** False when the linked document was read and does not state this interaction. */
  supportsClaim?: boolean;
};

export type EvidenceFields = {
  grade: EvidenceGrade;
  primarySource: "verified" | typeof PRIMARY_UNVERIFIED;
};

/** DailyMed SPL published dates retrieved 31 December 2026 from the DailyMed v2 SPL service. */
export const labelPublished: Record<string, string> = {
  "00179766-980b-44b0-99d3-1fee2bb27e37": "2019-11-29",
  "008de8fd-150f-4022-8ccb-c8bfa94875c7": "2026-03-26",
  "00afce9b-48c9-487a-a738-e359c005c707": "2025-09-01",
  "00b2aa98-dea2-90c3-e063-6294a90a35d6": "2026-05-04",
  "015bc056-ee86-4006-ae7c-689b95e566f4": "2026-03-20",
  "01c4facd-ed79-4078-ba33-2044de372d0f": "2026-04-28",
  "023ca87a-1b04-8c17-dc4f-e2758b0771e2": "2025-07-21",
  "035a8d4e-2063-4240-83cb-d7eebcabe301": "2024-04-10",
  "04a95db9-a124-4b97-bd71-1c37a6b3b0c8": "2026-06-30",
  "04f1d1da-ce61-45b3-acf4-903cc81d16da": "2025-12-08",
  "05ab18c1-fb01-48fa-8f05-0200bb8a5edf": "2024-12-30",
  "05acf38e-7870-4809-a045-fc38e66b1110": "2026-01-21",
  "0694b4b3-52e3-499b-85d9-a46df11aba67": "2026-12-09",
  "06fbdb63-d32f-4212-9962-f1de15597dda": "2024-02-16",
  "08ce9fdd-1e84-4043-b085-91053f975b64": "2024-01-29",
  "09231d80-6343-4a34-bd5b-100c547fd3c9": "2026-03-16",
  "095a08ac-cf0e-497e-a682-ddef38d6b29c": "2021-06-15",
  "0a6836ab-bd0e-410b-82af-07720e386532": "2026-01-01",
  "0ad21db3-2b1c-4ed9-a687-bdd6a74d0aae": "2026-08-10",
  "0addf3f5-9bd5-4ef3-8c7f-52be20c16cf9": "2026-06-08",
  "0c8c973f-13a2-4883-8316-4006398e2931": "2026-05-13",
  "0cbce382-9c88-4f58-ae0f-532a841e8f95": "2025-06-23",
  "0d230fd8-2ea7-4dd6-a506-5f7804e539fc": "2026-05-21",
  "10307e7e-9a84-4aa1-8c5c-4b209cffe4d1": "2026-02-16",
  "182ecd0f-714f-42f0-9b16-fb604cf15786": "2026-03-19",
  "189c014a-1d66-4ba9-ae47-9ed6138ca82b": "2026-09-14",
  "1b7e5c6e-e052-41b0-a4ce-05dfe62faaaf": "2025-04-18",
  "31b347d2-f156-4055-9d8f-7cf0df420296": "2026-10-15",
  "3819daf3-e935-2c53-c527-e1d57922f394": "2025-12-23",
  "40483372-448f-4284-976c-8462ef256661": "2026-11-13",
  "4be13bd5-0c39-43c3-9232-b1226ccd4dbc": "2024-07-16",
  "50a58159-9572-4445-9859-b392632597da": "2024-04-30",
  "6240792b-9224-2d10-e053-2a91aa0a2c3e": "2026-11-03",
  "63df5af3-b8ac-4e76-9830-2dbb340af922": "2026-10-02",
  "64ec430a-e930-145c-e766-13fb49b64644": "2024-07-01",
  "664cb8f0-1f65-441b-b0d9-ba3d798be309": "2026-12-21",
  "6fd3da0b-7428-ac8f-e053-2a91aa0aed9f": "2026-12-28",
  "7ea3c60a-45c7-44cc-afc2-d87fa53993c0": "2026-10-16",
  "92c91060-c06e-4a8a-b586-a3fb25c33433": "2026-11-19",
  "93ed9f70-b44f-496b-bdfc-c1bd5f1c260b": "2026-06-23",
  "a3d68763-95e0-4ad6-89c2-c4b1c0b43948": "2026-12-07",
  "be4bc0de-0fdc-4d46-8d25-be43c79e6a06": "2026-10-01",
  "ce3ef5cf-3087-4d92-9d94-9eb8287228db": "2026-12-04",
  "e5ee3807-5c9d-4b65-b188-4159a0fb1c85": "2026-06-24",
  "fc726765-5d5a-4d6e-b037-b847bda9fb7c": "2026-12-21",
};

const article = (
  doi: string,
  short: string,
  title: string,
  authors: string,
  year: number,
  journal: string,
  design: StudyDesign,
): RuleRef => ({
  kind: "article",
  label: short,
  url: `https://doi.org/${doi}`,
  doi,
  citation: `${authors}. ${title}. ${journal}. ${year}.`,
  title,
  authors,
  year,
  journal,
  design,
  supportsClaim: true,
});

const monograph = (name: string, path: string, version: string): RuleRef => ({
  kind: "ema-hmpc",
  label: `EMA HMPC — ${name}`,
  url: `https://www.ema.europa.eu${path}`,
  version,
  citation: `European Medicines Agency, HMPC monograph: ${name}. ${version}.`,
  supportsClaim: true,
});

const M = {
  ispaghula: monograph(
    "Plantago ovata, seminis tegumentum",
    "/en/documents/herbal-monograph/final-community-herbal-monograph-plantago-ovata-forssk-seminis-tegumentum_en.pdf",
    "Community herbal monograph, interaction section 4.5",
  ),
  linseed: monograph(
    "Linum usitatissimum, semen",
    "/en/documents/herbal-monograph/final-community-herbal-monograph-linum-usitatissimum-l-semen_en.pdf",
    "Community herbal monograph, interaction section 4.5",
  ),
  guarana: monograph(
    "Paullinia cupana, semen",
    "/en/documents/herbal-monograph/final-community-herbal-monograph-paullinia-cupana-kunth-ex-hbk-var-sorbilis-mart-ducke-semen-first-version_en.pdf",
    "Community herbal monograph, interaction section 4.5",
  ),
  ginkgo: monograph(
    "Ginkgo biloba, folium",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-ginkgo-biloba-l-folium_en.pdf",
    "EU herbal monograph, interaction section 4.5",
  ),
  garlic: monograph(
    "Allium sativum, bulbus",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-allium-sativum-l-bulbus_en.pdf",
    "EU herbal monograph, interaction section 4.5",
  ),
  liquorice: monograph(
    "Glycyrrhiza, radix",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-glycyrrhiza-glabra-l-glycyrrhiza-inflata-bat-glycyrrhiza-uralensis-fisch-radix-revision-1_en.pdf",
    "EU herbal monograph revision 1, interaction section 4.5",
  ),
  saw: monograph(
    "Serenoa repens, fructus",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-serenoa-repens-w-bartram-small-fructus_en.pdf",
    "EU herbal monograph, interaction section 4.5",
  ),
  senna: monograph(
    "Senna, folium",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-senna-alexandrina-mill-cassia-senna-l-cassia-angustifolia-vahl-folium-revision-1_en.pdf",
    "EU herbal monograph revision 1, interaction section 4.5",
  ),
  vitex: monograph(
    "Vitex agnus-castus, fructus",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-vitex-agnus-castus-l-fructus-revision-1_en.pdf",
    "EU herbal monograph revision 1, interaction section 4.5",
  ),
  willow: monograph(
    "Salix, cortex",
    "/en/documents/herbal-monograph/final-european-union-herbal-monograph-salix-various-species-including-s-purpurea-l-s-daphnoides-vill-s-fragilis-l-cortex_en.pdf",
    "EU herbal monograph, interaction section 4.5",
  ),
  peppermint: monograph(
    "Mentha x piperita, aetheroleum",
    "/en/documents/herbal-monograph/european-union-herbal-monograph-mentha-x-piperita-l-aetheroleum-revision-1_en.pdf",
    "EU herbal monograph revision 1, interaction section 4.5",
  ),
};

const P = {
  bictegravir: article(
    "10.1128/aac.00781-25",
    "Arora et al., Antimicrob Agents Chemother, 2026",
    "The effect of antacid and mineral supplements on bictegravir pharmacokinetics: results from a Phase 1, open-label, drug–drug interaction study",
    "Arora, Priyanka; Hindman, Jason T.; West, Steve; Ling, John; Palaparthy, Ramesh; Marathe, Dhananjay D.",
    2026,
    "Antimicrobial Agents and Chemotherapy",
    "controlled-human",
  ),
  calciumLt4: article(
    "10.1001/jama.283.21.2822",
    "Singh, JAMA, 2000",
    "Effect of Calcium Carbonate on the Absorption of Levothyroxine",
    "Singh, Nalini",
    2000,
    "JAMA",
    "uncontrolled-human",
  ),
  ironLt4: article(
    "10.7326/0003-4819-117-12-1010",
    "Campbell et al., Ann Intern Med, 1992",
    "Ferrous Sulfate Reduces Thyroxine Efficacy in Patients with Hypothyroidism",
    "Campbell, Norman R. C.; Hasinoff, Brian B.; Stalts, Helga; Rao, Babu; Wong, Norman C. W.",
    1992,
    "Annals of Internal Medicine",
    "uncontrolled-human",
  ),
  calciumForms: article(
    "10.1089/thy.2010.0296",
    "Zamfirescu & Carlson, Thyroid, 2011",
    "Absorption of Levothyroxine When Coadministered with Various Calcium Formulations",
    "Zamfirescu, Isabelle; Carlson, Harold E.",
    2011,
    "Thyroid",
    "controlled-human",
  ),
  magnesiumLt4: article(
    "10.1111/cts.70409",
    "Attinger et al., Clin Transl Sci, 2025",
    "Single Center, Open-Label, Randomized Crossover Trial on Drug-Drug Interactions of Levothyroxine/Magnesium-Citrate and Levothyroxine/Magnesium-Aspartate in Healthy Subjects—The ThyroMag Trial",
    "Attinger, Martin Christian; von Felten, Stefanie; Rodrigues, Claudia Lourenço; Krützfeldt, Jan; Risch, Lorenz; Bonzon, Jérôme",
    2025,
    "Clinical and Translational Science",
    "controlled-human",
  ),
  chromiumLt4: article(
    "10.1089/thy.2007.0060",
    "John-Kalarickal et al., Thyroid, 2007",
    "New Medications Which Decrease Levothyroxine Absorption",
    "John-Kalarickal, Jennifer; Pearlman, Gwen; Carlson, Harold E.",
    2007,
    "Thyroid",
    "controlled-human",
  ),
  ciproIronZinc: article(
    "10.1128/aac.33.11.1841",
    "Polk et al., Antimicrob Agents Chemother, 1989",
    "Effect of ferrous sulfate and multivitamins with zinc on absorption of ciprofloxacin in normal volunteers",
    "Polk, R E; Healy, D P; Sahai, J; Drwal, L; Racht, E",
    1989,
    "Antimicrobial Agents and Chemotherapy",
    "controlled-human",
  ),
  ciproAntacid: article(
    "10.1038/clpt.1989.207",
    "Nix et al., Clin Pharmacol Ther, 1989",
    "Effects of aluminum and magnesium antacids and ranitidine on the absorption of ciprofloxacin",
    "Nix, David E; Watson, William A; Lener, Michelle E; Frost, R Wayne; Krol, George; Goldstein, Harvey; Lettieri, John; Schentag, Jerome J",
    1989,
    "Clinical Pharmacology and Therapeutics",
    "controlled-human",
  ),
  ofloxAntacid: article(
    "10.1128/aac.34.12.2436",
    "Flor et al., Antimicrob Agents Chemother, 1990",
    "Effects of magnesium-aluminum hydroxide and calcium carbonate antacids on bioavailability of ofloxacin",
    "Flor, S; Guay, D R; Opsahl, J A; Tack, K; Matzke, G R",
    1990,
    "Antimicrobial Agents and Chemotherapy",
    "controlled-human",
  ),
  tetraIron: article(
    "10.1136/bmj.4.5734.532",
    "Neuvonen et al., BMJ, 1970",
    "Interference of Iron with the Absorption of Tetracylines in Man",
    "Neuvonen, P. J.; Gothoni, G.; Hackman, R.; af Bjorksten, K.",
    1970,
    "BMJ",
    "controlled-human",
  ),
  dtgMinerals: article(
    "10.1002/jcph.439",
    "Song et al., J Clin Pharmacol, 2014",
    "Pharmacokinetics of dolutegravir when administered with mineral supplements in healthy adult subjects",
    "Song, Ivy; Borland, Julie; Arya, Niki; Wynne, Brian; Piscitelli, Stephen",
    2014,
    "The Journal of Clinical Pharmacology",
    "controlled-human",
  ),
  eltrombopag: article(
    "10.1016/j.clinthera.2009.04.010",
    "Williams et al., Clin Ther, 2009",
    "Effects of food and antacids on the pharmacokinetics of eltrombopag in healthy adult subjects: Two single-dose, open-label, randomized-sequence, crossover studies",
    "Williams, Daphne D.; Peng, Bin; Bailey, Christine K.; Wire, Mary B.; Deng, Yanli; Park, Jung Wook; Collins, David A.; Kapsi, Shiva G.; Jenkins, Julian M.",
    2009,
    "Clinical Therapeutics",
    "controlled-human",
  ),
  cefdinirIron: article(
    "10.1038/clpt.1993.178",
    "Ueno et al., Clin Pharmacol Ther, 1993",
    "Impairment of cefdinir absorption by iron ion",
    "Ueno, Kazuyuki; Tanaka, Kazuhiko; Tsujimura, Keniji; Morishima, Yoshiyuki; Iwashige, Hideji; Yamazaki, Kunio; Nakata, Izumi",
    1993,
    "Clinical Pharmacology and Therapeutics",
    "controlled-human",
  ),
  mmfAntacid: article(
    "10.1046/j.1365-2125.1996.03636.x",
    "Bullingham et al., Br J Clin Pharmacol, 1996",
    "Effects of food and antacid on the pharmacokinetics of single doses of mycophenolate mofetil in rheumatoid arthritis patients",
    "BULLINGHAM, R.; SHAH, J.; GOLDBLUM, R.; SCHIFF, M.",
    1996,
    "British Journal of Clinical Pharmacology",
    "controlled-human",
  ),
  orlistatVit: article(
    "10.1592/phco.22.11.814.33627",
    "McDuffie et al., Pharmacotherapy, 2002",
    "Effects of Orlistat on Fat-Soluble Vitamins in Obese Adolescents",
    "McDuffie, Jennifer R.; Calis, Karim A.; Booth, Sarah L.; Uwaifo, Gabriel I.; Yanovski, Jack A.",
    2002,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "uncontrolled-human",
  ),
  soyCase: article(
    "10.4158/ep.7.3.193",
    "Bell & Montanya, Endocr Pract, 2001",
    "Use Of Soy Protein Supplement And Resultant Need For Increased Dose Of Levothyroxine",
    "Bell, David S.H.; Montanya, Eduard",
    2001,
    "Endocrine Practice",
    "case-report",
  ),
  melatoninFlx: article(
    "10.1097/00004714-200104000-00008",
    "Härtter et al., J Clin Psychopharmacol, 2001",
    "Differential Effects of Fluvoxamine and Other Antidepressants on the Biotransformation of Melatonin",
    "Härtter, Sebastian; Wang, Ximing; Weigmann, Harald; Friedberg, Thomas; Arand, Michael; Oesch, Franz; Hiemke, Christoph",
    2001,
    "Journal of Clinical Psychopharmacology",
    "in-vitro",
  ),
  melatoninNif: article(
    "10.1046/j.1365-2125.2000.00195.x",
    "Lusardi et al., Br J Clin Pharmacol, 2000",
    "Cardiovascular effects of melatonin in hypertensive patients well controlled by nifedipine: a 24-hour study",
    "Lusardi, Paola; Piazza, Elena; Fogari, Roberto",
    2000,
    "British Journal of Clinical Pharmacology",
    "controlled-human",
  ),
  royalJelly: article(
    "10.1592/phco.26.4.583",
    "Lee & Fermo, Pharmacotherapy, 2006",
    "Warfarin and Royal Jelly Interaction",
    "Lee, Nancy J.; Fermo, Joli D.",
    2006,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "case-report",
  ),
  beePollen: article(
    "10.2146/ajhp090489",
    "Hurren & Lewis, Am J Health Syst Pharm, 2010",
    "Probable interaction between warfarin and bee pollen",
    "Hurren, Kathryn M.; Lewis, Carrie L.",
    2010,
    "American Journal of Health-System Pharmacy",
    "case-report",
  ),
  nattokinase: article(
    "10.2169/internalmedicine.47.0620",
    "Chang et al., Intern Med, 2008",
    "Cerebellar Hemorrhage Provoked by Combined Use of Nattokinase and Aspirin in a Patient with Cerebral Microbleeds",
    "Chang, Yung-Yee; Liu, Jia-Shou; Lai, Shung-Lon; Wu, Hsiu-Shan; Lan, Min-Yu",
    2008,
    "Internal Medicine",
    "case-report",
  ),
  policosanol: article(
    "10.1006/phrs.1997.0201",
    "Arruzazabala et al., Pharmacol Res, 1997",
    "COMPARATIVE STUDY OF POLICOSANOL, ASPIRIN AND THE COMBINATION THERAPY POLICOSANOL-ASPIRIN ON PLATELET AGGREGATION IN HEALTHY VOLUNTEERS",
    "Arruzazabala, M.L.; Valdés, S.; Más, R.; Carbajal, D.; Fernández, L.",
    1997,
    "Pharmacological Research",
    "controlled-human",
  ),
  sjwReject: article(
    "10.1016/s0140-6736(99)05467-7",
    "Ruschitzka et al., Lancet, 2000",
    "Acute heart transplant rejection due to Saint John's wort",
    "Ruschitzka, Frank; Meier, Peter J; Turina, Marko; Lüscher, Thomas F; Noll, Georg",
    2000,
    "The Lancet",
    "case-report",
  ),
  sjwIndinavir: article(
    "10.1016/s0140-6736(99)05712-8",
    "Piscitelli et al., Lancet, 2000",
    "Indinavir concentrations and St John's wort",
    "Piscitelli, Stephen C; Burstein, Aaron H; Chaitt, Doreen; Alfaro, Raul M; Falloon, Judith",
    2000,
    "The Lancet",
    "controlled-human",
  ),
  sjwDigoxin: article(
    "10.1053/cp.1999.v66.a101944",
    "Johne, Clin Pharmacol Ther, 1999",
    "Pharmacokinetic interaction of digoxin with an herbal extract from St John's wort (Hypericum perforatum)",
    "JOHNE, A",
    1999,
    "Clinical Pharmacology & Therapeutics",
    "controlled-human",
  ),
  sjwCsa: article(
    "10.1016/j.clpt.2004.07.004",
    "Mai et al., Clin Pharmacol Ther, 2004",
    "Hyperforin content determines the magnitude of the St John's wort–cyclosporine drug interaction",
    "MAI, I; BAUER, S; PERLOFF, E; JOHNE, A; UEHLEKE, B; FRANK, B; BUDDE, K; ROOTS, I",
    2004,
    "Clinical Pharmacology & Therapeutics",
    "controlled-human",
  ),
  sjwVori: article(
    "10.1016/j.clpt.2005.01.024",
    "Rengelshausen et al., Clin Pharmacol Ther, 2005",
    "Opposite effects of short-term and long-term St John's wort intake on voriconazole pharmacokinetics",
    "RENGELSHAUSEN, J; BANFIELD, M; RIEDEL, K; BURHENNE, J; WEISS, J; THOMSEN, T; WALTERSACK, I; HAEFELI, W; MIKUS, G",
    2005,
    "Clinical Pharmacology & Therapeutics",
    "controlled-human",
  ),
  sjwClopi: article(
    "10.1097/fjc.0b013e3181ffe8d0",
    "Lau et al., J Cardiovasc Pharmacol, 2011",
    "The Effect of St John's Wort on the Pharmacodynamic Response of Clopidogrel in Hyporesponsive Volunteers and Patients: Increased Platelet Inhibition by Enhancement of CYP3A4 Metabolic Activity",
    "Lau, Wei C; Welch, Terrence D; Shields, Theresa; Rubenfire, Melvyn; Tantry, Udaya S; Gurbel, Paul A",
    2011,
    "Journal of Cardiovascular Pharmacology",
    "controlled-human",
  ),
  sjwSimva: article(
    "10.1067/mcp.2001.120025",
    "Sugimoto, Clin Pharmacol Ther, 2001",
    "Different effects of St John's Wort on the pharmacokinetics of simvastatin and pravastatin",
    "Sugimoto, K",
    2001,
    "Clinical Pharmacology & Therapeutics",
    "controlled-human",
  ),
  ginkgoEfv: article(
    "10.1177/1545109711435364",
    "Naccarato et al., J Int Assoc Physicians AIDS Care, 2012",
    "A Potential Drug–Herbal Interaction between Ginkgo biloba and Efavirenz",
    "Naccarato, Mark; Yoong, Deborah; Gough, Kevin",
    2012,
    "Journal of the International Association of Physicians in AIDS Care",
    "case-report",
  ),
  garlicSaquinavir: article(
    "10.1086/324351",
    "Piscitelli et al., Clin Infect Dis, 2002",
    "The Effect of Garlic Supplements on the Pharmacokinetics of Saquinavir",
    "Piscitelli, Stephen C.; Burstein, Aaron H.; Welden, Nada; Gallicano, Keith D.; Falloon, Judith",
    2002,
    "Clinical Infectious Diseases",
    "uncontrolled-human",
  ),
  ginsengStroke: article(
    "10.1089/acm.2007.0799",
    "Lee et al., J Altern Complement Med, 2008",
    "Interaction Between Warfarin and Panax ginseng in Ischemic Stroke Patients",
    "Lee, Sang-Hun; Ahn, Young-Min; Ahn, Se-Young; Doo, Ho-Kyung; Lee, Byung-Cheol",
    2008,
    "The Journal of Alternative and Complementary Medicine",
    "uncontrolled-human",
  ),
  ginsengImatinib: article(
    "10.1345/aph.1m715",
    "Bilgi et al., Ann Pharmacother, 2010",
    "Imatinib and Panax Ginseng: A Potential Interaction Resulting in Liver Toxicity",
    "Bilgi, Naveen; Bell, Kim; Ananthakrishnan, Ashwin N; Atallah, Ehab",
    2010,
    "Annals of Pharmacotherapy",
    "case-report",
  ),
  eleutheroAssay: article(
    "10.1002/jcla.20252",
    "Dasgupta et al., J Clin Lab Anal, 2008",
    "Effect of Asian ginseng, Siberian ginseng, and Indian ayurvedic medicine Ashwagandha on serum digoxin measurement by digoxin III, a new digoxin immunoassay",
    "Dasgupta, Amitava; Tso, Gertie; Wells, Alice",
    2008,
    "Journal of Clinical Laboratory Analysis",
    "in-vitro",
  ),
  greenTeaWarfarin: article(
    "10.1345/aph.18238",
    "Taylor & Wilt, Ann Pharmacother, 1999",
    "Probable Antagonism of Warfarin by Green Tea",
    "Taylor, James R; Wilt, Vickie M",
    1999,
    "Annals of Pharmacotherapy",
    "case-report",
  ),
  milkThistle: article(
    "10.1111/jcpt.13064",
    "Lash & Ward, J Clin Pharm Ther, 2019",
    "CYP2C9-mediated warfarin and milk thistle interaction",
    "Lash, David Benjamin; Ward, Shereen",
    2019,
    "Journal of Clinical Pharmacy and Therapeutics",
    "case-report",
  ),
  glucosamine: article(
    "10.1592/phco.28.4.540",
    "Knudsen & Sokol, Pharmacotherapy, 2008",
    "Potential Glucosamine-Warfarin Interaction Resulting in Increased International Normalized Ratio: Case Report and Review of the Literature and MedWatch Database",
    "Knudsen, James F.; Sokol, Gerald H.",
    2008,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "case-report",
  ),
  cranberryTac: article(
    "10.7759/cureus.610",
    "Dave & Samuel, Cureus, 2016",
    "Suspected Interaction of Cranberry Juice Extracts and Tacrolimus Serum Levels: A Case Report",
    "Dave, Atman A; Samuel, Jones",
    2016,
    "Cureus",
    "case-report",
  ),
  dongQuai: article(
    "10.1592/phco.19.10.870.31558",
    "Page & Lawrence, Pharmacotherapy, 1999",
    "Potentiation of Warfarin by Dong Quai",
    "Page, Robert Lee; Lawrence, Julie D.",
    1999,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "case-report",
  ),
  redCloverMtx: article(
    "10.1177/1754045313502473",
    "Orr & Parker, Menopause Int, 2013",
    "Red clover causing symptoms suggestive of methotrexate toxicity in a patient on high-dose methotrexate",
    "Orr, Ancel; Parker, Rachel",
    2013,
    "Menopause International",
    "case-report",
  ),
  yohimbine: article(
    "10.1097/00005344-199307000-00004",
    "Grossman et al., J Cardiovasc Pharmacol, 1993",
    "Oral Yohimbine Increases Blood Pressure and Sympathetic Nervous Outflow in Hypertensive Patients",
    "Grossman, Ehud; Rosenthal, Talma; Peleg, Edna; Holmes, Courtney; Goldstein, David S.",
    1993,
    "Journal of Cardiovascular Pharmacology",
    "uncontrolled-human",
  ),
  bitterOrange: article(
    "10.1345/aph.1g488",
    "Bui et al., Ann Pharmacother, 2006",
    "Blood Pressure and Heart Rate Effects Following a Single Dose of Bitter Orange",
    "Bui, Linda T; Nguyen, DiemThuy T; Ambrose, Peter J",
    2006,
    "Annals of Pharmacotherapy",
    "controlled-human",
  ),
  rhodiolaCyp: article(
    "10.1007/s00228-015-1988-7",
    "Thu et al., Eur J Clin Pharmacol, 2015",
    "Effect of commercial Rhodiola rosea on CYP enzyme activity in humans",
    "Thu, Ole Kristian; Spigset, Olav; Nilsen, Odd Georg; Hellum, Bent",
    2015,
    "European Journal of Clinical Pharmacology",
    "controlled-human",
  ),
  rhodiolaRabbit: article(
    "10.1159/000345929",
    "Spanakis et al., Pharmacology, 2013",
    "Pharmacokinetic Interaction between Losartan and Rhodiola rosea in Rabbits",
    "Spanakis, M.; Vizirianakis, I.S.; Batzias, G.; Niopas, I.",
    2013,
    "Pharmacology",
    "animal",
  ),
  nigella: article(
    "10.2174/187231210790980435",
    "Al-Jenoobi et al., Drug Metab Lett, 2010",
    "Effect of Black Seed on Dextromethorphan O- and N-Demethylation in Human Liver Microsomes and Healthy Human Subjects",
    "Al-Jenoobi, F.; Al-Thukair, A.; Abbas, F.; Ansari, M.; Alkharfy, K.; Al-Mohizea, A.; Al-Suwayeh, S.; Jamil, S.",
    2010,
    "Drug Metabolism Letters",
    "uncontrolled-human",
  ),
  andrographis: article(
    "10.1016/j.cbi.2010.01.017",
    "Chien et al., Chem Biol Interact, 2010",
    "Herb–drug interaction of Andrographis paniculata extract and andrographolide on the pharmacokinetics of theophylline in rats",
    "Chien, Chao-Feng; Wu, Yu-Tse; Lee, Wen-Chuan; Lin, Lie-Chwen; Tsai, Tung-Hu",
    2010,
    "Chemico-Biological Interactions",
    "animal",
  ),
  nettle: article(
    "10.1016/j.phymed.2018.04.037",
    "Vajic et al., Phytomedicine, 2018",
    "Urtica dioica L. leaf extract modulates blood pressure and oxidative stress in spontaneously hypertensive rats",
    "Vajic, Una-Jovana; Grujic-Milanovic, Jelica; Miloradovic, Zoran; Jovovic, Djurdjica; Ivanov, Milan; Karanovic, Danijela; Savikin, Katarina; Bugarski, Branko; Mihailovic-Stanojevic, Nevena",
    2018,
    "Phytomedicine",
    "animal",
  ),
  grapeSeed: article(
    "10.1177/1076029613481103",
    "Jin et al., Clin Appl Thromb Hemost, 2013",
    "Grape Seed Extracts Inhibit Platelet Aggregation by Inhibiting Protein Tyrosine Phosphatase",
    "Jin, Joseph Wuxun; Inoue, Osamu; Suzuki-Inoue, Katsue; Nishikawa, Go; Kawakami, Yoshinori; Hisamoto, Masashi; Okuda, Tohru; Ozaki, Yukio",
    2013,
    "Clinical and Applied Thrombosis/Hemostasis",
    "in-vitro",
  ),
  boswellia: article(
    "10.1016/j.jep.2011.07.004",
    "Kokkiripati et al., J Ethnopharmacol, 2011",
    "Gum resin of Boswellia serrata inhibited human monocytic (THP-1) cell activation and platelet aggregation",
    "Kokkiripati, Praveen K.; Bhakshu, Lepakshi Md.; Marri, Swathi; Padmasree, K.; Row, Anupama T.; Raghavendra, Agepati S.; Tetali, Sarada D.",
    2011,
    "Journal of Ethnopharmacology",
    "in-vitro",
  ),
  bromelain: article(
    "10.1080/09537100500197489",
    "Gläser & Hilberg, Platelets, 2006",
    "The influence of bromelain on platelet count and platelet activity in vitro",
    "Gläser, Doreen; Hilberg, Thomas",
    2006,
    "Platelets",
    "in-vitro",
  ),
  goji1: article(
    "10.1002/j.1875-9114.2012.01018.x",
    "Rivera et al., Pharmacotherapy, 2012",
    "Probable Interaction Between Lycium barbarum (Goji) and Warfarin",
    "Rivera, Claudio A.; Ferro, Carol L.; Bursua, Adam J.; Gerber, Ben S.",
    2012,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "case-report",
  ),
  goji2: article(
    "10.1016/j.fct.2008.01.008",
    "Leung et al., Food Chem Toxicol, 2008",
    "Warfarin overdose due to the possible effects of Lycium barbarum L.",
    "Leung, H.; Hung, A.; Hui, A.C.F.; Chan, T.Y.K.",
    2008,
    "Food and Chemical Toxicology",
    "case-report",
  ),
  goji3: article(
    "10.1345/aph.1z442",
    "Lam et al., Ann Pharmacother, 2001",
    "Possible Interaction between Warfarin and Lycium Barbarum L.",
    "Lam, Annie Y; Elmer, Gary W; Mohutsky, Michael A",
    2001,
    "Annals of Pharmacotherapy",
    "case-report",
  ),
  pomegranate1: article(
    "10.1136/emj.2007.055855",
    "Jarvis et al., Emerg Med J, 2009",
    "Possible interaction between pomegranate juice and warfarin",
    "Jarvis, S; Li, C; Bogle, R G",
    2009,
    "Emergency Medicine Journal",
    "case-report",
  ),
  pomegranate2: article(
    "10.1592/phco.29.8.1002",
    "Komperda, Pharmacotherapy, 2009",
    "Potential Interaction Between Pomegranate Juice and Warfarin",
    "Komperda, Kathy E.",
    2009,
    "Pharmacotherapy: The Journal of Human Pharmacology and Drug Therapy",
    "case-report",
  ),
  harmala: article(
    "10.1016/j.fct.2009.12.019",
    "Herraiz et al., Food Chem Toxicol, 2010",
    "β-Carboline alkaloids in Peganum harmala and inhibition of human monoamine oxidase (MAO)",
    "Herraiz, T.; González, D.; Ancín-Azpilicueta, C.; Arán, V.J.; Guillén, H.",
    2010,
    "Food and Chemical Toxicology",
    "in-vitro",
  ),
  chamomile: article(
    "10.1503/cmaj.051191",
    "Segal, CMAJ, 2006",
    "Warfarin interaction with Matricaria chamomilla",
    "Segal, R.",
    2006,
    "Canadian Medical Association Journal",
    "case-report",
  ),
  piperine: article(
    "10.1055/s-0042-118173",
    "Bedada et al., Drug Res, 2016",
    "Effect of Piperine on the Metabolism and Pharmacokinetics of Carbamazepine in Healthy Volunteers",
    "Bedada, S.; Appani, R.; Boga, P.",
    2016,
    "Drug Research",
    "controlled-human",
  ),
  nadolol: article(
    "10.1111/bcp.14315",
    "Misaka et al., Br J Clin Pharmacol, 2020",
    "Effects of single green tea ingestion on pharmacokinetics of nadolol in healthy volunteers",
    "Misaka, Shingen; Abe, Osamu; Ono, Tomoyuki; Ono, Yuko; Ogata, Hiroshi; Miura, Itaru; Shikama, Yayoi; Fromm, Martin F.; Yabe, Hirooki; Shimomura, Kenju",
    2020,
    "British Journal of Clinical Pharmacology",
    "controlled-human",
  ),
  rosuvastatin: article(
    "10.3389/fnut.2022.850318",
    "Zeng et al., Front Nutr, 2022",
    "Effect of Green Tea Extract and Soy Isoflavones on the Pharmacokinetics of Rosuvastatin in Healthy Volunteers",
    "Zeng, Weiwei; Hu, Miao; Lee, Hon Kit; Wat, Elaine; Lau, Clara Bik San; Ho, Chung Shun; Wong, Chun Kwok; Tomlinson, Brian",
    2022,
    "Frontiers in Nutrition",
    "controlled-human",
  ),
  feverfew: article(
    "10.14740/jmc3601",
    "Alenzi et al., J Med Cases, 2021",
    "Alteration of Coagulation Test Results and Vaginal Bleeding Associated With the Use of Feverfew (Tanacetum parthenium)",
    "Alenzi, Khalidah A.; Alharbi, Fasil H.; Tawhari, Fasil M.; Fradees, Ghada S.",
    2021,
    "Journal of Medical Cases",
    "case-report",
  ),
};

/** Primary sources whose abstract or monograph text was checked against the rule claim. */
export const primaryByRule: Record<string, RuleRef[]> = {
  "ca-fe-biktarvy": [P.bictegravir],
  "mg-biktarvy": [P.bictegravir],
  "cation-levothyroxine": [P.calciumLt4, P.ironLt4, P.calciumForms],
  "mgzn-levothyroxine": [P.magnesiumLt4],
  "cation-ciprofloxacin": [P.ciproIronZinc, P.ciproAntacid],
  "cation-tetracycline": [P.tetraIron],
  "cation-dolutegravir": [P.dtgMinerals],
  "cation-eltrombopag": [P.eltrombopag],
  "iron-cefdinir": [P.cefdinirIron],
  "magnesium-mycophenolate": [P.mmfAntacid],
  "chromium-levothyroxine": [P.chromiumLt4],
  "fatsoluble-orlistat": [P.orlistatVit],
  "melatonin-fluvoxamine": [P.melatoninFlx],
  "melatonin-nifedipine": [P.melatoninNif],
  "royaljelly-warfarin": [P.royalJelly],
  "beepollen-warfarin": [P.beePollen],
  "nattokinase-bleeding": [P.nattokinase],
  "policosanol-bleeding": [P.policosanol],
  "fibre-absorption": [M.ispaghula, M.linseed],
  "psyllium-glucose": [M.ispaghula],
  "caffeine-stimulant": [M.guarana],
  "sjw-major": [P.sjwReject, P.sjwIndinavir, P.sjwDigoxin, P.sjwCsa],
  "sjw-voriconazole": [P.sjwVori],
  "sjw-clopidogrel": [P.sjwClopi],
  "sjw-3a4": [P.sjwSimva],
  "ginkgo-bleeding": [M.ginkgo],
  "ginkgo-efavirenz": [M.ginkgo, P.ginkgoEfv],
  "ginkgo-nifedipine": [M.ginkgo],
  "garlic-bleeding": [M.garlic],
  "garlic-hiv": [M.garlic, P.garlicSaquinavir],
  "ginseng-imatinib": [P.ginsengImatinib],
  "eleuthero-digoxin": [P.eleutheroAssay],
  "licorice-potassium": [M.liquorice],
  "licorice-bp": [M.liquorice],
  "greentea-uptake": [P.nadolol, P.rosuvastatin],
  "greentea-warfarin": [P.greenTeaWarfarin],
  "milkthistle-warfarin": [P.milkThistle],
  "glucosamine-warfarin": [P.glucosamine],
  "sawpalmetto-bleeding": [M.saw],
  "cranberry-tacrolimus": [P.cranberryTac],
  "piperine-levels": [P.piperine],
  "nigella-cyp": [P.nigella],
  "laxative-potassium": [M.senna],
  "vitex-dopamine": [M.vitex],
  "dongquai-warfarin": [P.dongQuai],
  "redclover-methotrexate": [P.redCloverMtx],
  "soy-levothyroxine": [P.soyCase],
  "yohimbe-bp": [P.yohimbine],
  "rhodiola-losartan": [P.rhodiolaCyp, P.rhodiolaRabbit],
  "rhodiola-other": [P.rhodiolaCyp],
  "feverfew-bleeding": [P.feverfew],
  "nettle-bp": [P.nettle],
  "grapeseed-bleeding": [P.grapeSeed],
  "boswellia-bleeding": [P.boswellia],
  "bromelain-bleeding": [P.bromelain],
  "goji-warfarin": [P.goji1, P.goji2, P.goji3],
  "pomegranate-warfarin": [P.pomegranate1, P.pomegranate2],
  "harmala-sero": [P.harmala],
  "willow-bleeding": [M.willow],
  "chamomile-warfarin": [P.chamomile],
  "peppermint-acid": [M.peppermint],
};

/** Sources that were read and do not support the rule as written. Not attached as supporting citations. */
export const contradictedRules: { id: string; note: Bi }[] = [
  {
    id: "fibre-absorption",
    note: {
      en: "Chiu and Sherman, Thyroid, 1998 (DOI 10.1089/thy.1998.8.667) reported that psyllium was unlikely to cause detectable levothyroxine malabsorption. The EMA ispaghula monograph still advises medical supervision with thyroid hormones. The rule was not changed.",
      fa: "Chiu و Sherman در Thyroid سال 1998 (DOI 10.1089/thy.1998.8.667) گزارش کردند که بعید است پسیلیوم سوءجذب قابل‌تشخیص لووتیروکسین ایجاد کند. مونوگراف EMA اسفرزه همچنان نظارت پزشکی همراه هورمون تیروئید را توصیه می‌کند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "soy-levothyroxine",
    note: {
      en: "Persiani et al., Drug Research, 2015 (DOI 10.1055/s-0035-1555784) found that a soy-isoflavone combination did not change levothyroxine absorption. A 2001 case report of soy protein remains attached. The rule was not changed.",
      fa: "Persiani و همکاران در Drug Research سال 2015 (DOI 10.1055/s-0035-1555784) دیدند ترکیب ایزوفلاون سویا جذب لووتیروکسین را تغییر نداد. گزارش موردی 2001 درباره پروتئین سویا پیوست ماند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "ginkgo-bleeding",
    note: {
      en: "Kloft and Hoerr, Healthcare, 2021 (DOI 10.3390/healthcare9121678) found that EGb 761 did not change coagulation tests or bleeding time. The EMA monograph still warns about anticoagulants and also states that warfarin studies do not show an interaction. The rule was not changed.",
      fa: "Kloft و Hoerr در Healthcare سال 2021 (DOI 10.3390/healthcare9121678) دیدند EGb 761 آزمون‌های انعقادی و زمان خونریزی را تغییر نداد. مونوگراف EMA همچنان درباره ضدانعقادها هشدار می‌دهد و می‌گوید مطالعات وارفارین تداخل نشان نمی‌دهند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "ginkgo-nifedipine",
    note: {
      en: "Yoshioka et al., Biol Pharm Bull, 2004 (DOI 10.1248/bpb.27.2006) found no significant change in mean nifedipine pharmacokinetics, although Cmax about doubled in 2 of 8 volunteers. The EMA monograph reports Cmax increases of up to 100%. The rule was not changed.",
      fa: "Yoshioka و همکاران در Biol Pharm Bull سال 2004 (DOI 10.1248/bpb.27.2006) تغییر معنی‌داری در میانگین فارماکوکینتیک نیفدیپین ندیدند، هرچند Cmax در 2 نفر از 8 داوطلب تقریباً دو برابر شد. مونوگراف EMA افزایش Cmax تا 100% را گزارش می‌کند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "reishi-bleeding",
    note: {
      en: "Kwok et al., Anesth Analg, 2005 (DOI 10.1213/01.ANE.0000155286.20467.28) found no impairment of hemostasis after 4 weeks of Ganoderma lucidum in healthy volunteers. The rule was not changed.",
      fa: "Kwok و همکاران در Anesth Analg سال 2005 (DOI 10.1213/01.ANE.0000155286.20467.28) پس از 4 هفته مصرف Ganoderma lucidum در داوطلبان سالم اختلال هموستاز ندیدند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "ginseng-warfarin",
    note: {
      en: "Lee et al., J Altern Complement Med, 2008 (DOI 10.1089/acm.2007.0799) found that Panax ginseng did not change INR or prothrombin time in ischemic stroke patients starting warfarin. Lee et al., Int J Cardiol, 2010 (DOI 10.1016/j.ijcard.2009.09.553) found no significant mean INR difference with Korean red ginseng. The warfarin label still lists ginseng among botanicals that may decrease the warfarin effect. The 2008 paper was not attached as a supporting source. The rule already states that studies disagree and was not changed.",
      fa: "Lee و همکاران در J Altern Complement Med سال 2008 (DOI 10.1089/acm.2007.0799) دیدند Panax ginseng مقدار INR و زمان پروترومبین را در بیماران سکته ایسکمیک که وارفارین را شروع کرده بودند تغییر نداد. Lee و همکاران در Int J Cardiol سال 2010 (DOI 10.1016/j.ijcard.2009.09.553) با جینسینگ قرمز کره‌ای تفاوت معنی‌دار در میانگین INR ندیدند. برچسب وارفارین همچنان جینسینگ را میان گیاهانی می‌آورد که ممکن است اثر وارفارین را کم کنند. مقاله 2008 به‌عنوان منبع پشتیبان پیوست نشد. قاعده از پیش می‌گوید نتایج مطالعات یکسان نیست و تغییر نکرد.",
    },
  },
  {
    id: "caffeine-1a2",
    note: {
      en: "The theophylline label checked on DailyMed lists dietary caffeine among drugs documented not to interact with theophylline or to produce no clinically significant interaction. The clozapine label does list caffeine as a CYP1A2 inhibitor. The rule was not changed.",
      fa: "برچسب تئوفیلین بررسی‌شده در DailyMed کافئین غذایی را میان داروهایی می‌آورد که با تئوفیلین تداخل ندارند یا تداخل بالینی معنی‌دار ایجاد نمی‌کنند. برچسب کلوزاپین کافئین را مهارکننده CYP1A2 می‌داند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "andrographis-theophylline",
    note: {
      en: "Chien et al., Chem Biol Interact, 2010 (DOI 10.1016/j.cbi.2010.01.017) found that Andrographis pretreatment increased theophylline clearance and reduced AUC in rats at a low theophylline dose, which does not support the rule statement that the level may rise. The paper was not attached. The rule was not changed.",
      fa: "Chien و همکاران در Chem Biol Interact سال 2010 (DOI 10.1016/j.cbi.2010.01.017) دیدند پیش‌درمان با Andrographis در موش صحرایی، با دوز کم تئوفیلین، کلیرانس را زیاد و AUC را کم کرد؛ این یافته جمله قاعده را که سطح ممکن است بالا برود پشتیبانی نمی‌کند. مقاله پیوست نشد. قاعده تغییر نکرد.",
    },
  },
  {
    id: "garlic-hiv",
    note: {
      en: "Cloarec et al., Eur J Clin Pharmacol, 2017 (DOI 10.1007/s00228-017-2300-9) has no abstract in PubMed or Europe PMC, and the full text could not be read, so it was not cited. Piscitelli et al., 2002 (DOI 10.1086/324351) supports the saquinavir interaction. The darunavir part of the rule remains without a readable primary source. The rule was not changed.",
      fa: "Cloarec و همکاران در Eur J Clin Pharmacol سال 2017 (DOI 10.1007/s00228-017-2300-9) در PubMed یا Europe PMC چکیده ندارد و متن کامل خوانده نشد، بنابراین استناد نشد. Piscitelli و همکاران در 2002 (DOI 10.1086/324351) تداخل با ساکویناویر را پشتیبانی می‌کند. بخش داروناویر قاعده همچنان منبع اولیه خواندنی ندارد. قاعده تغییر نکرد.",
    },
  },
  {
    id: "cation-ofloxacin",
    note: {
      en: "Flor et al., 1990 (DOI 10.1128/aac.34.12.2436) found no significant effect of a calcium carbonate antacid on ofloxacin. Akerele and Okhamafe, 1991 (DOI 10.1093/jac/28.1.87) found in-vivo ofloxacin exposure unchanged by ferrous sulfate, magnesium trisilicate and calcium carbonate, while aluminium hydroxide lowered it. The rule was not changed.",
      fa: "Flor و همکاران در 1990 (DOI 10.1128/aac.34.12.2436) اثر معنی‌دار آنتی‌اسید کربنات کلسیم بر افلوکساسین ندیدند. Akerele و Okhamafe در 1991 (DOI 10.1093/jac/28.1.87) مواجهه in vivo افلوکساسین را با فروس سولفات، تری‌سیلیکات منیزیم و کربنات کلسیم بدون تغییر و با هیدروکسید آلومینیوم کمتر یافتند. قاعده تغییر نکرد.",
    },
  },
  {
    id: "fatsoluble-orlistat",
    note: {
      en: "McDuffie et al., 2002 (DOI 10.1592/phco.22.11.814.33627) found that orlistat reduced vitamin E absorption and vitamin D levels, while acute vitamin A absorption was not significantly altered. The rule was not changed.",
      fa: "McDuffie و همکاران در 2002 (DOI 10.1592/phco.22.11.814.33627) دیدند اورلیستات جذب ویتامین E و سطح ویتامین D را کم کرد، اما جذب حاد ویتامین A تغییر معنی‌دار نداشت. قاعده تغییر نکرد.",
    },
  },
  {
    id: "melilot-warfarin",
    note: {
      en: "The EMA HMPC monograph on Melilotus officinalis, herba, section 4.5, states that interactions are none reported. The rule already says this and was not changed.",
      fa: "مونوگراف EMA HMPC برای Melilotus officinalis، herba، در بخش 4.5 می‌گوید تداخلی گزارش نشده است. قاعده از پیش همین را می‌گوید و تغییر نکرد.",
    },
  },
  {
    id: "horsechestnut-bleeding",
    note: {
      en: "The EMA HMPC monograph on Aesculus hippocastanum, semen, section 4.5, states that interactions are none reported. The rule already says this and was not changed.",
      fa: "مونوگراف EMA HMPC برای Aesculus hippocastanum، semen، در بخش 4.5 می‌گوید تداخلی گزارش نشده است. قاعده از پیش همین را می‌گوید و تغییر نکرد.",
    },
  },
  {
    id: "sjw-major",
    note: {
      en: "Will-Shahab et al., Eur J Clin Pharmacol, 2008 (DOI 10.1007/s00228-008-0587-2) found that a low-hyperforin St John's wort extract did not alter the pharmacokinetics of a low-dose oral contraceptive. Other St John's wort studies attached to this rule did show reduced exposure of indinavir, digoxin and ciclosporin. The rule was not changed.",
      fa: "Will-Shahab و همکاران در Eur J Clin Pharmacol سال 2008 (DOI 10.1007/s00228-008-0587-2) دیدند عصاره علف چای با هیپرفورین کم، فارماکوکینتیک یک ضدبارداری خوراکی با دوز کم را تغییر نداد. مطالعات دیگر پیوست این قاعده کاهش مواجهه با ایندیناویر، دیگوکسین و سیکلوسپورین را نشان دادند. قاعده تغییر نکرد.",
    },
  },
];

export function classifyRef(ref: { label: string; url: string }): RefKind {
  const url = ref.url;
  if (url.includes("dailymed.nlm.nih.gov")) return "fda-label";
  if (url.includes("medicines.org.uk/emc")) return "smpc";
  if (url.includes("ods.od.nih.gov")) return "ods";
  if (url.includes("nccih.nih.gov")) return "nccih";
  if (url.includes("ema.europa.eu")) return "ema-hmpc";
  if (url.includes("cochranelibrary.com") || url.includes("doi.org/10.1002/14651858")) return "cochrane";
  if (url.includes("doi.org/")) return "article";
  if (url.includes("fda.gov")) return "fda";
  if (url.includes("mskcc.org")) return "mskcc";
  if (url.includes("pubmed.ncbi.nlm.nih.gov/?term=")) return "pubmed-search";
  return "other";
}

export function enrichRef(ref: RuleRef | { label: string; url: string; kind?: RefKind }): RuleRef {
  const kind = ref.kind ?? classifyRef(ref);
  const setid = ref.url.match(/setid=([0-9a-f-]{36})/i)?.[1];
  const version = "version" in ref && ref.version ? ref.version : setid && labelPublished[setid] ? `DailyMed published ${labelPublished[setid]}` : undefined;
  return { ...ref, kind, url: ref.url, label: ref.label, version };
}

const strongDesign = new Set<StudyDesign>(["controlled-human", "systematic-review"]);

export function gradeFromRefs(refs: RuleRef[]): EvidenceGrade {
  const usable = refs.filter((ref) => ref.supportsClaim !== false);
  if (usable.some((ref) => ref.kind === "fda-label" || ref.kind === "smpc" || ref.kind === "ema-hmpc" || ref.kind === "cochrane")) return "strong";
  if (usable.some((ref) => ref.kind === "article" && ref.design && strongDesign.has(ref.design))) return "strong";
  const caseReports = usable.filter((ref) => ref.kind === "article" && ref.design === "case-report").length;
  if (caseReports >= 2) return "moderate";
  if (usable.some((ref) => ref.kind === "ods" || ref.kind === "nccih")) return "moderate";
  if (usable.some((ref) => ref.kind === "article" && (ref.design === "uncontrolled-human" || ref.design === "multiple-case-reports"))) return "moderate";
  return "weak";
}

export function hasPrimarySource(refs: RuleRef[]): boolean {
  return refs.some((ref) => ref.supportsClaim !== false && (ref.kind === "ema-hmpc" || ref.kind === "cochrane" || (ref.kind === "article" && !!ref.doi)));
}

/**
 * Official labels or SmPCs that were read and state this rule's interaction.
 * A DailyMed or SmPC link that does not name the interaction does not raise the grade.
 */
const labelStatesClaim = new Set([
  "sjw-biktarvy",
  "ca-fe-biktarvy",
  "mg-biktarvy",
  "cation-levothyroxine",
  "cation-ciprofloxacin",
  "cation-levofloxacin",
  "cation-moxifloxacin",
  "cation-ofloxacin",
  "cation-tetracycline",
  "cation-bisphosphonate",
  "cation-dolutegravir",
  "cation-eltrombopag",
  "iron-levodopa",
  "iron-cefdinir",
  "magnesium-mycophenolate",
  "calcium-thiazide",
  "potassium-raas",
  "iodine-lithium",
  "vita-retinoid",
  "fatsoluble-orlistat",
  "vitk-warfarin",
  "niacin-statin",
  "niacin-glucose",
  "b6-levodopa",
  "folate-anticonvulsant",
  "folate-methotrexate",
  "biotin-tests",
  "carnitine-warfarin",
  "coq10-warfarin",
  "melatonin-fluvoxamine",
  "melatonin-warfarin",
  "melatonin-sedation",
  "tyrosine-maoi",
  "tryptophan-maoi",
  "tryptophan-sero",
  "protein-levodopa",
  "caffeine-1a2",
  "caffeine-cipro",
  "caffeine-stimulant",
  "sjw-major",
  "sjw-sero",
  "sjw-voriconazole",
  "sjw-3a4",
  "fibre-absorption",
  "ginseng-warfarin",
  "soy-levothyroxine",
  "schisandra-tacrolimus",
  "mucuna-maoi",
  "grapefruit-abemaciclib",
  "grapefruit-deflazacort",
  "grapefruit-finerenone",
  "grapefruit-flibanserin",
  "potassium-finerenone",
  "sjw-flibanserin",
]);

/** ODS or NCCIH pages that were read and state this rule's interaction or the effect behind it. */
const sheetStatesClaim = new Set([
  "iron-ppi",
  "iodine-antithyroid",
  "chromium-glucose",
  "chromium-levothyroxine",
  "zinc-penicillamine",
  "cation-tetracycline",
  "vite-bleeding",
  "b6-anticonvulsant",
  "coq10-warfarin",
  "coq10-insulin",
  "redyeast-statin",
  "redyeast-3a4",
  "echinacea-immuno",
  "fenugreek-glucose",
  "blackcohosh-liver",
  "yohimbe-antidepressant",
  "yohimbe-bp",
  "ashwagandha-thyroid",
  "ashwagandha-sedation",
  "ashwagandha-glucose",
  "ashwagandha-bp",
  "ashwagandha-immuno",
  "dandelion-diuretic",
  "dandelion-glucose",
  "berberine-ciclosporin",
  "catsclaw-bleeding",
  "catsclaw-bp",
  "astragalus-immuno",
  "garcinia-sero",
  "garcinia-liver",
  "valerian-sedation",
  "calming-herbs-sedation",
]);

/** Rules whose EMA landing page was checked against the HMPC interaction section. */
const emaSupports = new Set([
  "fibre-absorption",
  "psyllium-glucose",
  "caffeine-stimulant",
  "ginkgo-bleeding",
  "ginkgo-efavirenz",
  "ginkgo-nifedipine",
  "garlic-bleeding",
  "garlic-hiv",
  "licorice-potassium",
  "licorice-bp",
  "sawpalmetto-bleeding",
  "laxative-potassium",
  "vitex-dopamine",
  "willow-bleeding",
  "peppermint-acid",
]);

export function attachEvidence<T extends { id: string; refs: Array<RuleRef | { label: string; url: string }> }>(rule: T): T & EvidenceFields {
  const refs = rule.refs.map((ref) => {
    const enriched = enrichRef(ref);
    if (enriched.kind === "ema-hmpc" && !emaSupports.has(rule.id)) return { ...enriched, supportsClaim: false };
    if ((enriched.kind === "fda-label" || enriched.kind === "smpc") && !labelStatesClaim.has(rule.id)) {
      return { ...enriched, supportsClaim: false };
    }
    if (rule.id === "caffeine-1a2" && enriched.url.includes("04f1d1da-ce61-45b3-acf4-903cc81d16da")) {
      return { ...enriched, supportsClaim: false };
    }
    if ((enriched.kind === "ods" || enriched.kind === "nccih") && !sheetStatesClaim.has(rule.id)) {
      return { ...enriched, supportsClaim: false };
    }
    return enriched;
  });
  for (const extra of primaryByRule[rule.id] ?? []) {
    if (!refs.some((ref) => ref.url === extra.url || (extra.doi && ref.doi === extra.doi))) refs.push(extra);
  }
  return {
    ...rule,
    refs,
    grade: gradeFromRefs(refs),
    primarySource: hasPrimarySource(refs) ? "verified" : PRIMARY_UNVERIFIED,
  };
}

export const gradeCopy: Record<EvidenceGrade, Bi> = {
  strong: { en: "Strong", fa: "قوی" },
  moderate: { en: "Moderate", fa: "متوسط" },
  weak: { en: "Weak", fa: "ضعیف" },
};

export const gradeCriteria: Record<EvidenceGrade, Bi> = {
  strong: {
    en: "Strong: stated in an official regulatory label or SmPC, or in an EMA HMPC monograph, or supported by a controlled human pharmacokinetic or clinical study, or by a systematic review, meta-analysis or Cochrane review.",
    fa: "قوی: در برچسب رسمی یا SmPC، یا در مونوگراف EMA HMPC آمده باشد، یا با مطالعه فارماکوکینتیک یا بالینی کنترل‌شده انسانی، یا با مرور نظام‌مند، متاآنالیز یا مرور Cochrane پشتیبانی شود.",
  },
  moderate: {
    en: "Moderate: consistent human data from a smaller or uncontrolled study, or more than one well-documented case report, or an NIH ODS or NCCIH fact sheet when no controlled study is attached.",
    fa: "متوسط: داده انسانی هم‌خوان از مطالعه کوچک‌تر یا کنترل‌نشده، یا بیش از یک گزارش موردی مستند، یا برگه NIH ODS یا NCCIH وقتی مطالعه کنترل‌شده پیوست نشده باشد.",
  },
  weak: {
    en: "Weak: an isolated case report, in-vitro or animal data, or a theoretical mechanism only.",
    fa: "ضعیف: فقط یک گزارش موردی، داده آزمایشگاهی یا حیوانی، یا سازوکار نظری.",
  },
};

export const categoryLabels: Record<RefKind, Bi> = {
  "fda-label": { en: "FDA / DailyMed labels", fa: "برچسب‌های FDA / DailyMed" },
  smpc: { en: "EMA / national SmPC", fa: "SmPC در EMA یا مرجع ملی" },
  ods: { en: "NIH ODS fact sheets", fa: "برگه‌های NIH ODS" },
  nccih: { en: "NCCIH", fa: "NCCIH" },
  "ema-hmpc": { en: "EMA HMPC monographs", fa: "مونوگراف‌های EMA HMPC" },
  cochrane: { en: "Cochrane reviews", fa: "مرورهای Cochrane" },
  article: { en: "Peer-reviewed articles with DOI", fa: "مقاله‌های داوری‌شده دارای DOI" },
  fda: { en: "FDA safety communications", fa: "اطلاعیه‌های ایمنی FDA" },
  mskcc: { en: "Memorial Sloan Kettering monographs", fa: "مونوگراف‌های Memorial Sloan Kettering" },
  "pubmed-search": { en: "PubMed search links", fa: "پیوند جست‌وجوی PubMed" },
  other: { en: "Other cited pages", fa: "سایر صفحات ذکرشده" },
};

export function sourceSummary(rules: { refs: RuleRef[]; grade: EvidenceGrade; primarySource: string }[]) {
  const categories = new Map<RefKind, number>();
  const grades = { strong: 0, moderate: 0, weak: 0 };
  let unverified = 0;
  for (const rule of rules) {
    grades[rule.grade] += 1;
    if (rule.primarySource === PRIMARY_UNVERIFIED) unverified += 1;
    const seen = new Set<RefKind>();
    for (const ref of rule.refs) {
      if (seen.has(ref.kind)) continue;
      seen.add(ref.kind);
      categories.set(ref.kind, (categories.get(ref.kind) ?? 0) + 1);
    }
  }
  return {
    categories: [...categories.entries()].filter(([, n]) => n > 0).map(([kind, rulesUsing]) => ({ kind, rulesUsing })),
    grades,
    unverified,
    total: rules.length,
  };
}
