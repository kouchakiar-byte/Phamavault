import { freeHandbooks } from "@/content/free-handbooks";
import { questions } from "@/content/questions";
import { excipients, generalChapterSheets, generalChapters, handbooks, rawMaterials, regulatory, sops, type SheetBlock } from "@/data";
import { sopFull } from "@/data/sop-extended";
import suppliersJson from "@/data/suppliers.json";
import { chapterSlug } from "@/lib/chapter-slug";
import { excipientSlug } from "@/lib/excipient-slug";
import { handbookAnchor } from "@/lib/handbook-anchor";
import { windowChunks, type Draft } from "./chunks";
import { buildIndex, searchIndex, type Chunk, type Index, type Ranked } from "./rank";

type SupplierRow = { n?: string; e?: string; city?: string; prov?: string; p?: string[] };

const g = globalThis as unknown as { pvAiIndex?: Index };

function sheetText(blocks: SheetBlock[]): string {
  return blocks
    .map((block) => {
      const rows = block.table ? [block.table.head.join(" | "), ...block.table.rows.map((row) => row.join(" | "))] : [];
      return [block.h, block.p, block.note, ...(block.ul ?? []), ...rows].filter(Boolean).join("\n");
    })
    .filter(Boolean)
    .join("\n");
}

function sopBody(code: string, short: { purpose: string; scope: string; responsibilities: string; procedure: string[]; records: string; references: string } | null): string {
  const full = sopFull[code];
  if (full) {
    return [
      full.purpose,
      full.scope,
      ...full.responsibilities.map((row) => `${row.role}: ${row.duty}`),
      ...full.definitions.map((row) => `${row.term}: ${row.def}`),
      ...full.procedure.flatMap((part) => [part.title, ...part.steps]),
      ...full.acceptance,
      ...full.calculations.flatMap((row) => [row.name, row.formula, row.note]),
      ...full.references,
    ]
      .filter(Boolean)
      .join("\n");
  }
  if (!short) return "";
  return [short.purpose, short.scope, short.responsibilities, ...short.procedure, short.records, short.references].filter(Boolean).join("\n");
}

function siteDrafts(): Draft[] {
  const drafts: Draft[] = [];

  for (const handbook of handbooks) {
    const path = `handbooks#${handbookAnchor(handbook)}`;
    for (const topic of handbook.topics) {
      drafts.push({
        kind: "handbook",
        title: `${handbook.title.fa} — ${topic.title.fa}`,
        path,
        maxWindows: 2,
        text: [topic.summary.fa, topic.summary.en, ...topic.points.map((point) => point.fa), topic.refs.join(", ")].join("\n"),
      });
    }
  }

  for (const sop of sops.items) {
    const text = sopBody(sop.code, sop.text);
    if (!text) continue;
    drafts.push({
      kind: "sop",
      title: `${sop.code} ${sop.title.fa}`,
      path: `qa/${sop.code.toLowerCase()}`,
      maxWindows: 3,
      text: [sop.title.en, sop.covers.fa, text].join("\n"),
    });
  }

  for (const company of (suppliersJson as { companies?: SupplierRow[] }).companies ?? []) {
    const products = (company.p ?? [])
      .map((row) => row.split("|").map((part) => part.trim()).filter(Boolean).join(" | "))
      .filter(Boolean)
      .join("\n");
    if (!company.n && !company.e) continue;
    drafts.push({
      kind: "supplier",
      title: company.e || company.n || "",
      path: `suppliers?q=${encodeURIComponent(company.e || company.n || "")}`,
      maxWindows: 3,
      text: [company.n, company.e, [company.city, company.prov].filter(Boolean).join(" "), products].filter(Boolean).join("\n"),
    });
  }

  for (const item of excipients.items) {
    const fn = item.functions.map((code) => excipients.functions[code]?.en ?? code).join(", ");
    const forms = item.forms.map((code) => excipients.forms[code]?.en ?? code).join(", ");
    drafts.push({
      kind: "excipient",
      title: item.name,
      path: `excipients/${excipientSlug(item.name)}`,
      maxWindows: 1,
      text: [`CAS ${item.cas}`, `Functions: ${fn}`, `Use level: ${item.useLevel}`, `Forms: ${forms}`, item.synonyms].join("\n"),
    });
  }

  for (const item of rawMaterials.items) {
    const group = rawMaterials.groups[item.group];
    drafts.push({
      kind: "material",
      title: item.name,
      path: `search?q=${encodeURIComponent(item.name)}`,
      maxWindows: 1,
      text: [item.cas && `CAS ${item.cas}`, item.formula, item.mw && `MW ${item.mw}`, group?.en, group?.fa, item.note.en, item.note.fa, item.synonyms].filter(Boolean).join("\n"),
    });
  }

  for (const chapter of generalChapters.items) {
    const path = `references/general-chapters/${chapterSlug(chapter.ph, chapter.code)}`;
    const key = `${chapter.ph} ${chapter.code}`;
    const sheet = generalChapterSheets[key];
    const sheetBody = sheet && "blocks" in sheet ? sheetText(sheet.blocks) : "";
    drafts.push({
      kind: "chapter",
      title: `${chapter.ph} ${chapter.code} ${chapter.fa}`,
      path,
      maxWindows: sheetBody ? 3 : 1,
      text: [chapter.en, chapter.s.en, chapter.s.fa, sheetBody].filter(Boolean).join("\n"),
    });
  }

  for (const item of regulatory.ich) {
    drafts.push({ kind: "regulatory", title: `${item.code} ${item.en}`, path: "regulatory", maxWindows: 1, text: `${item.code}\n${item.en}\n${item.fa}` });
  }
  const walk = (items: { code: string; en: string; fa: string; sub?: { code: string; en: string; fa: string }[] }[]) => {
    for (const item of items) {
      drafts.push({ kind: "regulatory", title: `${item.code} ${item.en}`, path: "regulatory", maxWindows: 1, text: `${item.code}\n${item.en}\n${item.fa}` });
      if (item.sub) walk(item.sub);
    }
  };
  for (const ctdModule of regulatory.ctd) walk(ctdModule.items);

  for (const question of questions) {
    drafts.push({
      kind: "question",
      title: question.q.fa,
      path: `questions/${question.slug}`,
      maxWindows: 1,
      text: [question.q.en, question.q.fa, question.short.en, question.short.fa, ...question.points.map((point) => point.fa), question.refs.join(", ")].join("\n"),
    });
  }

  for (const handbook of freeHandbooks) {
    drafts.push({
      kind: "free-handbook",
      title: handbook.title.fa,
      path: `free-handbooks/${handbook.slug}`,
      maxWindows: 1,
      text: [handbook.title.en, handbook.subtitle.fa, handbook.subtitle.en, ...handbook.chapters.map((chapter) => chapter.fa)].join("\n"),
    });
  }

  return drafts;
}

export function siteIndex(): Index {
  g.pvAiIndex ??= buildIndex(windowChunks(siteDrafts()));
  return g.pvAiIndex;
}

export function retrieve(query: string, limit = 8): Ranked[] {
  return searchIndex(siteIndex(), query, limit);
}

export function dedupeSources(hits: Ranked[], limit = 4): Chunk[] {
  const seen = new Set<string>();
  const out: Chunk[] = [];
  for (const hit of hits) {
    if (seen.has(hit.chunk.path)) continue;
    seen.add(hit.chunk.path);
    out.push(hit.chunk);
    if (out.length >= limit) break;
  }
  return out;
}
