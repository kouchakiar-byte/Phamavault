import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { describe, it } from "node:test";
import { decodeAttachment, extractPdfText } from "./files.ts";

function pdfWithStream(stream: Buffer, filter: string): Buffer {
  const dict = `4 0 obj << /Length ${stream.length}${filter} >> stream\n`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /Contents 4 0 R >> endobj\n",
    `${dict}${stream.toString("latin1")}\nendstream endobj\n`,
  ];
  let body = "%PDF-1.4\n";
  for (const obj of objects) body += obj;
  return Buffer.from(body, "latin1");
}

describe("file checks", () => {
  it("reads text from an uncompressed PDF", () => {
    const bytes = pdfWithStream(Buffer.from("BT (Assay 99) Tj ET", "latin1"), "");
    assert.match(extractPdfText(bytes), /Assay 99/);
  });

  it("reads text from a compressed PDF stream", () => {
    const bytes = pdfWithStream(deflateSync(Buffer.from("BT (HPLC column) Tj ET", "latin1")), " /Filter /FlateDecode");
    assert.match(extractPdfText(bytes), /HPLC column/);
  });

  it("accepts a real PNG and rejects a renamed text file", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const ok = decodeAttachment({ name: "coa.png", mime: "image/png", data: png.toString("base64") });
    assert.equal(ok.ok, true);
    const bad = decodeAttachment({ name: "coa.png", mime: "image/png", data: Buffer.from("not a png").toString("base64") });
    assert.equal(bad.ok, false);
  });

  it("rejects an oversized payload before decoding a huge string", () => {
    assert.equal(decodeAttachment({ name: "a.pdf", mime: "application/pdf", data: "A".repeat(5_800_001) }).ok, false);
  });
});
