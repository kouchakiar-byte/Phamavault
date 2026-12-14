import { chapter, h2, p, ol, box, qa } from "../lib.mjs";

/** One defect chapter: appearance, mechanism, excipients, process, trade-off, steps. */
export function defectChapter({ eyebrow, title, en, toc, lead, mechanisms, excipients, process, tradeoffs, steps, extra = "" }) {
  return `
${chapter(eyebrow, title, en, toc)}
${p(...lead)}
${h2("سازوکار")}
${ol(mechanisms)}
${h2("نقش Excipientها")}
${ol(excipients)}
${h2("بررسی فرایند و ابزار")}
${ol(process)}
<div class="keep">${box("warn", "موازنه فرمولاسیون", p(tradeoffs))}</div>
${h2("گام‌های عیب‌یابی")}
${qa(steps)}
${extra}
`;
}
