/**
 * Server-side check after the model writes. A citation must name a passage that
 * was actually supplied. A quantity with a unit is checked against the passage
 * that sentence cites, not against a matching number anywhere in the context.
 * Anything else is removed or marked for official-source verification.
 */

export type GroundPassage = { title: string; text: string; section?: string };

export type GroundInput = {
  locale: "fa" | "en";
  passageCount: number;
  passages: string;
  /** Individual passages, used for claim-by-claim checks. */
  passageList?: GroundPassage[];
  /** Formulation block and calculator block. Masses are checked against this when it is present. */
  authority: string;
  /** The user's own words, so repeating a stated strength is not treated as an invention. */
  stated: string;
};

const MARK = {
  fa: "〈با منبع رسمی تطبیق شود〉",
  en: "(verify in the official source)",
};

const QUANTITY =
  /(\d+(?:[.,]\d+)?)(\s*)(mg\/mL|µg|μg|ug|mL|mg|kg|ppm|rpm|MPa|°C|min|mM|h|g|N|%)(?![\p{L}\p{N}])/gu;

const MASS = new Set(["mg", "g", "kg"]);

function decimals(raw: string): number {
  const frac = raw.replace(",", ".").split(".")[1];
  return frac ? frac.length : 0;
}

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function collect(text: string): number[] {
  const out: number[] = [];
  for (const match of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    const value = Number(match[0].replace(",", "."));
    if (Number.isFinite(value)) out.push(value);
  }
  return out;
}

function supported(raw: string, allowed: number[]): boolean {
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value)) return false;
  const places = decimals(raw);
  return allowed.some((item) => {
    if (!Number.isFinite(item)) return false;
    if (Math.abs(roundTo(item, places) - value) <= 10 ** -(places + 1)) return true;
    const itemPlaces = decimals(String(item));
    return Math.abs(roundTo(value, itemPlaces) - item) <= 10 ** -(itemPlaces + 1);
  });
}

export function citedNumbers(text: string, passageCount: number): number[] {
  const found = new Set<number>();
  for (const match of text.matchAll(/\[(\d{1,2})\]/g)) {
    const n = Number(match[1]);
    if (n >= 1 && n <= passageCount) found.add(n);
  }
  return [...found].sort((a, b) => a - b);
}

function passageBlob(passages: GroundPassage[], indexes: number[]): string {
  return indexes
    .map((n) => passages[n - 1])
    .filter(Boolean)
    .map((passage) => `${passage.section ?? ""}\n${passage.title}\n${passage.text}`)
    .join("\n");
}

function splitClaims(text: string): string[] {
  const parts: string[] = [];
  let buf = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? "";
    buf += ch;
    const decimal = ch === "." && /\d/.test(text[i - 1] ?? "") && /\d/.test(text[i + 1] ?? "");
    if (!decimal && (ch === "." || ch === "!" || ch === "?" || ch === "؟" || ch === "\n")) {
      parts.push(buf);
      buf = "";
    }
  }
  if (buf) parts.push(buf);
  return parts;
}

export function groundAnswer(text: string, input: GroundInput): { text: string; cited: number[] } {
  const mark = MARK[input.locale];
  const authority = collect(input.authority);
  const stated = collect(input.stated);
  const list = input.passageList?.length
    ? input.passageList
    : input.passages
      ? [{ title: "", text: input.passages }]
      : [];
  const general = collect(input.passages || list.map((passage) => `${passage.title}\n${passage.text}`).join("\n")).concat(stated);
  const both = authority.concat(general);

  const claims = splitClaims(text);
  const rewritten = claims
    .map((claim) => {
      const cites = citedNumbers(claim, input.passageCount);
      const scoped = cites.length ? collect(passageBlob(list, cites)).concat(stated) : both;
      return claim.replace(QUANTITY, (full, raw: string, _space: string, unit: string) => {
        const mass = MASS.has(unit.toLowerCase());
        const allowed = mass && authority.length ? authority.concat(stated) : cites.length ? scoped.concat(authority) : both;
        return supported(raw, allowed) ? full : mark;
      });
    })
    .join("");

  const cleaned = rewritten
    .replace(/\[(\d{1,2})\]/g, (full, raw: string) => {
      const n = Number(raw);
      return n >= 1 && n <= input.passageCount ? full : "";
    })
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,;:])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text: cleaned, cited: citedNumbers(cleaned, input.passageCount) };
}
