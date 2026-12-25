import { buildDocx, type DocBlock } from "@/lib/docx";
import { xlsx, type XSheet } from "@/lib/xlsx";
import { parseMarkdown } from "./markdown.ts";
import type { TableStats } from "./analyse.ts";
import type { AnswerFile, FormulaCard, SourceHit } from "./types.ts";

/*
 * An answer as a file. The Word document follows the answer's own structure
 * (headings, paragraphs, lists and tables) and ends with the cited sources; the
 * workbook carries every table in the answer plus the computed statistics, so the
 * figures can be worked with instead of copied by hand.
 */

const STRIP = /\*\*([^*]+)\*\*|`([^`]+)`/g;
const plain = (text: string) => text.replace(STRIP, (_, bold: string, code: string) => bold ?? code).trim();

const toBase64 = (bytes: Uint8Array | ArrayBuffer) => Buffer.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).toString("base64");

const stamp = () => new Date().toISOString().slice(0, 10);

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export type ExportCopy = {
  /** "PharmaVault AI" and the heading above the question. */
  brand: string;
  question: string;
  answer: string;
  sources: string;
  disclaimer: string;
  statistics: string;
  column: string;
  metric: string;
  value: string;
};

/** The answer as a .docx: the question, the answer's blocks, the sources and the disclaimer. */
export async function answerDocx(input: {
  locale: "fa" | "en";
  question: string;
  answer: string;
  sources: SourceHit[];
  origin: string;
  copy: ExportCopy;
  formula?: FormulaCard | null;
}): Promise<AnswerFile> {
  const { copy } = input;
  const blocks: DocBlock[] = [{ kind: "para", label: copy.question, text: plain(input.question).slice(0, 2000) }];
  if (input.formula?.rows.length) {
    blocks.push({ kind: "heading", text: input.formula.source === "engine" ? (input.locale === "fa" ? "فرمول شروع" : "Starting formula") : input.locale === "fa" ? "الگوی فرمولاسیون" : "Formulation template" });
    blocks.push({ kind: "para", text: plain(input.formula.sourceNote) });
    for (const row of input.formula.inputs) blocks.push({ kind: "para", label: row.label, text: row.value });
    blocks.push({ kind: "table", columns: input.formula.columns, rows: input.formula.rows });
  }
  for (const block of parseMarkdown(input.answer)) {
    if (block.kind === "h") blocks.push({ kind: "heading", text: plain(block.text) });
    else if (block.kind === "p") blocks.push({ kind: "para", text: plain(block.text) });
    else if (block.kind === "ul" || block.kind === "ol") {
      block.items.forEach((item, i) => blocks.push({ kind: "para", text: `${block.kind === "ol" ? `${i + 1}.` : "•"} ${plain(item)}` }));
    } else if (block.kind === "table") {
      blocks.push({ kind: "table", columns: block.header.map(plain), rows: block.rows.map((row) => row.map(plain)) });
    }
  }
  if (input.sources.length) {
    blocks.push({ kind: "heading", text: copy.sources });
    for (const source of input.sources) {
      blocks.push({ kind: "para", text: `[${source.n}] ${source.title} — ${input.origin}${source.href}` });
    }
  }
  blocks.push({ kind: "para", boxed: true, text: copy.disclaimer });
  const doc = buildDocx({
    rtl: input.locale === "fa",
    header: { company: copy.brand, title: copy.answer, meta: [[stamp(), ""]] },
    blocks,
  });
  return { name: `pharmavault-ai-${stamp()}.docx`, mime: DOCX_MIME, data: toBase64(await doc.arrayBuffer()) };
}

const round = (n: number) => {
  const abs = Math.abs(n);
  return Number(n.toFixed(abs >= 100 ? 2 : abs >= 1 ? 3 : 4));
};

/** The answer's tables and the computed statistics as an .xlsx. Null when there is nothing tabular. */
export function answerXlsx(input: { locale: "fa" | "en"; answer: string; stats: TableStats[]; copy: ExportCopy; formula?: FormulaCard | null }): AnswerFile | null {
  const rtl = input.locale === "fa";
  const sheets: XSheet[] = [];
  if (input.formula?.rows.length) {
    sheets.push({
      name: (input.locale === "fa" ? "فرمول" : "Formula").slice(0, 31),
      head: input.formula.columns,
      rows: input.formula.rows,
      rtl,
    });
  }
  parseMarkdown(input.answer).forEach((block, i) => {
    if (block.kind !== "table" || !block.header.length) return;
    sheets.push({ name: `${input.copy.answer} ${i + 1}`.slice(0, 31), head: block.header.map(plain), rows: block.rows.map((row) => row.map(plain)), rtl });
  });
  for (const table of input.stats) {
    const rows = table.columns.flatMap((c) => {
      const pairs: [string, number | string][] = [
        ["n", c.n],
        ["Mean", round(c.mean)],
        ["SD", round(c.sd)],
        ["RSD %", round(c.rsd)],
        ["Min", round(c.min)],
        ["Max", round(c.max)],
        ["Median", round(c.median)],
      ];
      if (c.slope != null) pairs.push(["Trend (slope/row)", round(c.slope)]);
      if (c.outOfSpec != null) pairs.push(["Out of specification", c.outOfSpec]);
      if (c.cp != null) pairs.push(["Cp", round(c.cp)]);
      if (c.cpk != null) pairs.push(["Cpk", round(c.cpk)]);
      return pairs.map(([metric, value]) => [c.name, metric, value]);
    });
    if (rows.length) {
      sheets.push({
        name: `${input.copy.statistics} ${table.name}`.slice(0, 31),
        head: [input.copy.column, input.copy.metric, input.copy.value],
        rows,
        rtl,
      });
    }
  }
  if (!sheets.length) return null;
  return { name: `pharmavault-ai-${stamp()}.xlsx`, mime: XLSX_MIME, data: toBase64(xlsx(sheets, { title: input.copy.answer, author: input.copy.brand })) };
}
