import { advisorCatalogue } from "@/content/formulation-advisor";
import { freeHandbooks } from "@/content/free-handbooks";
import { questions } from "@/content/questions";
import { excipients, formulation, generalChapterSheets, generalChapters, handbooks, rawMaterials, regulatory, sops, type SheetBlock } from "@/data";
import { monographs, type Monograph } from "@/data/monographs";
import { sopFull } from "@/data/sop-extended";
import suppliersJson from "@/data/suppliers.json";
import { chapterSlug } from "@/lib/chapter-slug";
import { excipientSlug } from "@/lib/excipient-slug";
import { handbookAnchor, topicAnchor } from "@/lib/handbook-anchor";
import { freeHandbookDrafts } from "./handbook-prose.ts";
import { windowChunks, type Draft } from "./chunks.ts";
import { knowledgeCenterDrafts, orangeBookDraft } from "./knowledge-center.ts";
import { buildIndex, searchIndex, selectPassages, type Chunk, type Index, type Ranked } from "./rank.ts";
import { sectionOf } from "./sections.ts";
import { expandQuery } from "./synonyms.ts";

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
      ...(full.safety ?? []),
      ...(full.materials ?? []),
      ...full.procedure.flatMap((part) => [part.title, ...part.steps]),
      ...full.acceptance,
      ...full.calculations.flatMap((row) => [row.name, row.formula, row.note]),
      ...(full.deviations ?? []),
      ...(full.records ?? []),
      ...full.references,
    ]
      .filter(Boolean)
      .join("\n");
  }
  if (!short) return "";
  return [short.purpose, short.scope, short.responsibilities, ...short.procedure, short.records, short.references].filter(Boolean).join("\n");
}

function both(text: { en: string; fa: string } | undefined): string {
  if (!text) return "";
  return [text.en, text.fa].filter(Boolean).join("\n");
}

function monographBody(monograph: Monograph): string {
  const props = monograph.properties
    .slice(0, 8)
    .map((row) => `${row.k.en}: ${row.v.en}`)
    .join("\n");
  return [both(monograph.applications), both(monograph.description), props, both(monograph.stability), both(monograph.incompatibilities), both(monograph.regulatory), both(monograph.comments), monograph.refs.join(", ")]
    .filter(Boolean)
    .join("\n");
}

function siteDrafts(): Draft[] {
  const drafts: Draft[] = [];

  for (const handbook of handbooks) {
    const anchor = handbookAnchor(handbook);
    drafts.push({
      kind: "handbook",
      title: handbook.title.fa,
      path: `handbooks#${anchor}`,
      maxWindows: 2,
      text: [handbook.title.en, handbook.intro.en, handbook.intro.fa].join("\n"),
    });
    for (const topic of handbook.topics) {
      drafts.push({
        kind: "handbook",
        title: `${handbook.title.fa} — ${topic.title.fa}`,
        path: `handbooks#${topicAnchor(handbook, topic)}`,
        maxWindows: 5,
        text: [topic.title.en, topic.summary.fa, topic.summary.en, ...topic.points.flatMap((point) => [point.fa, point.en]), topic.refs.join(", ")].join("\n"),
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
      maxWindows: 8,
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
    const monograph = monographs[item.name];
    drafts.push({
      kind: "excipient",
      title: item.name,
      path: `excipients/${excipientSlug(item.name)}`,
      maxWindows: monograph ? 4 : 1,
      text: [`CAS ${item.cas}`, `Functions: ${fn}`, `Use level: ${item.useLevel}`, `Forms: ${forms}`, item.synonyms, monograph ? monographBody(monograph) : ""].filter(Boolean).join("\n"),
    });
  }

  for (const item of advisorCatalogue) {
    const roles = Object.entries(item.roles).map(([role, range]) => (range ? `${role}: ${range[0]}–${range[1]} % w/w, start ${range[2]} %` : `${role}: q.s.`));
    const flags = [
      item.reducing && "reducing sugar",
      item.peroxide && "may carry peroxide",
      item.anionic && "anionic",
      item.alkaline && "alkaline",
      item.hydrophobic && "hydrophobic",
      item.hygroscopic && "hygroscopic",
      item.wet && "holds free moisture",
      item.noDc && "not a direct-compression grade",
    ].filter(Boolean);
    const grades = item.grade ? Object.entries(item.grade).map(([route, grade]) => `${route}: ${grade}`).join(", ") : "";
    drafts.push({
      kind: "advisor",
      title: `${item.label} formulation range`,
      path: `formulation#catalogue-${item.key}`,
      href: `excipients/${excipientSlug(item.name)}`,
      maxWindows: 1,
      text: [item.name, ...(item.aka ?? []), "Advisor catalogue. Ranges are the monograph ranges used as a starting point on this site.", ...roles, flags.join("; "), grades && `Grades: ${grades}`]
        .filter(Boolean)
        .join("\n"),
    });
  }

  formulation.templates.forEach((template, index) => {
    const rows = template.rows.map((row) => {
      const role = formulation.functions[row.fn]?.en ?? row.fn;
      const pct = row.pct == null ? "q.s." : `${row.pct} % w/w`;
      return `${role}: ${row.material ?? "API"} — ${pct}`;
    });
    drafts.push({
      kind: "formula-template",
      title: template.name.en,
      path: `formulation#template-${index}`,
      href: "formulation",
      maxWindows: 1,
      text: [template.name.fa, template.name.en, "Site formulation template. These percentages are not a smart-formulation-engine result.", ...rows].join("\n"),
    });
  });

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
      maxWindows: sheetBody ? 4 : 1,
      text: [chapter.en, chapter.s.en, chapter.s.fa, sheetBody].filter(Boolean).join("\n"),
    });
  }

  for (const item of regulatory.ich) {
    drafts.push({ kind: "regulatory", title: `${item.code} ${item.en}`, path: "regulatory", maxWindows: 1, text: `${item.code}\n${item.en}\n${item.fa}\n${item.status.en}\n${item.summary.en}` });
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

  drafts.push(...freeHandbookDrafts());
  drafts.push(...knowledgeCenterDrafts());
  return drafts.map((item) => {
    if (item.sectionFa && item.sectionEn) return item;
    const section = sectionOf(item.kind);
    return { ...item, sectionFa: section.fa, sectionEn: section.en };
  });
}

export function siteIndex(): Index {
  g.pvAiIndex ??= buildIndex(windowChunks(siteDrafts()));
  return g.pvAiIndex;
}

/** How many lexical hits are considered before the final passage cut. */
export const CANDIDATE_LIMIT = 60;

export function retrieve(query: string, limit = 8): Ranked[] {
  const hits = searchIndex(siteIndex(), expandQuery(query), limit);
  const extra = orangeBookDraft(query);
  if (!extra) return hits;
  const windows = windowChunks([extra]);
  const extraHits = windows.map((chunk, index) => ({ chunk, score: 12 - index }));
  const seen = new Set(hits.map((hit) => hit.chunk.id));
  return [...extraHits.filter((hit) => !seen.has(hit.chunk.id)), ...hits].slice(0, Math.max(limit, extraHits.length));
}

/** Chunks whose path or title match a Knowledge Center section, for tests. */
export function indexedKinds(): string[] {
  return [...new Set(siteIndex().chunks.map((chunk) => chunk.kind))].sort();
}

/** Up to two windows from one document, and several documents in one answer. */
export function dedupeSources(hits: Ranked[], limit = 9): Chunk[] {
  return selectPassages(hits, limit, 2);
}
