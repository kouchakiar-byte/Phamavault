/** Detects whether a question is Persian or English so the answer follows the question, not the page locale. */

export type AnswerLang = "fa" | "en";

const PERSIAN = /[\u0600-\u06FF]/g;
const LATIN = /[A-Za-z]/g;

function count(text: string, pattern: RegExp): number {
  return text.match(pattern)?.length ?? 0;
}

/**
 * Persian script wins when it is present in a meaningful share of the letters.
 * A question with only Latin letters is English. Digits, units and empty text
 * fall back to the page locale.
 */
export function detectQuestionLanguage(text: string, fallback: AnswerLang = "fa"): AnswerLang {
  const clean = text.replace(/\u2066|\u2069/g, " ").trim();
  if (!clean) return fallback;
  const persian = count(clean, PERSIAN);
  const latin = count(clean.replace(/\b\d+(?:[.,]\d+)?\s*(?:mg|g|kg|µg|μg|mL|L|ppm|rpm|min|h)\b/gi, " "), LATIN);
  if (persian === 0 && latin === 0) return fallback;
  if (persian > 0 && (persian >= 3 || persian * 4 >= latin)) return "fa";
  if (latin > 0) return "en";
  return fallback;
}

/** Continuation turns keep the language of the question they continue. */
export function languageSource(messages: { role: string; content: string }[]): string {
  const users = messages.filter((message) => message.role === "user");
  const latest = users[users.length - 1]?.content ?? "";
  if (/^(?:ادامه پاسخ|ادامهٔ پاسخ|continue the answer|continue)\s*[.!]?\s*$/i.test(latest.trim()) && users.length > 1) {
    return users[users.length - 2]?.content ?? latest;
  }
  return latest;
}

export function answerLanguage(
  messages: { role: string; content: string }[],
  fallback: AnswerLang,
): AnswerLang {
  return detectQuestionLanguage(languageSource(messages), fallback);
}
