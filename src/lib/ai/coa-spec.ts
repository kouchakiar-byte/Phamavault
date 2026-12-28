import { readCsv, readDocx, readXlsx, type Table } from "./documents.ts";
import { DOCX_MIME, extractPdfLayout, XLSX_MIME } from "./files.ts";
import type { Attachment } from "./types.ts";
import { fold, isExplicitFailure, judgeNumericResult, judgeQualitativeResult, parseLimit } from "../coa-numeric.ts";
export { parseLimit } from "../coa-numeric.ts";

type CheckRow = { name: string; spec: string; result: string };

/**
 * Deterministic Certificate of Analysis check. Test names, Specification limits
 * and observed results are parsed on the server. Each row is Pass, OOS,
 * Near-Limit (heuristic) or Unparseable. The model is given this block and
 * must report listed OOS values and disclose any prompt-only omissions.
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

const HEADER = /^(tests?|test items?|parameters?|items?|analysis|characteristics?)$/i;
const SPEC_HEAD_CELL = /^(specifications?|limits?|acceptance criteria|requirements?|standards?|spec\.?)$/i;
const RESULT_HEAD_CELL = /^(results?|observations?|found|test results?|analytical results?)$/i;

function readCertificate(text: string): CheckRow[] {
  const lines = fold(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let cols: { test: number; spec: number; result: number; count: number } | null = null;
  const rows: CheckRow[] = [];
  for (const line of lines) {
    const cells = line.split(line.includes("|") ? /\s*\|\s*/ : line.includes("\t") ? /\t/ : /\s{2,}/).map((cell) => cell.trim());
    if (cells.length >= 2 && cells.some((cell) => SPEC_HEAD_CELL.test(cell)) && cells.some((cell) => RESULT_HEAD_CELL.test(cell))) {
      const at = (re: RegExp) => cells.findIndex((cell) => re.test(cell));
      cols = { test: Math.max(0, at(HEADER)), spec: at(SPEC_HEAD_CELL), result: at(RESULT_HEAD_CELL), count: cells.length };
      continue;
    }
    if (/^(?:end of (?:report|certificate|table)|authorized signature)$/i.test(cells[0])) {
      cols = null;
      continue;
    }
    if (cells.length < 2 || (!cols && cells.length > 6)) continue;
    // A recognized table header establishes the analytical context; prefixes
    // such as Product assay and Storage-related impurity are not metadata.
    if (!cols && /^(batch|lot|product|mfg|manufactur|exp|retest|date|quantity|packing|supplier|customer|report|certificate|page|storage)\b/i.test(cells[0])) continue;
    let row: CheckRow;
    if (cols) {
      row = cells.length === cols.count
        ? { name: cells[cols.test] ?? "", spec: cells[cols.spec] ?? "", result: cells[cols.result] ?? "" }
        : { name: cells[cols.test] ?? "", spec: "", result: cells.join(" | ") };
    } else if (cells.length >= 3) {
      row = { name: cells[0], spec: cells[cells.length - 2], result: cells[cells.length - 1] };
    } else continue;
    row.name = row.name.replace(/^\d{1,2}[.)]?\s+/, "");
    if (!/[A-Za-z\u0600-\u06FF]/.test(row.name) || (!cols && !(row.spec || row.result))) continue;
    rows.push(row);
  }
  return rows;
}

/** Pass / OOS / Near-Limit / Unparseable for one specification row. */
export function judgeResult(spec: string, result: string): CoaVerdict {
  const specText = fold(spec).trim();
  const resultText = fold(result).trim();
  if (!specText || !resultText) return "unparseable";
  if (isExplicitFailure(resultText)) return "oos";
  if (!/\d/.test(specText)) return judgeQualitativeResult(specText, resultText);
  return judgeNumericResult(specText, resultText);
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
    const spec = row.length === head.length ? (row[specAt] ?? "").trim() : "";
    const result = row.length === head.length ? (row[resultAt] ?? "").trim() : row.join(" | ");
    if (!/[A-Za-z\u0600-\u06FF]/.test(name)) return [];
    return [{ name, method: "", spec, result }];
  });
}

function looksLikeCoa(text: string, name: string, rows: CheckRow[]): boolean {
  if (!rows.length) return false;
  if (COA_HINT.test(text) || COA_HINT.test(name)) return true;
  const headed = /specification|acceptance|limits?|نتیجه|حد مجاز/i.test(text) && /result|نتیجه/i.test(text);
  return headed && rows.some((row) => parseLimit(row.spec) != null || PASS_WORD.test(row.result) || FAIL_WORD.test(row.result));
}

function checkRows(source: string, rows: CheckRow[]): CoaCheck | null {
  if (!rows.length) return null;
  const judged = rows.map((row) => ({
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
  return checks;
}

const VERDICT_EN: Record<CoaVerdict, string> = {
  pass: "Pass",
  oos: "OOS",
  near: "Near-Limit (heuristic)",
  unparseable: "Unparseable",
};

/** Authoritative bounded block for the prompt. The returned report retains all parsed rows. */
export function coaPrompt(checks: CoaCheck[]): string {
  if (!checks.length) return "";
  const body = checks
    .map((check) => {
      // Keep every computed verdict in the returned table, but cap the model
      // context. Prioritize OOS, then near-limit, then unresolved rows.
      const priority: Record<CoaVerdict, number> = { oos: 0, near: 1, unparseable: 2, pass: 3 };
      const selected = [...check.rows].sort((a, b) => priority[a.verdict] - priority[b.verdict]).slice(0, 40);
      const omitted = check.rows.length - selected.length;
      const lines = selected.map(
        (row) => `  - ${row.name}: Specification ${row.spec || "—"}; Result ${row.result || "—"}; Verdict ${VERDICT_EN[row.verdict]}`,
      );
      return `Source "${check.source}": ${check.oos} OOS, ${check.near} Near-Limit, ${check.pass} Pass, ${check.unparseable} Unparseable.\n${lines.join("\n")}${omitted ? `\n${omitted} rows omitted from this prompt only; the deterministic table includes all parsed rows. State this limitation and refer the user to the table.` : ""}`;
    })
    .join("\n\n");
  return `PharmaVault CoA check — these verdicts were computed by PharmaVault from the certificate or pasted table. They are authoritative: quote every listed OOS and Near-Limit row, do not change a verdict, and do not invent a limit that is not in this block. Near-Limit is a heuristic indicating proximity to a numeric limit (10% of the range width for two-sided ranges or 10% of the absolute limit for a one-sided range); it is not itself an OOS and is not evidence of statistical OOT, which requires historical trend data. Unparseable means that compliance cannot be established from the available expression, measurement, and compatible units/basis. Never treat these rows as Pass; this screening is not a batch release decision.\n${body}`;
}
