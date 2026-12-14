import { chapter, h2, p, ul, ol } from "../lib.mjs";

/** One defect chapter: definition, mechanism, excipients, process, trade-off, steps. */
export function defectChapter({ eyebrow, title, en, toc, figure = "", definition, mechanisms, excipients, process, tradeoffs, steps }) {
  return `
${chapter(eyebrow, title, en, toc)}
${figure}
${h2("تعریف و مشخصات ظاهری")}
${p(...definition)}
${h2("سازوکار")}
${ol(mechanisms)}
${h2("نقش Excipientها")}
${ul(excipients)}
${h2("بررسی فرایند و ابزار")}
${ul(process)}
${h2("موازنه فرمولاسیون")}
${p(tradeoffs)}
${h2("گام‌های عیب‌یابی")}
${ol(steps)}
`;
}
