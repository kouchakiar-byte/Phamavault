import { findDrug } from "@/lib/interactions";

/** Normalize registry labels, including Arabic/Persian letters and compound form names. */
const fold = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌‍‎‏\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/[-–—/;,،؛()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Map medicine names to interaction IDs, but only recommend a form-specific
 * leaflet when the displayed product's actual registry label supports it.
 * Ingredient-only matches, ambiguous forms and conflicting device/route
 * evidence are not sufficient. Never pass the user's search query as evidence.
 */
export function contextualPharmacyLinks(
  term: string,
  formEvidence: readonly string[] = [],
): { drugId: string | null; leaflets: string[] } {
  const drug = findDrug(term);
  const labels = formEvidence.map(fold).filter(Boolean);
  const form = labels.join(" ");
  const identity = fold([term, ...formEvidence].join(" "));
  const leaflets: string[] = [];

  const nasal = /\b(?:nasal|intranasal|nose)\b|بینی/.test(form);
  const rectal = /\brectal\b|مقعد|رکتال/.test(form);
  const vaginal = /\bvaginal\b|واژینال|مهبلی/.test(form);
  const ocular = /\b(?:ophthalmic|eye)\b|چشم/.test(form);
  const otic = /\b(?:otic|ear)\b|گوش/.test(form);
  const oral = /\boral\b|خوراکی/.test(form);
  const injection = /\b(?:injectable|injection|intravenous|intramuscular)\b|تزریق/.test(form);
  const solid = /\b(?:tablet|capsule|caplet)s?\b|قرص|کپسول/.test(form);
  const topical = /\b(?:topical|cutaneous|cream|ointment|lotion)\b|موضعی|پماد|کرم/.test(form);
  const inhalation = /\b(?:inhalation|inhaler)\b|استنشاق/.test(form);

  // Orange Book uses "AEROSOL, METERED;INHALATION". Metered nasal sprays,
  // nebulizer solution/suspension, dry-powder and soft-mist devices are distinct.
  const ambiguousInhalationLiquid = labels.some((label) =>
    /\b(?:solution|suspension)\b|محلول|سوسپانسیون/.test(label)
    && /\binhalation\b|استنشاق/.test(label)
    && !/\b(?:aerosol metered|metered aerosol|pressuri[sz]ed metered dose inhaler)\b/.test(label)
    && !(/[اآ]ئروسل|ایروسل/.test(label) && /دوز\s*سنج|دوز\s*معین|دوز\s*اندازه\s*گیری/.test(label)),
  );
  const nonInhalationOral = labels.some((label) =>
    /\boral\b|خوراکی/.test(label) && !/\b(?:oral inhalation|inhalation oral)\b/.test(label),
  );
  const otherInhaler = /\b(?:dpi|smi|powder|respimat|soft mist)\b|nebul|نبولایزر|پودر|مه نرم/.test(form)
    || ambiguousInhalationLiquid || nonInhalationOral;
  const mdi = /\bp?mdi\b|\bmetered dose inhaler\b|\b(?:aerosol metered inhalation|metered aerosol inhalation|inhalation aerosol metered)\b/.test(form)
    || (inhalation && /اسپری|[اآ]ئروسل|ایروسل/.test(form) && /دوز\s*سنج|دوز\s*معین|دوز\s*اندازه\s*گیری/.test(form));
  if (mdi && !otherInhaler && !nasal && !rectal && !vaginal && !ocular && !otic && !injection && !solid && !topical) {
    leaflets.push("mdi");
  }

  // The insulin leaflet is for a pen, not a vial or an unspecified injection.
  const insulin = drug?.id === "insulin" || /\b(?:insulin|lantus|novorapid|levemir)\b|انسولین|لانتوس|نوورپید|لومیر|لومر/.test(identity);
  const pen = /\bpen\b|قلم/.test(form);
  const otherInjection = /\b(?:vial|cartridge|ampou?le|syringe|pump)\b|ویال|کارتریج|آمپول|امپول|سرنگ|پمپ/.test(form);
  if (insulin && pen && !otherInjection && !nasal && !rectal && !vaginal && !ocular && !otic && !oral && !solid && !topical && !inhalation) {
    leaflets.push("insulin-pen");
  }

  // A solution/ointment with an unspecified or non-ocular route is not an eye drop.
  const drops = /\bdrops?\b|قطره/.test(form);
  if (ocular && drops && !otic && !nasal && !rectal && !vaginal && !oral && !injection && !solid && !topical && !inhalation) {
    leaflets.push("eye-drops");
  }

  // This leaflet includes water-based preparation instructions: require a
  // known antibiotic in a dry form specifically for oral suspension.
  const antibiotic = drug?.id === "amoxicillin" || /\b(?:amoxicillin|co amoxiclav|amoxiclav|cefalexin|cephalexin|azithromycin)\b|[اآ]موکسی|کو[اآ]موکسی|سفالکسین|[اآ]زیترومایسین/.test(identity);
  const drySuspension = /\bfor suspension\b|\bpowder\b.*\bsuspension\b|پودر.*سوسپانسیون/.test(form);
  const extendedRelease = /\bextended release\b|پیوسته\s*رهش|طولانی\s*رهش/.test(form);
  if (antibiotic && drySuspension && oral && !extendedRelease && !solid && !nasal && !rectal && !vaginal && !ocular && !otic && !injection && !topical && !inhalation) {
    leaflets.push("antibiotic-suspension");
  }

  // The suppository leaflet describes rectal administration only.
  const suppository = /\bsuppositor(?:y|ies)\b|شیاف/.test(form);
  if (suppository && rectal && !vaginal && !nasal && !ocular && !otic && !oral && !injection && !solid && !topical && !inhalation) {
    leaflets.push("suppository");
  }

  // If contradictory evidence still matches more than one form, abstain.
  return { drugId: drug?.id ?? null, leaflets: leaflets.length === 1 ? leaflets : [] };
}
