/** Blocks the chat can render. The model text is never inserted as HTML. */

export type MdBlock =
  | { kind: "h"; level: 2 | 3; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "table"; header: string[]; rows: string[][] };

const HEADING = /^(#{1,3})\s+(\S.*)$/;
const UL = /^[-*•]\s+(\S.*)$/;
const OL = /^\d+[.)]\s+(\S.*)$/;
const SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function splitRow(line: string): string[] {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|")) text = text.slice(0, -1);
  return text.split("|").map((cell) => cell.trim());
}

function isTableStart(lines: string[], index: number): boolean {
  const line = lines[index] ?? "";
  const next = lines[index + 1] ?? "";
  return line.includes("|") && SEPARATOR.test(next);
}

/** Turns a model answer into headings, lists, tables and paragraphs. */
export function parseMarkdown(raw: string): MdBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: MdBlock[] = [];
  let i = 0;
  const paragraph: string[] = [];
  const flush = () => {
    const text = paragraph.join("\n").trim();
    paragraph.length = 0;
    if (text) blocks.push({ kind: "p", text });
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      flush();
      i += 1;
      continue;
    }
    const heading = line.match(HEADING);
    if (heading) {
      flush();
      blocks.push({ kind: "h", level: heading[1].length === 1 ? 2 : 3, text: heading[2].trim() });
      i += 1;
      continue;
    }
    if (isTableStart(lines, i)) {
      flush();
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      blocks.push({ kind: "table", header, rows });
      continue;
    }
    const ul = line.match(UL);
    if (ul) {
      flush();
      const items: string[] = [];
      while (i < lines.length) {
        const item = lines[i].match(UL);
        if (!item) break;
        items.push(item[1].trim());
        i += 1;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }
    const ol = line.match(OL);
    if (ol) {
      flush();
      const items: string[] = [];
      while (i < lines.length) {
        const item = lines[i].match(OL);
        if (!item) break;
        items.push(item[1].trim());
        i += 1;
      }
      blocks.push({ kind: "ol", items });
      continue;
    }
    paragraph.push(line);
    i += 1;
  }
  flush();
  return blocks;
}
