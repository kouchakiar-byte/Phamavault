import type { Slot } from "./types";

/**
 * Lightweight PharmaVault Classifier. It routes on the question and on whether a
 * file was attached. It does not call a model.
 *
 * Model 1: formulation, technical reasoning, regulatory.
 * Model 2: a PDF or an image is attached.
 * Model 3: a short question or a calculation.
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
];

const hits = (text: string, patterns: RegExp[]) => patterns.reduce((n, re) => n + (re.test(text) ? 1 : 0), 0);

export type Classification = { slot: Slot; reason: string };

const FORMULA = /فرمول|\bformula|دستور\s*ساخت|\bdesign\b/i;

export function classify(text: string, fileCount: number): Classification {
  if (fileCount > 0) return { slot: "model2", reason: "attachment" };
  // A formula or a design request needs the stronger model even when the question is short.
  if (FORMULA.test(text)) return { slot: "model1", reason: "formula" };
  const reasoning = hits(text, REASONING);
  const calc = hits(text, CALC);
  const len = text.trim().length;
  if (calc > 0 && reasoning === 0) return { slot: "model3", reason: "calculation" };
  if (calc > 0 && len < 360 && reasoning <= 1) return { slot: "model3", reason: "short-calculation" };
  if (reasoning > 0) return { slot: "model1", reason: "technical" };
  if (len < 280) return { slot: "model3", reason: "quick" };
  return { slot: "model1", reason: "default-technical" };
}
