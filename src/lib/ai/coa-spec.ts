import { readCsv, readDocx, readXlsx, type Table } from "./documents.ts";
import { DOCX_MIME, extractPdfLayout, XLSX_MIME } from "./files.ts";
import type { Attachment } from "./types.ts";

type CheckRow = { name: string; spec: string; result: string };

/**
 * Deterministic Certificate of Analysis check. Test names, Specification limits
 * and observed results are parsed on the server. Each row is Pass, OOS,
 * Near-Limit (OOT warning) or Unparseable. The model is given this block and
 * must not drop an OOS value.
 */

export type CoaVerdict = "pass" | "oos" | "near" | "unparseable";

export type CoaCheckRow = {
  name: string;
  spec: string;
  result: string;
  verdict: CoaVerdict;
};

export type CoaCheck = {
  source: string;
  rows: CoaCheckRow[];
  oos: number;
  near: number;
  pass: number;
  unparseable: number;
};

const COA_HINT =
  /certificate of analysis|\bcoa\b|برگه آنالیز|گواهی آنالیز|specification|acceptance criteria|out of specification|\boos\b/i;

const SPEC_HEAD = /^(specifications?|limits?|acceptance criteria|requirements?|standards?|spec\.?)$/i;
const RESULT_HEAD = /^(results?|observations?|found|test results?|analytical results?)$/i;
const TEST_HEAD = /^(tests?|test items?|parameters?|items?|analysis|characteristics?)$/i;

const PASS_WORD = /^\s*(conforms?|complies|meets the requirements?|passes|positive|sterile|clear|absent|not detected|منطبق)\b/i;
const FAIL_WORD = /^\s*(does not (conform|comply)|fails?|not complies|oos|out of specification|نامنطبق)\b/i;

function fold(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[⟨〈]/g, "<")
    .replace(/[⟩〉]/g, ">")
    .replace(/[‐‑‒−]/g, "-")
    .replace(/％/g, "%");
}

function numbersIn(text: string): number[] {
  const latin = fold(text).replace(/٫/g, ".").replace(/(\d),(\d{3})/g, "$1$2");
  return [...latin.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0])).filter((value) => Number.isFinite(value));
}

/** Ranges such as 98.0–102.0%, NMT 0.5%, NLT 80%, ≤ and ≥. */
export function parseLimit(spec: string): { min?: number; max?: number } | null {
  const s = fold(spec).trim();
  if (!s || s.includes(";")) return null;
  const n = numbersIn(s);
  if (!n.length) return null;
  if (/^(≤|<=|<|NMT|not more than|max)/i.test(s) || /^حداکثر/.test(s) || /\b(max(?:imum)?|nmt)\b/i.test(s)) return { max: n[0] };
  if (/^(≥|>=|>|NLT|not less than|min)/i.test(s) || /^حداقل/.test(s) || /\b(min(?:imum)?|nlt)\b/i.test(s)) return { min: n[0] };
  if (n.length >= 2 && /\d\s?[^\d\s]{0,3}\s*(?:[–—-]|to|and|تا)\s*[+–-]?\s*\d/i.test(s)) return { min: Math.min(n[0], n[1]), max: Math.max(n[0], n[1]) };
  if (/[≤<]/.test(s) && n.length === 1) return { max: n[0] };
  if (/[≥>]/.test(s) && n.length === 1) return { min: n[0] };
  return null;
}

const HEADER = /^(tests?|test items?|parameters?|items?|analysis|characteristics?)$/i;
const SPEC_HEAD_CELL = /^(specifications?|limits?|acceptance criteria|requirements?|standards?|spec\.?)$/i;
const RESULT_HEAD_CELL = /^(results?|observations?|found|test results?|analytical results?)$/i;

function readCertificate(text: string): CheckRow[] {
  const lines = fold(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let cols: { test: number; spec: number; result: number } | null = null;
  const rows: CheckRow[] = [];
  for (const line of lines) {
    const cells = line.split(/\t+|\s{2,}|\s*\|\s*/).map((cell) => cell.trim()).filter(Boolean);
    if (cells.length >= 2 && cells.some((cell) => SPEC_HEAD_CELL.test(cell)) && cells.some((cell) => RESULT_HEAD_CELL.test(cell))) {
      const at = (re: RegExp) => cells.findIndex((cell) => re.test(cell));
      cols = { test: Math.max(0, at(HEADER)), spec: at(SPEC_HEAD_CELL), result: at(RESULT_HEAD_CELL) };
      continue;
    }
    if (cells.length < 2 || cells.length > 6) continue;
    if (/^(batch|lot|product|mfg|manufactur|exp|retest|date|quantity|packing|supplier|customer|report|certificate|page|storage)\b/i.test(cells[0])) continue;
    let row: CheckRow;
    if (cols && cells.length >= Math.max(cols.spec, cols.result) + 1) {
      row = { name: cells[cols.test] ?? "", spec: cells[cols.spec] ?? "", result: cells[cols.result] ?? "" };
    } else if (cells.length >= 3) {
      row = { name: cells[0], spec: cells[cells.length - 2], result: cells[cells.length - 1] };
    } else continue;
    row.name = row.name.replace(/^\d{1,2}[.)]?\s+/, "");
    if (!/[A-Za-z\u0600-\u06FF]/.test(row.name) || !(row.spec || row.result)) continue;
    rows.push(row);
  }
  return rows;
}

function nearBand(limit: { min?: number; max?: number }, value: number): boolean {
  if (limit.min != null && limit.max != null) {
    const width = limit.max - limit.min;
    if (!(width > 0)) return false;
    const band = width * 0.1;
    return value - limit.min <= band || limit.max - value <= band;
  }
  if (limit.max != null && limit.max !== 0) return value >= Math.abs(limit.max) * 0.9 && value <= limit.max;
  if (limit.min != null && limit.min !== 0) return value <= Math.abs(limit.min) * 1.1 && value >= limit.min;
  return false;
}

/** Pass / OOS / Near-Limit / Unparseable for one specification row. */
export function judgeResult(spec: string, result: string): CoaVerdict {
  const specText = fold(spec).trim();
  const resultText = fold(result).trim();
  if (!specText || !resultText) return "unparseable";
  if (FAIL_WORD.test(resultText)) return "oos";
  if (!/\d/.test(specText)) {
    if (/\b(absent|not detected)\b/i.test(specText) && /^\s*(present|detected)\b/i.test(resultText)) return "oos";
    if (PASS_WORD.test(resultText) || resultText.toLowerCase() === specText.toLowerCase()) return "pass";
    return "unparseable";
  }
  const limit = parseLimit(specText);
  if (!limit) return PASS_WORD.test(resultText) ? "pass" : "unparseable";
  if (limit.max != null && /^\s*(<|≤|ND|not detected|BQL|BDL|کمتر از)/i.test(resultText)) {
    const reported = numbersIn(resultText)[0];
    if (reported == null || reported <= limit.max) return reported != null && nearBand(limit, reported) ? "near" : "pass";
  }
  const values = numbersIn(resultText);
  if (values.length !== 1 || /[<>≤≥]/.test(resultText)) return "unparseable";
  const value = values[0];
  if (limit.min != null && value < limit.min) return "oos";
  if (limit.max != null && value > limit.max) return "oos";
  if (nearBand(limit, value)) return "near";
  return "pass";
}

function tableRows(table: Table): CheckRow[] {
  const head = table.head.map((cell) => fold(cell).trim());
  const specAt = head.findIndex((cell) => SPEC_HEAD.test(cell));
  const resultAt = head.findIndex((cell) => RESULT_HEAD.test(cell));
  const testAt = Math.max(0, head.findIndex((cell) => TEST_HEAD.test(cell)));
  if (specAt < 0 || resultAt < 0) {
    const text = [table.head.join(" | "), ...table.rows.map((row) => row.join(" | "))].join("\n");
    return readCertificate(text);
  }
  return table.rows.flatMap((row) => {
    const name = (row[testAt] ?? "").replace(/^\d{1,2}[.)]?\s+/, "").trim();
    const spec = (row[specAt] ?? "").trim();
    const result = (row[resultAt] ?? "").trim();
    if (!/[A-Za-z\u0600-\u06FF]/.test(name) || !(spec || result)) return [];
    return [{ name, method: "", spec, result }];
  });
}

function looksLikeCoa(text: string, name: string, rows: CheckRow[]): boolean {
  if (rows.length < 2) return false;
  if (COA_HINT.test(text) || COA_HINT.test(name)) return true;
  const headed = /specification|acceptance|limits?|نتیجه|حد مجاز/i.test(text) && /result|نتیجه/i.test(text);
  return headed && rows.some((row) => parseLimit(row.spec) != null || PASS_WORD.test(row.result) || FAIL_WORD.test(row.result));
}

function checkRows(source: string, rows: CheckRow[]): CoaCheck | null {
  if (rows.length < 2) return null;
  const judged = rows.slice(0, 40).map((row) => ({
    name: row.name.slice(0, 80),
    spec: row.spec.slice(0, 80),
    result: row.result.slice(0, 80),
    verdict: judgeResult(row.spec, row.result),
  }));
  return {
    source: source.slice(0, 80),
    rows: judged,
    oos: judged.filter((row) => row.verdict === "oos").length,
    near: judged.filter((row) => row.verdict === "near").length,
    pass: judged.filter((row) => row.verdict === "pass").length,
    unparseable: judged.filter((row) => row.verdict === "unparseable").length,
  };
}

function textOf(file: Attachment): string {
  if (file.mime === "application/pdf") return extractPdfLayout(file.bytes);
  if (file.mime === DOCX_MIME) return readDocx(file.bytes).text;
  if (file.mime === XLSX_MIME) return readXlsx(file.bytes).text;
  if (file.mime === "text/csv") return readCsv(file.bytes, file.name).text;
  return "";
}

function rowsOf(file: Attachment): CheckRow[] {
  if (file.mime === XLSX_MIME) return readXlsx(file.bytes).tables.flatMap(tableRows);
  if (file.mime === "text/csv") return readCsv(file.bytes, file.name).tables.flatMap(tableRows);
  return readCertificate(textOf(file));
}

/** CoA checks from attached files and from a table pasted into the question. */
export function analyseCoa(question: string, files: Attachment[]): CoaCheck[] {
  const checks: CoaCheck[] = [];
  for (const file of files) {
    if (file.mime.startsWith("image/")) continue;
    const text = textOf(file);
    const rows = rowsOf(file);
    if (!looksLikeCoa(`${question}\n${text}`, file.name, rows)) continue;
    const check = checkRows(file.name, rows);
    if (check) checks.push(check);
  }
  const pasted = readCertificate(question);
  if (looksLikeCoa(question, "", pasted)) {
    const check = checkRows("pasted table", pasted);
    if (check) checks.push(check);
  }
  return checks.slice(0, 3);
}

const VERDICT_EN: Record<CoaVerdict, string> = {
  pass: "Pass",
  oos: "OOS",
  near: "Near-Limit (OOT warning)",
  unparseable: "Unparseable",
};

/** Authoritative block for the prompt. An OOS row must be named in the answer. */
export function coaPrompt(checks: CoaCheck[]): string {
  if (!checks.length) return "";
  const body = checks
    .map((check) => {
      const lines = check.rows.map(
        (row) => `  - ${row.name}: Specification ${row.spec || "—"}; Result ${row.result || "—"}; Verdict ${VERDICT_EN[row.verdict]}`,
      );
      return `Source "${check.source}": ${check.oos} OOS, ${check.near} Near-Limit, ${check.pass} Pass, ${check.unparseable} Unparseable.\n${lines.join("\n")}`;
    })
    .join("\n\n");
  return `PharmaVault CoA check — these verdicts were computed by PharmaVault from the certificate or pasted table. They are authoritative: quote every OOS and Near-Limit row, do not change a verdict, and do not invent a limit that is not in this block. Near-Limit is a warning that the result sits inside the Specification but within 10% of a numeric limit; it is not itself an OOS. Unparseable means the Specification or the Result could not be read as a number or a stated verdict.\n${body}`;
}
