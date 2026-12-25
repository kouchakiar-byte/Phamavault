import type { Chunk } from "./rank";

export type Draft = {
  kind: string;
  title: string;
  text: string;
  path: string;
  /** Page link when several drafts share one page but must stay distinct in retrieval. */
  href?: string;
  /** How many windows to keep when the text is long. */
  maxWindows?: number;
  sectionFa?: string;
  sectionEn?: string;
};

function splitWindow(text: string, size: number, maxWindows: number): string[] {
  const clean = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  if (clean.length <= size) return [clean];
  const parts: string[] = [];
  let i = 0;
  while (i < clean.length && parts.length < maxWindows) {
    let end = Math.min(clean.length, i + size);
    if (end < clean.length) {
      const nl = clean.lastIndexOf("\n", end);
      if (nl > i + size * 0.5) end = nl;
    }
    const piece = clean.slice(i, end).trim();
    if (piece) parts.push(piece);
    if (end >= clean.length) break;
    i = end;
  }
  return parts;
}

/** Splits long passages so retrieval can land inside a SOP or a supplier list. */
export function windowChunks(drafts: Draft[], size = 1500): Chunk[] {
  const out: Chunk[] = [];
  let n = 0;
  for (const draft of drafts) {
    const parts = splitWindow(draft.text, size, draft.maxWindows ?? 4);
    for (const text of parts) {
      out.push({
        id: `${draft.kind}:${n++}`,
        kind: draft.kind,
        title: draft.title,
        text,
        path: draft.path,
        href: draft.href,
        sectionFa: draft.sectionFa,
        sectionEn: draft.sectionEn,
      });
    }
  }
  return out;
}
