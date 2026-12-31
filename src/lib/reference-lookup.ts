/*
 * Reference-brand lookup for the formulation advisor.
 * Instant matches come from the verified FDA PI library; any other brand or
 * generic name is resolved from the official openFDA drug label API (and
 * DailyMed when openFDA has no hit). Inactive ingredients, strengths and
 * storage are taken only from those official texts.
 */

import { linksFor, referenceProducts, type ReferenceApplication, type ReferenceKind, type ReferenceLinks, type ReferenceProduct, type ReferenceStrength } from "../data/reference-products.ts";
import type { DosageForm, Flags, Route } from "./formulation-advisor.ts";

export type { ReferenceLinks, ReferenceProduct, ReferenceStrength };

export type ReferenceHit = ReferenceProduct & {
  origin: "curated" | "openfda" | "dailymed";
  live?: boolean;
};

export type LookupResult = {
  query: string;
  normalized: string;
  results: ReferenceHit[];
  liveError?: string;
};

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Persian / English aliases that should resolve to a curated brand or API. */
const ALIASES: Record<string, string> = {
  مونجارو: "Mounjaro",
  منجارو: "Mounjaro",
  منجا: "Mounjaro",
  تیرزپاتاید: "Tirzepatide",
  تیرزپاتید: "Tirzepatide",
  زپباند: "Zepbound",
  "زپ باند": "Zepbound",
  اوزمپیک: "Ozempic",
  سماگلوتاید: "Semaglutide",
  سماگلوتید: "Semaglutide",
  ویگووی: "Wegovy",
  ویگوی: "Wegovy",
  ویکتوزا: "Victoza",
  ساکسندا: "Saxenda",
  لیراگلوتاید: "Liraglutide",
  لانتوس: "Lantus",
  "انسولین گلارژین": "Insulin glargine",
  هومیرا: "Humira",
  آدالیموماب: "Adalimumab",
  ادالیموماب: "Adalimumab",
  آیلیا: "Eylea",
  ایلیا: "Eylea",
  افلیبرسپت: "Aflibercept",
  کیترودا: "Keytruda",
  پمبرولیزوماب: "Pembrolizumab",
  وکلیوری: "Veklury",
  رمدسیویر: "Remdesivir",
  کلگزان: "Clexane",
  لاونوکس: "Lovenox",
  انوکساپارین: "Enoxaparin sodium",
  پروپوفول: "Propofol",
  دیپریوان: "Diprivan",
  نکسیوم: "Nexium",
  اسموپرازول: "Esomeprazole magnesium",
  گلوکوفاژ: "Glucophage XR",
  متفورمین: "Metformin hydrochloride",
  ویگاموکس: "Vigamox",
  زالاتان: "Xalatan",
  لاتانوپروست: "Latanoprost",
  ترولیسیتی: "Trulicity",
  دولاگلوتاید: "Dulaglutide",
  روسفین: "Rocephin",
  سفریاکسون: "Ceftriaxone sodium",
  سفتریاکسون: "Ceftriaxone sodium",
  پروتونیکس: "Protonix I.V.",
  پنتوپرازول: "Pantoprazole sodium",
};

const latin = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/\u200c/g, "")
    .trim();

export function normalizeQuery(raw: string): string {
  const q = latin(raw).replace(/\s+/g, " ").trim();
  if (!q) return "";
  if (ALIASES[q]) return ALIASES[q];
  const lower = q.toLowerCase();
  if (ALIASES[lower]) return ALIASES[lower];
  return q;
}

const fold = (s: string) =>
  latin(s)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, " ")
    .trim();

export function searchCurated(query: string): ReferenceProduct[] {
  const n = fold(normalizeQuery(query));
  if (n.length < 2) return [];
  const scored = referenceProducts
    .map((p) => {
      const keys = [p.brandName, p.genericName, p.id, ...p.aliases].map(fold);
      const exact = keys.some((k) => k === n);
      const prefix = keys.some((k) => k.startsWith(n) || n.startsWith(k));
      const contains = keys.some((k) => k.includes(n) || n.includes(k));
      const score = exact ? 3 : prefix ? 2 : contains ? 1 : 0;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.brandName.localeCompare(b.p.brandName));
  return scored.map((x) => x.p);
}

function applicationOf(raw: string | undefined): ReferenceApplication | undefined {
  const app = (raw ?? "").toUpperCase();
  if (app.startsWith("BLA")) return "BLA";
  if (app.startsWith("ANDA")) return "ANDA";
  if (app.startsWith("NDA")) return "NDA";
  return undefined;
}

const first = (v: unknown): string => (Array.isArray(v) ? String(v[0] ?? "") : typeof v === "string" ? v : "");
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : []);

/** Pull the inactive-ingredient sentence from an SPL description when the dedicated field is empty. */
export function extractInactiveFromText(text: string): string[] {
  if (!text) return [];
  const patterns = [
    /inactive ingredients?(?:\s*\([^)]*\))?\s*[:.]?\s*([^.]{8,800})/i,
    /following (?:inactive ingredients|excipients)\s*[:.]?\s*([^.]{8,800})/i,
    /inactives?\s*[:.]?\s*([^.]{8,500})/i,
    /excipients?\s*[:.]?\s*([^.]{8,500})/i,
  ];
  const protectedText = text.replace(/(\d)\.(\d)/g, "$1·$2");
  for (const re of patterns) {
    const m = protectedText.match(re);
    if (!m) continue;
    return splitIngredients(m[1].replace(/·/g, "."));
  }
  return [];
}

export function splitIngredients(text: string): string[] {
  return text
    .replace(/\binactive ingredients?:?/gi, "")
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;]|,(?=\s)|(?:\band\b)/i)
    .map((s) => s.replace(/\([^)]*\)/g, "").replace(/\d+(?:\.\d+)?\s*(?:mg|mcg|g|mL|%)/gi, "").replace(/\s+/g, " ").trim())
    .map((s) => s.replace(/\b(USP|NF|FCC|EP|JP|BP|Ph\.?\s*Eur\.?)\b/gi, "").replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 1 && !/^(and|or|with|the|each|contains?|usp|nf|fcc)$/i.test(s));
}

export function mapDosageForm(input: { route?: string[]; description?: string; dosageForm?: string; brand?: string }): DosageForm {
  const blob = `${(input.route ?? []).join(" ")} ${input.dosageForm ?? ""} ${input.description ?? ""} ${input.brand ?? ""}`.toLowerCase();
  if (/lyophil|freeze[- ]dried|powder for (injection|solution|infusion)|for injection, usp/.test(blob) && /inject|intraven|intramusc|subcut|parenter/.test(blob)) return "lyo";
  if (/ophthalm|eye drop|intravitreal/.test(blob) && !/ointment|gel|emulsion/.test(blob)) return /inject|intravitreal/.test(blob) ? "inj_sol" : "oph_sol";
  if (/inject|intraven|intramusc|subcut|parenter|infusion/.test(blob)) return /lyophil|freeze[- ]dried|powder/.test(blob) ? "lyo" : "inj_sol";
  if (/delayed[- ]release|enteric/.test(blob)) return "dr";
  if (/extended[- ]release|extended release|\bxr\b|\bsr\b/.test(blob)) return "er";
  if (/capsule/.test(blob)) return "cap";
  if (/film[- ]coated/.test(blob)) return "fc";
  if (/oral suspension|suspension/.test(blob) && /oral/.test(blob)) return "oral_susp";
  if (/oral solution|syrup/.test(blob)) return "oral_sol";
  if (/\bcream\b/.test(blob)) return "cream";
  if (/\bgel\b/.test(blob)) return "gel";
  if (/ointment/.test(blob)) return "ointment";
  if (/tablet/.test(blob)) return "ir";
  return "ir";
}

export function inferFlags(input: { description?: string; storage?: string; generic?: string; form: DosageForm }): Partial<Flags> {
  const blob = `${input.description ?? ""} ${input.storage ?? ""} ${input.generic ?? ""}`.toLowerCase();
  const flags: Partial<Flags> = {};
  if (/2\s*[°º]?\s*c\s*to\s*8|2–8|2-8|refrigerat|store in a refrigerator/.test(blob)) flags.heat = true;
  if (/peptide|monoclonal|antibody|insulin|glp-1|fusion protein|biologic/.test(blob)) flags.heat = true;
  if (/oxidat|light-sensitive|protect from light/.test(blob)) flags.oxidizable = true;
  if (/hydroly|beta-lactam|cephalosporin|proton pump|prazole/.test(blob)) flags.hydrolysable = true;
  if (/poorly soluble|practically insoluble|slightly soluble/.test(blob)) flags.poorlySoluble = true;
  if (input.form === "lyo") flags.hydrolysable = flags.hydrolysable ?? true;
  return flags;
}

export function recommendedRoute(form: DosageForm, flags: Partial<Flags>): Route | undefined {
  if (form === "lyo") return "lyo";
  if (form === "oph_sol") return flags.heat || flags.hydrolysable || flags.oxidizable || flags.moisture ? "af" : "ts";
  if (form === "inj_sol") return flags.heat || flags.hydrolysable || flags.oxidizable ? "af" : "ts";
  if (form === "er" || form === "dr" || form === "ir" || form === "fc") return "wg";
  return undefined;
}

function parseStrengths(text: string, form: DosageForm): ReferenceStrength[] {
  const out: ReferenceStrength[] = [];
  const re = /(\d+(?:\.\d+)?)\s*mg(?:\s*\/\s*(\d+(?:\.\d+)?)\s*mL)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && out.length < 8) {
    const mg = Number(m[1]);
    const fill = m[2] ? Number(m[2]) : undefined;
    if (form === "inj_sol" || form === "oph_sol") {
      const fillMl = fill ?? 1;
      out.push({ label: fill ? `${mg} mg / ${fill} mL` : `${mg} mg/mL`, advisorStrength: fill ? mg / fill : mg, fillMl });
    } else if (form === "lyo") {
      out.push({ label: `${mg} mg / vial`, advisorStrength: mg });
    } else {
      out.push({ label: `${mg} mg`, advisorStrength: mg });
    }
  }
  return out;
}

function kindOf(generic: string, description: string): ReferenceKind {
  const blob = `${generic} ${description}`.toLowerCase();
  if (/mab\b|monoclonal|antibody|cept\b|fusion protein/.test(blob)) return "biologic";
  if (/peptide|insulin|glp-1|glutide|paratide/.test(blob)) return "peptide";
  return "small-molecule";
}

function titleCase(s: string) {
  return s
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\bIv\b/g, "I.V.");
}

/** Map one openFDA drug/label record onto the advisor's reference-product shape. */
export function parseOpenFdaRecord(rec: Record<string, unknown>): ReferenceHit | null {
  const of = (rec.openfda ?? {}) as Record<string, unknown>;
  const brand = titleCase(first(of.brand_name) || first(rec.brand_name) || "");
  const generic = titleCase(first(of.generic_name) || first(of.substance_name) || "");
  if (!brand && !generic) return null;
  const description = list(rec.description).join(" ");
  const inactiveField = list(rec.inactive_ingredient).join(" ");
  const inactive = inactiveField ? splitIngredients(inactiveField) : extractInactiveFromText(description);
  const dosageForms = list(rec.dosage_forms_and_strengths).join(" ");
  const route = list(of.route);
  const form = mapDosageForm({ route, description: `${description} ${dosageForms}`, dosageForm: dosageForms, brand });
  const storage = list(rec.storage_and_handling).join(" ") || list(rec.how_supplied).join(" ");
  const flags = inferFlags({ description, storage, generic, form });
  const kind = kindOf(generic, description);
  const application = applicationOf(first(of.application_number));
  const setId = typeof rec.set_id === "string" ? rec.set_id : undefined;
  const presentationBlob = `${description} ${dosageForms} ${list(rec.how_supplied).join(" ")}`.toLowerCase();
  const multiDose = /multi[- ]dose|multiple[- ]dose/.test(presentationBlob) && !/single[- ]dose/.test(presentationBlob)
    ? true
    : /single[- ]dose/.test(presentationBlob) && !/multi[- ]dose|multiple[- ]dose/.test(presentationBlob)
      ? false
      : undefined;
  const strengths = parseStrengths(`${dosageForms} ${description}`, form).filter((s, i, all) => all.findIndex((x) => x.label === s.label) === i);
  const ph = description.match(/pH(?: of)?(?: approximately| about)?\s*([0-9.]+(?:\s*(?:to|–|-)\s*[0-9.]+)?)/i)?.[1];
  return {
    id: `live-${setId ?? brand}-${generic}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    brandName: brand || generic,
    genericName: generic || brand,
    aliases: [],
    kind,
    application,
    dosageForm: form,
    route: route.join(" / ") || "See label",
    multiDose,
    strengths: strengths.length ? strengths : [{ label: "See label", advisorStrength: 0 }],
    inactiveIngredients: inactive,
    phRange: ph,
    storage: storage.slice(0, 280) || undefined,
    sterilizationMethod: form === "lyo" ? "Lyophilized powder for injection (see label)." : form === "inj_sol" || form === "oph_sol" ? "See the official label for the sterilization method." : undefined,
    inferredFlags: flags,
    recommendedRoute: recommendedRoute(form, flags),
    formulationNotes: inactive.length
      ? `Inactive ingredients taken from the official FDA label${inactiveField ? "" : " description"}. Confirm quantities on the current DailyMed SPL.`
      : "The official label text did not list inactive ingredients in a parseable field. Open DailyMed and paste the list if needed.",
    source: "FDA openFDA drug label (SPL)",
    sourceRevision: typeof rec.effective_time === "string" ? rec.effective_time.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") : undefined,
    setId,
    links: application ? linksFor(brand || generic, generic || brand, application, setId) : {
      dailymed: setId ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}` : `https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(brand || generic)}`,
      fdaLabel: `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(`openfda.brand_name:"${brand || generic}"`)}&limit=1`,
      emaSmpc: `https://www.ema.europa.eu/en/search?search_api_fulltext=${encodeURIComponent(brand || generic)}`,
      patents: `https://patents.google.com/?q=${encodeURIComponent(`${brand} ${generic}`.trim())}`,
    },
    origin: "openfda",
    live: true,
  };
}

const TIMEOUT_MS = 6500;

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal, headers: { Accept: "application/json", "User-Agent": "PharmaVault/1.0 (formulation reference lookup)" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchOpenFda(query: string, signal: AbortSignal): Promise<ReferenceHit[]> {
  const q = query.replace(/"/g, "");
  const search = `openfda.brand_name:"${q}" OR openfda.generic_name:"${q}" OR openfda.substance_name:"${q}"`;
  const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(search)}&limit=5`;
  const data = (await fetchJson(url, signal)) as { results?: Record<string, unknown>[] };
  return (data.results ?? []).map(parseOpenFdaRecord).filter((x): x is ReferenceHit => Boolean(x));
}

async function fetchDailyMedThenOpenFda(query: string, signal: AbortSignal): Promise<ReferenceHit[]> {
  const dm = (await fetchJson(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(query)}&pagesize=3`, signal)) as {
    data?: { setid: string; title: string }[];
  };
  const hits: ReferenceHit[] = [];
  for (const row of dm.data ?? []) {
    try {
      const data = (await fetchJson(`https://api.fda.gov/drug/label.json?search=${encodeURIComponent(`set_id:"${row.setid}"`)}&limit=1`, signal)) as { results?: Record<string, unknown>[] };
      const parsed = data.results?.[0] ? parseOpenFdaRecord(data.results[0]) : null;
      if (parsed) hits.push({ ...parsed, origin: "dailymed" });
    } catch {
      /* keep going: DailyMed listed the SPL but openFDA may lag */
    }
  }
  return hits;
}

const keyOf = (h: { brandName: string; genericName: string }) => `${fold(h.brandName)}|${fold(h.genericName)}`;

export async function lookupReference(query: string, opts: { live?: boolean } = {}): Promise<LookupResult> {
  const normalized = normalizeQuery(query);
  const curated = searchCurated(query).map((p) => ({ ...p, origin: "curated" as const, live: false }));
  const results: ReferenceHit[] = [...curated];
  let liveError: string | undefined;
  if (opts.live !== false && normalized.length >= 2) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
    try {
      let live = await fetchOpenFda(normalized, ac.signal).catch(async () => fetchOpenFda(query, ac.signal));
      if (!live.length) live = await fetchDailyMedThenOpenFda(normalized, ac.signal);
      const seen = new Set(results.map(keyOf));
      for (const hit of live) {
        if (seen.has(keyOf(hit))) continue;
        seen.add(keyOf(hit));
        results.push(hit);
      }
    } catch (error) {
      liveError = error instanceof Error ? error.message : "live lookup failed";
    } finally {
      clearTimeout(timer);
    }
  }
  return { query, normalized, results, liveError };
}
