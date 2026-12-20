import { inflateRawSync } from "node:zlib";

/*
 * Readers for the office formats a pharmaceutical professional actually sends:
 * Word (.docx), Excel (.xlsx) and CSV. Each returns plain text, and a spreadsheet
 * or CSV also returns its rows so the analysis engine can work on the numbers.
 * Everything is parsed here; no library is used.
 */

export type Table = { name: string; head: string[]; rows: string[][] };
export type DocumentRead = { text: string; tables: Table[] };

const MAX_TEXT = 20_000;
const MAX_ROWS = 2_000;
const MAX_COLS = 60;

// ---------- zip (the office formats are zip packages) ----------

type ZipEntry = { name: string; data: Uint8Array };

/** Entries of a zip, read from the central directory. Stored and deflated members are supported. */
export function unzip(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory: scan back from the end for its signature.
  let end = -1;
  for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 66_000; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) return [];
  const count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const out: ZipEntry[] = [];
  for (let n = 0; n < count && offset + 46 <= bytes.length; n++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = Buffer.from(bytes.subarray(offset + 46, offset + 46 + nameLength)).toString("utf8");
    offset += 46 + nameLength + extraLength + commentLength;
    if (localOffset + 30 > bytes.length) continue;
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const raw = bytes.subarray(start, start + compressedSize);
    if (method === 0) out.push({ name, data: raw });
    else if (method === 8) {
      try {
        out.push({ name, data: inflateRawSync(Buffer.from(raw)) });
      } catch {
        // A member that will not inflate is skipped; the rest of the package still reads.
      }
    }
  }
  return out;
}

const xml = (entries: ZipEntry[], name: string): string | null => {
  const entry = entries.find((e) => e.name === name);
  return entry ? Buffer.from(entry.data).toString("utf8") : null;
};

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");

// ---------- Word ----------

/** Paragraph and table text of a .docx, in document order. */
export function readDocx(bytes: Uint8Array): DocumentRead {
  const entries = unzip(bytes);
  const body = xml(entries, "word/document.xml");
  if (!body) return { text: "", tables: [] };
  const lines: string[] = [];
  for (const block of body.matchAll(/<w:(p|tr)\b[^>]*>([\s\S]*?)<\/w:\1>/g)) {
    const kind = block[1];
    const runs = [...block[2].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((m) => unescapeXml(m[1]));
    if (!runs.length) continue;
    // A table row keeps its cells apart, so a specification table stays readable.
    lines.push(kind === "tr" ? runs.join(" | ") : runs.join(""));
  }
  return { text: lines.join("\n").replace(/[ \t]+/g, " ").trim().slice(0, MAX_TEXT), tables: [] };
}

// ---------- Excel ----------

/** 0 → A, 26 → AA: the column index of a cell reference such as "BC12". */
function columnIndex(ref: string): number {
  const letters = /^([A-Z]+)/.exec(ref)?.[1] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Sheets of an .xlsx as rows of text. Formulas are read as their last cached value. */
export function readXlsx(bytes: Uint8Array): DocumentRead {
  const entries = unzip(bytes);
  const sharedXml = xml(entries, "xl/sharedStrings.xml") ?? "";
  const shared = [...sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    [...m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => unescapeXml(t[1])).join(""),
  );
  const workbook = xml(entries, "xl/workbook.xml") ?? "";
  const names = [...workbook.matchAll(/<sheet\b[^>]*name="([^"]*)"/g)].map((m) => unescapeXml(m[1]));
  const sheetEntries = entries
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name))
    .sort((a, b) => Number(/(\d+)/.exec(a.name)?.[1] ?? 0) - Number(/(\d+)/.exec(b.name)?.[1] ?? 0));

  const tables: Table[] = [];
  const text: string[] = [];
  sheetEntries.forEach((entry, index) => {
    const sheet = Buffer.from(entry.data).toString("utf8");
    const grid: string[][] = [];
    for (const row of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells: string[] = [];
      for (const cell of row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const attrs = cell[1];
        const at = columnIndex(/r="([A-Z]+\d+)"/.exec(attrs)?.[1] ?? "A1");
        const type = /t="([^"]*)"/.exec(attrs)?.[1] ?? "n";
        let value = "";
        if (type === "inlineStr") {
          value = [...cell[2].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => unescapeXml(t[1])).join("");
        } else {
          const raw = /<v>([\s\S]*?)<\/v>/.exec(cell[2])?.[1] ?? "";
          value = type === "s" ? (shared[Number(raw)] ?? "") : unescapeXml(raw);
        }
        if (at < MAX_COLS) cells[at] = value;
      }
      if (cells.length) grid.push(Array.from({ length: cells.length }, (_, i) => cells[i] ?? ""));
      if (grid.length >= MAX_ROWS) break;
    }
    const used = grid.filter((row) => row.some((cell) => cell !== ""));
    if (!used.length) return;
    const name = names[index] ?? `Sheet${index + 1}`;
    const [head, ...rest] = used;
    tables.push({ name, head, rows: rest });
    text.push(`Sheet ${name}:\n${used.slice(0, 60).map((row) => row.join(" | ")).join("\n")}`);
  });
  return { text: text.join("\n\n").slice(0, MAX_TEXT), tables };
}

// ---------- CSV ----------

/** Rows of a CSV or TSV, honouring quoted fields. The separator is detected from the first line. */
export function parseCsv(content: string): string[][] {
  const text = content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const firstLine = text.slice(0, text.indexOf("\n") + 1 || undefined);
  const counts: [string, number][] = [
    [",", (firstLine.match(/,/g) ?? []).length],
    [";", (firstLine.match(/;/g) ?? []).length],
    ["\t", (firstLine.match(/\t/g) ?? []).length],
  ];
  const sep = counts.sort((a, b) => b[1] - a[1])[0][1] ? counts[0][0] : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row.slice(0, MAX_COLS));
      row = [];
      field = "";
      if (rows.length >= MAX_ROWS) return rows;
    } else field += ch;
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== "")) rows.push(row.slice(0, MAX_COLS));
  return rows;
}

export function readCsv(bytes: Uint8Array, name: string): DocumentRead {
  const rows = parseCsv(Buffer.from(bytes).toString("utf8"));
  if (!rows.length) return { text: "", tables: [] };
  const [head, ...rest] = rows;
  return {
    text: rows.slice(0, 60).map((row) => row.join(" | ")).join("\n").slice(0, MAX_TEXT),
    tables: [{ name, head, rows: rest }],
  };
}
