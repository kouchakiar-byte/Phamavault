import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Draft } from "./chunks";

/**
 * Pulls paragraph text out of a handbook chapter source (tools/handbooks).
 * Layout and figure markup are skipped. Missing files yield nothing.
 */

function cleanProse(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sentences from p(), headings and captions.
 * A template literal is scanned as code again wherever it interpolates, so the
 * paragraph inside `${p("...")}` is kept and the SVG markup is not.
 */
export function extractProse(source: string): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  const keep = (raw: string) => {
    if (/stroke=|<\/?(?:path|svg|line|rect|circle)\b/i.test(raw)) return;
    const clean = cleanProse(raw);
    if (clean.length < 70) return;
    if (!/[\u0600-\u06FFa-zA-Z]{3}/.test(clean)) return;
    const key = clean.slice(0, 96);
    if (seen.has(key)) return;
    seen.add(key);
    parts.push(clean);
  };

  const scan = (start: number, stopBrace: boolean): number => {
    let i = start;
    let depth = 0;
    while (i < source.length) {
      const ch = source[i];
      if (stopBrace && ch === "{") {
        depth += 1;
        i += 1;
        continue;
      }
      if (stopBrace && ch === "}") {
        if (depth === 0) return i + 1;
        depth -= 1;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        const quote = ch;
        let buf = "";
        i += 1;
        while (i < source.length) {
          const next = source[i];
          if (quote === "`" && next === "$" && source[i + 1] === "{") {
            i = scan(i + 2, true);
            buf += " ";
            continue;
          }
          if (next === "\\" && i + 1 < source.length) {
            buf += source[i + 1];
            i += 2;
            continue;
          }
          if (next === quote) {
            i += 1;
            break;
          }
          buf += next;
          i += 1;
        }
        keep(buf);
        continue;
      }
      i += 1;
    }
    return i;
  };

  scan(0, false);
  return parts.join("\n");
}

export function chapterTitle(source: string): { fa: string; en: string } | null {
  const call = source.match(/chapter\(\s*"([^"]*)"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"/);
  if (call) return { fa: call[2], en: call[3] };
  // tablet-defects chapters call defectChapter({ title, en }) instead of chapter("…").
  const title = source.match(/\btitle:\s*"([^"]*)"/);
  const en = source.match(/\ben:\s*"([^"]*)"/);
  if (title && en) return { fa: title[1], en: en[1] };
  return null;
}

/** Chapter prose from tools/handbooks, when that directory is on disk. */
export function freeHandbookDrafts(root = join(process.cwd(), "tools/handbooks")): Draft[] {
  if (!existsSync(root)) return [];
  let dirs: string[] = [];
  try {
    dirs = readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
  const drafts: Draft[] = [];
  for (const dir of dirs) {
    const chapterDir = join(root, dir, "ch");
    if (!existsSync(chapterDir)) continue;
    let files: string[] = [];
    try {
      files = readdirSync(chapterDir)
        .filter((name) => /^ch\d+\.mjs$/.test(name))
        .sort();
    } catch {
      continue;
    }
    for (const file of files) {
      let source = "";
      try {
        source = readFileSync(join(chapterDir, file), "utf8");
      } catch {
        continue;
      }
      const text = extractProse(source).slice(0, 9000);
      if (text.length < 80) continue;
      const title = chapterTitle(source);
      const id = file.replace(/\.mjs$/, "");
      drafts.push({
        kind: "free-handbook",
        title: title ? `${title.fa} — ${title.en}` : `${dir} ${id}`,
        path: `free-handbooks/${dir}#${id}`,
        href: `free-handbooks/${dir}`,
        maxWindows: 3,
        text,
      });
    }
  }
  return drafts;
}
