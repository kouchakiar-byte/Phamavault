/*
 * Keeps English words, numbers, units and codes in their order inside Persian
 * text: each Latin or numeric run is wrapped in an isolate (LRI … PDI), so
 * "حد 2 ppm" does not turn into "ppm 2". The same rule as isolateLatin() in the
 * handbook builds (tools/handbooks): a bracket with no partner inside the run
 * stays with the Persian text, and "label: value" are separate runs.
 *
 * Persian and Arabic-Indic digits sit outside the Latin run, so a quantity such
 * as Persian-digit 100 followed by mL would otherwise isolate only "mL" and can
 * flip in RTL. A quantity whose number uses those digits is wrapped with its
 * Latin/SI unit before the Latin pass. A Persian number with no Latin unit
 * stays ordinary Persian text.
 */

const RUN = /Ph\. Eur\.(?: \d+(?:\.\d+)*)?|[A-Za-z0-9α-ωΑ-Ω√<>≤≥±≈~+−\-(][A-Za-z0-9α-ωΑ-Ω√½<>≤≥±≈~+−\-–=.,:/×·°µ%³²¹⁰⁴⁵⁶⁻₀-₉&' \u00a0()[\]]*[A-Za-z0-9α-ωΑ-Ω½>%°µ³²¹⁰⁴⁵⁶₀-₉)\]]|[A-Za-z0-9α-ωΑ-Ω]/g;

const FA_DIGIT = "\u06F0-\u06F9\u0660-\u0669";
const ANY_DIGIT = `0-9${FA_DIGIT}`;
const HAS_FA_DIGIT = new RegExp(`[${FA_DIGIT}]`);
const QTY_NUMBER = `[${ANY_DIGIT}]+(?:[.\u066B][${ANY_DIGIT}]+)?`;
const QTY_RANGE = `${QTY_NUMBER}(?:\\s*[–\\-−]\\s*${QTY_NUMBER})?`;
// Longest unit first so "mL" is not read as "m". Compound units such as mg/mL stay in one run.
const SI_UNIT =
  "(?:°\\s*[CF]|[µμu]L|mL|ml|ML|[µμu]g|kg|mg|mm|cm|nm|[µμu]m|kPa|MPa|mM|[µμu]M|ppm|ppb|rpm|min|mol|mmol|IU|Pa|[gLhKNsUm]|%)";
const QTY_UNIT = `${SI_UNIT}(?:\\s*/\\s*${SI_UNIT})*`;
const FA_QUANTITY = new RegExp(
  `(?<![${ANY_DIGIT}A-Za-zµμ])${QTY_RANGE}[\\s\\u00a0]*${QTY_UNIT}(?![A-Za-zµμ°])`,
  "g",
);

const wrap = (s: string) => (s.trim() ? `⁦${s}⁩` : s);

function fit(run: string): string {
  let m = run;
  let lead = "";
  let tail = "";
  while (m.startsWith("(") && !m.slice(1).includes(")")) [lead, m] = [lead + "(", m.slice(1)];
  while (m.endsWith(")") && (m.match(/\(/g) ?? []).length < (m.match(/\)/g) ?? []).length) [tail, m] = [")" + tail, m.slice(0, -1)];
  return lead + wrap(m) + tail;
}

function isolateLatinRuns(text: string): string {
  return text
    .split(/(\u2066[^\u2069]*\u2069)/)
    .map((part) => {
      if (part.startsWith("\u2066") && part.endsWith("\u2069")) return part;
      return part.replace(RUN, (m) =>
        m
          .split(/(:\s+)/)
          .map((piece, i) => (i % 2 ? piece : fit(piece)))
          .join(""),
      );
    })
    .join("");
}

/** Persian text with every Latin or numeric run isolated. Text already holding isolates is left as it is. */
export function isolateLatin(text: string): string {
  if (!/[؀-ۿ]/.test(text) || /[⁦-⁩]/.test(text)) return text;
  const quantities = text.replace(FA_QUANTITY, (match) => (HAS_FA_DIGIT.test(match) ? wrap(match) : match));
  return isolateLatinRuns(quantities);
}

/** Like isolateLatin, and a wholly Latin string ("5 Whys") becomes one isolated run, for use inside right-to-left text. */
export function isolateText(text: string): string {
  if (text && !/[؀-ۿ]/.test(text) && /[A-Za-z0-9]/.test(text) && !/[⁦-⁩]/.test(text)) return `⁦${text}⁩`;
  return isolateLatin(text);
}

/**
 * isolateLatin plus a citation such as [1] kept as one left-to-right run.
 * Otherwise the opening bracket stays outside the isolate and mirrors in Persian.
 */
export function showMixed(text: string): string {
  return isolateLatin(text).replace(/\[\u2066(\d+)\]\u2069/g, "\u2066[$1]\u2069");
}
