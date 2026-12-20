import { inflateRawSync, inflateSync } from "node:zlib";
import { readCsv, readDocx, readXlsx, unzip, type Table } from "./documents.ts";
import type { Attachment, AttachmentMime } from "./types";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_BASE64 = 5_800_000;

export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const MIME_OK = new Set<AttachmentMime>([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  DOCX_MIME,
  XLSX_MIME,
  "text/csv",
]);

/** A .docx and a .xlsx are both zip packages: the member names tell them apart. */
function sniffZip(bytes: Uint8Array): AttachmentMime | null {
  const names = unzip(bytes).map((entry) => entry.name);
  if (names.includes("word/document.xml")) return DOCX_MIME;
  if (names.includes("xl/workbook.xml")) return XLSX_MIME;
  return null;
}

/** Text that decodes as UTF-8 without control characters and has separators on its first line. */
function sniffCsv(bytes: Uint8Array): AttachmentMime | null {
  const head = Buffer.from(bytes.subarray(0, 4096)).toString("utf8");
  if (head.includes("�") || /[\u0000-\u0008\u000e-\u001f]/.test(head)) return null;
  const firstLine = head.split(/\r?\n/)[0] ?? "";
  return /[,;\t]/.test(firstLine) ? "text/csv" : null;
}

function sniff(bytes: Uint8Array): AttachmentMime | null {
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return "application/pdf";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return "image/gif";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  // PK\003\004: a zip, so a Word or Excel package.
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return sniffZip(bytes);
  return sniffCsv(bytes);
}

function sanitizeName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const clean = base.replace(/[^\w.\- ()\u0600-\u06FF]+/g, "_").slice(0, 80);
  return clean || "file";
}

export function decodeAttachment(input: { name?: unknown; mime?: unknown; data?: unknown }): { ok: true; file: Attachment } | { ok: false } {
  if (typeof input.data !== "string" || input.data.length === 0 || input.data.length > MAX_BASE64) return { ok: false };
  const bytes = Buffer.from(input.data, "base64");
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return { ok: false };
  const kind = sniff(bytes);
  if (!kind || !MIME_OK.has(kind)) return { ok: false };
  const claimed = typeof input.mime === "string" ? input.mime.toLowerCase().split(";")[0].trim() : "";
  const sameEnough =
    !claimed ||
    claimed === kind ||
    (kind === "image/jpeg" && claimed === "image/jpg") ||
    // Browsers label a CSV in several ways, and some send no useful type for Office files.
    (kind === "text/csv" && /^(text\/(csv|plain|tab-separated-values)|application\/(csv|vnd\.ms-excel))$/.test(claimed)) ||
    (kind === DOCX_MIME && /^application\/(msword|octet-stream|zip)$/.test(claimed)) ||
    (kind === XLSX_MIME && /^application\/(vnd\.ms-excel|octet-stream|zip)$/.test(claimed));
  if (!sameEnough) return { ok: false };
  const name = sanitizeName(typeof input.name === "string" ? input.name : "file");
  return { ok: true, file: { name, mime: kind, bytes } };
}

function decodePdfString(body: string): string {
  const unescaped = body
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/\\([0-7]{1,3})/g, (_, oct: string) => String.fromCharCode(parseInt(oct, 8)));
  if (unescaped.length >= 2 && unescaped.charCodeAt(0) === 0xfe && unescaped.charCodeAt(1) === 0xff) {
    const buf = Buffer.from(unescaped.slice(2), "latin1");
    const swapped = Buffer.alloc(buf.length - (buf.length % 2));
    for (let i = 0; i + 1 < buf.length; i += 2) {
      swapped[i] = buf[i + 1];
      swapped[i + 1] = buf[i];
    }
    return swapped.toString("utf16le").replace(/\u0000/g, "");
  }
  return unescaped;
}

function stringsFromContent(content: string): string {
  const out: string[] = [];
  for (const match of content.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) out.push(decodePdfString(match[1] ?? ""));
  for (const match of content.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    for (const piece of match[1].matchAll(/\(((?:\\.|[^\\)])*)\)/g)) out.push(decodePdfString(piece[1] ?? ""));
  }
  return out.join(" ");
}

/** Best-effort text from a PDF. Scanned pages return little or nothing; Model 2 can still see the file. */
export function extractPdfText(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes).toString("latin1");
  const parts: string[] = [];
  const re = /stream\r?\n([\s\S]*?)endstream/g;
  for (const match of raw.matchAll(re)) {
    let data = Buffer.from(match[1] ?? "", "latin1");
    const dictStart = raw.lastIndexOf("<<", match.index);
    const dict = dictStart >= 0 ? raw.slice(dictStart, match.index) : "";
    if (/FlateDecode/.test(dict)) {
      try {
        data = inflateSync(data);
      } catch {
        try {
          data = inflateRawSync(data);
        } catch {
          continue;
        }
      }
    }
    parts.push(stringsFromContent(data.toString("latin1")));
  }
  if (!parts.join("").trim()) parts.push(stringsFromContent(raw));
  return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, 12_000);
}

export function dataUrl(file: Attachment): string {
  return `data:${file.mime};base64,${Buffer.from(file.bytes).toString("base64")}`;
}

/** Text placed in the prompt so a model that cannot read files still sees the file's words. */
export function attachmentNote(file: Attachment): string {
  if (file.mime === "application/pdf") {
    const text = extractPdfText(file.bytes);
    return text ? `PDF ${file.name}:\n${text}` : `PDF ${file.name}: no extractable text.`;
  }
  if (file.mime === DOCX_MIME) {
    const { text } = readDocx(file.bytes);
    return text ? `Word document ${file.name}:\n${text}` : `Word document ${file.name}: no readable text.`;
  }
  if (file.mime === XLSX_MIME) {
    const { text } = readXlsx(file.bytes);
    return text ? `Excel workbook ${file.name}:\n${text}` : `Excel workbook ${file.name}: no readable cells.`;
  }
  if (file.mime === "text/csv") {
    const { text } = readCsv(file.bytes, file.name);
    return text ? `CSV ${file.name}:\n${text}` : `CSV ${file.name}: no readable rows.`;
  }
  return `Image ${file.name} (${file.mime}).`;
}

/** The rows of every attached spreadsheet or CSV, for the analysis engine. */
export function attachmentTables(files: Attachment[]): Table[] {
  return files.flatMap((file) => {
    if (file.mime === XLSX_MIME) return readXlsx(file.bytes).tables;
    if (file.mime === "text/csv") return readCsv(file.bytes, file.name).tables;
    return [];
  });
}

/** Only images and PDFs can be sent to a model as bytes; the rest go as the text above. */
export const isVisualFile = (file: Attachment) => file.mime === "application/pdf" || file.mime.startsWith("image/");
