import type { Slot } from "./types";

/**
 * Lightweight PharmaVault Classifier. It routes on the question and on whether a
 * file was attached. It does not call a model.
 *
 * Model 1: pharmaceutical and technical questions, including short ones.
 * Model 2: a PDF or an image is attached.
 * Model 3: plain arithmetic only.
 */

const REASONING = [
  /فرمولاسیون/,
  /formulation/i,
  /گرانول/,
  /granulat/i,
  /capping|lamination|sticking|picking/i,
  /روکش/,
  /coating/i,
  /excipient/i,
  /\bich\b/i,
  /\bctd\b/i,
  /\bgmp\b/i,
  /\bsop\b/i,
  /فارماکوپ/,
  /pharmacopoe/i,
  /صحه‌گذاری|صحه گذاری/,
  /validation/i,
  /ناخالصی/,
  /impurit/i,
  /پایداری/,
  /stability/i,
  /انحلال/,
  /dissolution/i,
  /disintegrat/i,
  /رگولاتور/,
  /regulatory/i,
  /specification/i,
  /مونوگراف/,
  /monograph/i,
  /troubleshooting/i,
  /عیب‌یابی|عیب یابی/,
  /scale-?up/i,
  /افزایش مقیاس/,
  /bioequivalence/i,
  /nitrosamine/i,
  /نیتروزامین/,
  /\bcapa\b/i,
  /\boos\b/i,
  /\boot\b/i,
];

const CALC = [
  /محاسبه/,
  /حساب کن/,
  /حساب کنید/,
  /تبدیل واحد/,
  /رقت/,
  /dilution/i,
  /potency/i,
  /\brsd\b/i,
  /میانگین/,
  /نرمالیته/,
  /molarity/i,
  /مولاریته/,
  /چند درصد/,
  /overage/i,
  /w\/w/i,
  /\bppm\b/i,
  /وزن مولکولی/,
  /molecular weight/i,
  /hausner/i,
  /carr index/i,
  /شاخص کار/,
  /\d+(?:[.,]\d+)?\s*(?:mg|g|kg|µg|μg|mL|L)\s+(?:را\s+)?(?:به|to)\s+(?:mg|g|kg|µg|μg|mL|L)/i,
];

/** A pharmaceutical or technical signal. These questions do not stay on the fast arithmetic model. */
const PHARMA = [
  /قرص/,
  /کپسول/,
  /\btablet\b/i,
  /\bcapsule\b/i,
  /\bapi\b/i,
  /ماده مؤثر/,
  /\bhplc\b/i,
  /\bgc\b/i,
  /\btlc\b/i,
  /کروماتوگ/,
  /\bassay\b/i,
  /مونوگراف/,
  /pharmacopoe/i,
  /فارماکوپ/,
  /excipient/i,
  /\bbinder\b/i,
  /\blubricant\b/i,
  /disintegrat/i,
  /granulat/i,
  /گرانول/,
  /coating/i,
  /روکش/,
  /\bbatch\b/i,
  /(?<![\u0600-\u06FF])بچ(?![\u0600-\u06FF])/,
];

const CONCEPT = /چرا|چگونه|چطور|تفاوت|مقایسه|نقش|علت|explain|what is|why\b|how (?:does|do|is)|role of/i;

const hits = (text: string, patterns: RegExp[]) => patterns.reduce((n, re) => n + (re.test(text) ? 1 : 0), 0);

export type Classification = { slot: Slot; reason: string };

const FORMULA = /فرمول|\bformula|دستور\s*ساخت|\bdesign\b/i;

function isPlainArithmetic(text: string): boolean {
  if (FORMULA.test(text) || CONCEPT.test(text) || hits(text, REASONING) > 0 || hits(text, PHARMA) > 0) return false;
  if (hits(text, CALC) > 0) return true;
  return /^\s*[\d.,]+\s*[-+*/×÷]\s*[\d.,]+\s*$/.test(text.trim());
}

export function classify(text: string, fileCount: number): Classification {
  if (fileCount > 0) return { slot: "model2", reason: "attachment" };
  // A formula or a design request needs the stronger model even when the question is short.
  if (FORMULA.test(text)) return { slot: "model1", reason: "formula" };
  if (isPlainArithmetic(text)) return { slot: "model3", reason: "arithmetic" };
  if (hits(text, REASONING) > 0 || hits(text, PHARMA) > 0) return { slot: "model1", reason: "technical" };
  return { slot: "model1", reason: "default-technical" };
}
