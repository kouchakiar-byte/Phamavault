import type { Slot } from "./types.ts";

/**
 * The second model pass is expensive. Deterministic grounding already drops an
 * unsupported citation or quantity. The review runs for a formula, a regulatory
 * question, or a draft whose numbers did not survive that check.
 */

const REGULATORY =
  /\b(ich|usp|fda|ema|ctd|gmp|pics|who)\b|فارماکوپ|رگولاتور|pharmacopoe|regulatory|guideline|annex|راهنما|الزامات ثبت/i;

const FORMULA = /فرمول|formula|دستور\s*ساخت|فرمولاسیون هوشمند/i;

export function isRegulatoryQuestion(text: string): boolean {
  return REGULATORY.test(text);
}

export function isFormulaQuestion(text: string, formulaBlock: boolean): boolean {
  return formulaBlock || FORMULA.test(text);
}

export function isShortQuestion(text: string): boolean {
  return text.trim().length > 0 && text.trim().length <= 90;
}

function normalize(text: string): string {
  return text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,;:])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** True when grounding left the draft's figures and citations in place. */
export function groundingClean(draft: string, grounded: string): boolean {
  return normalize(draft) === normalize(grounded);
}

export function needsReviewPass(input: {
  slot: Slot;
  question: string;
  draft: string;
  grounded: string;
  formula: boolean;
  files: number;
  stats: boolean;
  coa?: boolean;
  synthesis?: boolean;
}): boolean {
  if (input.slot === "model3") return false;
  if (input.coa || input.synthesis) return true;
  if (input.files > 0 && !input.stats) return false;
  if (isFormulaQuestion(input.question, input.formula)) return true;
  if (isRegulatoryQuestion(input.question)) return true;
  if (!groundingClean(input.draft, input.grounded)) return true;
  // Simple or short questions, and drafts whose figures already match the sources, skip the second call.
  if (isShortQuestion(input.question)) return false;
  return false;
}
