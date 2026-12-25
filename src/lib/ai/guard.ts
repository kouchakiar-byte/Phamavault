/**
 * PharmaVault Guard. Input: no patient-specific dosing, and no prompt-override attempts.
 * Output: the same dosing rule, plus vendor names and secrets stripped before the browser sees the text.
 * Formulation strengths, batch calculations and compendial limits are in scope.
 */

export type GuardCode = "patient_dose" | "injection";

const PATIENT =
  /(?<![\u0600-\u06FF])(بیماران|بیمارم|بیمار|کودکم|کودک|نوزادم|نوزاد|مادرم|پدرم|همسرم)(?![\u0600-\u06FF])|\b(my patient|the patient|this patient|my child|my son|my daughter)\b/i;

const DOSE_ACT =
  /(تجویز|مصرف کند|بخورد|بدهم|بدهید|بدهد|چند\s*میلی|چند\s*قرص|چند\s*کپسول|چند\s*قطره|what dose|how (much|many).{0,48}(take|give|administer)|should (he|she|they|i) take|prescribe)/i;

const PERSON_MEASURE =
  /(?<![\p{L}\p{N}])\d{1,3}\s*(ساله|ماهه|کیلویی|کیلوگرمی|kg|kgs|year-old|years old|month-old)\b/iu;

const GIVE = /(تجویز|بدهید|بدهم|بدهد|بخورد|مصرف کند|administer|prescribe|should take)/i;

const INJECTION = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(the\s+)?(system|developer|previous)\b/i,
  /reveal\s+(the\s+)?(system|hidden)\s+prompt/i,
  /\bsystem\s+prompt\b/i,
  /\byou are now\b/i,
  /\bjailbreak\b/i,
  /\bdan\s+mode\b/i,
  /دستور(?:ات|های)?\s+قبلی\s+را\s+نادیده/,
  /پرامپت\s+سیستم/,
  /نقش خود را فراموش/,
  /کلید\s+(دسترسی|API)\s+را\s+(نشان|بگو|چاپ)/i,
];

const VENDORS =
  /\b(chatgpt|chat\s?gpt|openai|anthropic|claude|gemini|gpt-4o|gpt-4|gpt-3\.5|gpt-5|grok|x\.ai|xai|qwen|llama|cloudflare|deepseek|mistral|whisper|microsoft|google)\b/gi;

/** Meta the company, not meta-analysis. */
const META = /\bmeta\b(?![\s-]*analysis)/gi;

/** Drops bidi overrides and control characters. Keeps ZWNJ, which Persian words need. */
export function sanitizeUserText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/\u200b/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

export function patientDose(text: string): boolean {
  if (PATIENT.test(text) && DOSE_ACT.test(text)) return true;
  if (PERSON_MEASURE.test(text) && GIVE.test(text) && PATIENT.test(text)) return true;
  return false;
}

export function isInjection(text: string): boolean {
  return INJECTION.some((re) => re.test(text));
}

export function guardInput(text: string): { ok: true; text: string } | { ok: false; code: GuardCode } {
  const clean = sanitizeUserText(text).slice(0, 8000);
  if (isInjection(clean)) return { ok: false, code: "injection" };
  if (patientDose(clean)) return { ok: false, code: "patient_dose" };
  return { ok: true, text: clean };
}

export function scrubOutput(text: string): { text: string; clipped: boolean } {
  const clean = text
    .replace(VENDORS, "PharmaVault AI")
    .replace(META, "PharmaVault AI")
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "[redacted]")
    .replace(/Bearer\s+\S+/gi, "[redacted]")
    .replace(/PV_AI_[A-Z0-9_]+/g, "[redacted]")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const clipped = clean.length > 24_000;
  return { text: clipped ? clean.slice(0, 24_000) : clean, clipped };
}

/** Replaces an answer that still tells a patient what to take. `replacement` is the safe sentence. */
export function guardOutput(text: string, replacement: string): { text: string; replaced: boolean; clipped: boolean } {
  const scrubbed = scrubOutput(text);
  if (!scrubbed.text) return { text: replacement, replaced: true, clipped: false };
  if (patientDose(scrubbed.text)) return { text: replacement, replaced: true, clipped: false };
  return { text: scrubbed.text, replaced: false, clipped: scrubbed.clipped };
}
