import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { zip } from "../docx.ts";
import { parseCsv, readCsv, readDocx, readXlsx } from "./documents.ts";

const enc = new TextEncoder();

/** A minimal Excel package: a workbook, one sheet and a shared-strings table. */
function xlsxBook(sheetName: string, rows: (string | number)[][]): Uint8Array {
  const strings: string[] = [];
  const indexOf = (text: string) => {
    const at = strings.indexOf(text);
    return at >= 0 ? at : strings.push(text) - 1;
  };
  const letter = (i: number) => String.fromCharCode(65 + i);
  const body = rows
    .map((row, r) => {
      const cells = row
        .map((value, c) => {
          const ref = `${letter(c)}${r + 1}`;
          return typeof value === "number"
            ? `<c r="${ref}"><v>${value}</v></c>`
            : `<c r="${ref}" t="s"><v>${indexOf(value)}</v></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  const sheet = `<?xml version="1.0"?><worksheet><sheetData>${body}</sheetData></worksheet>`;
  const shared = `<?xml version="1.0"?><sst>${strings.map((s) => `<si><t>${s}</t></si>`).join("")}</sst>`;
  return zip([
    { name: "[Content_Types].xml", data: enc.encode("<Types/>") },
    { name: "xl/workbook.xml", data: enc.encode(`<?xml version="1.0"?><workbook><sheets><sheet name="${sheetName}" sheetId="1"/></sheets></workbook>`) },
    { name: "xl/sharedStrings.xml", data: enc.encode(shared) },
    { name: "xl/worksheets/sheet1.xml", data: enc.encode(sheet) },
  ]);
}

/** A minimal Word package: only the part the reader looks at. */
function docx(bodyXml: string): Uint8Array {
  return zip([
    { name: "[Content_Types].xml", data: enc.encode("<Types/>") },
    { name: "word/document.xml", data: enc.encode(`<?xml version="1.0"?><w:document><w:body>${bodyXml}</w:body></w:document>`) },
  ]);
}

const para = (text: string) => `<w:p><w:r><w:t>${text}</w:t></w:r></w:p>`;

describe("office documents", () => {
  it("reads paragraphs from a Word file", () => {
    const { text } = readDocx(docx(`${para("Assay specification")}${para("95.0 to 105.0 percent")}`));
    assert.match(text, /Assay specification/);
    assert.match(text, /95\.0 to 105\.0/);
  });

  it("keeps the cells of a Word table apart", () => {
    const row = `<w:tr><w:tc><w:p><w:r><w:t>Water</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>NMT 0.5%</w:t></w:r></w:p></w:tc></w:tr>`;
    const { text } = readDocx(docx(row));
    assert.match(text, /Water \| NMT 0\.5%/);
  });

  it("reads an Excel workbook as rows, including numbers and shared strings", () => {
    const book = xlsxBook("Assay", [["Batch", "Result"], ["B-01", 99.4], ["B-02", 100.6]]);
    const { text, tables } = readXlsx(book);
    assert.equal(tables.length, 1);
    assert.deepEqual(tables[0].head, ["Batch", "Result"]);
    assert.deepEqual(tables[0].rows, [["B-01", "99.4"], ["B-02", "100.6"]]);
    assert.match(text, /Sheet Assay/);
  });

  it("returns nothing for a package that is not a document", () => {
    assert.deepEqual(readDocx(zip([{ name: "other.txt", data: enc.encode("x") }])), { text: "", tables: [] });
  });

  it("splits CSV fields, including quoted ones", () => {
    const rows = parseCsv('Batch,Result,Note\nB-01,99.4,"ok, released"\nB-02,100.6,ok\n');
    assert.deepEqual(rows[0], ["Batch", "Result", "Note"]);
    assert.deepEqual(rows[1], ["B-01", "99.4", "ok, released"]);
    assert.equal(rows.length, 3);
  });

  it("detects a semicolon separator", () => {
    assert.deepEqual(parseCsv("a;b;c\n1;2;3")[1], ["1", "2", "3"]);
  });

  it("reads a CSV attachment as one table", () => {
    const { tables } = readCsv(enc.encode("Batch,Result\nB-01,99.4\nB-02,100.6\n"), "results.csv");
    assert.equal(tables[0].name, "results.csv");
    assert.deepEqual(tables[0].rows, [["B-01", "99.4"], ["B-02", "100.6"]]);
  });
});
