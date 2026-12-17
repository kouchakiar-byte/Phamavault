/**
 * Turns an untrusted JSON body into a ProjectDoc. Unknown fields are dropped.
 * Lengths are capped so one project cannot fill the row.
 */

import { parseISO } from "./calc.ts";
import {
  CC_STATUSES,
  COLS,
  DOC_SECTIONS,
  LEVELS,
  RAGS,
  STAGES,
  blankDoc,
  type CcStatus,
  type Col,
  type Level,
  type ProjectDoc,
  type Rag,
} from "./model.ts";

const TEXT = 400;
const LONG = 2000;
const NAME = 180;

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\0/g, "").trim().slice(0, n) : "");
const asRecord = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const asArray = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function iso(v: unknown): string {
  const s = clip(v, 10);
  return parseISO(s) ? s : "";
}

function intIn(v: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function flags(v: unknown, length: number): boolean[] {
  const src = Array.isArray(v) ? v : [];
  return Array.from({ length }, (_, i) => src[i] === true);
}

function score(v: unknown): number {
  return intIn(v, 1, 10, 1);
}

/** null when the body is not an object. Otherwise a safe document. */
export function sanitizeProject(input: unknown): ProjectDoc | null {
  const raw = asRecord(input);
  if (!raw) return null;
  const base = blankDoc();
  const rpnMid = intIn(raw.rpnMid, 1, 999, 50);
  const rpnHigh = intIn(raw.rpnHigh, 1, 999, 100);
  const thresholds = rpnMid < rpnHigh ? { rpnMid, rpnHigh } : { rpnMid: 50, rpnHigh: 100 };

  const apis = asArray(raw.apis, 12).map((x) => clip(x, NAME));
  const excs = asArray(raw.excs, 16).map((x) => clip(x, NAME));
  const matrix = asArray(raw.compat, apis.length);
  const compat = apis.map((_, i) => {
    const row = Array.isArray(matrix[i]) ? (matrix[i] as unknown[]) : [];
    return excs.map((_, j) => intIn(row[j], 0, 3, 0));
  });
  const notesIn = asRecord(raw.cnotes) ?? {};
  const cnotes: Record<string, string> = {};
  for (const [key, value] of Object.entries(notesIn)) {
    const m = /^(\d+)-(\d+)$/.exec(key);
    if (!m) continue;
    const a = Number(m[1]);
    const e = Number(m[2]);
    if (a >= apis.length || e >= excs.length) continue;
    const text = clip(value, LONG);
    if (text) cnotes[key] = text;
  }

  const pullsIn = asRecord(raw.pulls) ?? {};
  const pulls: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(pullsIn)) {
    if (/^(long|acc)-\d{1,2}$/.test(key) && value === true) pulls[key] = true;
  }

  const doc: ProjectDoc = {
    ...base,
    name: clip(raw.name, NAME),
    form: clip(raw.form, NAME),
    kind: clip(raw.kind, NAME),
    stage: intIn(raw.stage, 0, STAGES.length - 1, 0),
    owner: clip(raw.owner, NAME),
    milestone: clip(raw.milestone, TEXT),
    due: iso(raw.due),
    rag: oneOf<Rag>(raw.rag, RAGS, "green"),
    start: iso(raw.start),
    span: intIn(raw.span, 6, 48, 20),
    milestones: asArray(raw.milestones, 12).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const label = clip(r.label, NAME);
      if (!label) return [];
      return [{ month: intIn(r.month, 0, 48, 0), label }];
    }),
    done: STAGES.map((stage, i) => flags(Array.isArray(raw.done) ? raw.done[i] : [], stage.items.length)),
    qtpp: asArray(raw.qtpp, 30).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const el = clip(r.el, NAME);
      if (!el) return [];
      return [{ el, target: clip(r.target, TEXT), why: clip(r.why, TEXT) }];
    }),
    cqas: asArray(raw.cqas, 30).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const name = clip(r.name, NAME);
      if (!name) return [];
      return [{ name, level: oneOf<Level>(r.level, LEVELS, "mid"), note: clip(r.note, TEXT) }];
    }),
    cpps: asArray(raw.cpps, 30).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const cpp = clip(r.cpp, NAME);
      if (!cpp) return [];
      return [{ cpp, step: clip(r.step, NAME), cqa: clip(r.cqa, NAME) }];
    }),
    risks: asArray(raw.risks, 200).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const mode = clip(r.mode, TEXT);
      const id = clip(r.id, 40);
      if (!mode || !id) return [];
      return [{ id, mode, effect: clip(r.effect, TEXT), cause: clip(r.cause, TEXT), s: score(r.s), o: score(r.o), d: score(r.d), action: clip(r.action, TEXT), owner: clip(r.owner, NAME) }];
    }),
    ...thresholds,
    tasks: asArray(raw.tasks, 400).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const title = clip(r.title, TEXT);
      const id = clip(r.id, 40);
      if (!title || !id) return [];
      return [{ id, title, who: clip(r.who, NAME), due: iso(r.due), tag: clip(r.tag, 40), col: oneOf<Col>(r.col, COLS, "todo") }];
    }),
    docsDone: DOC_SECTIONS.map((section, i) => flags(Array.isArray(raw.docsDone) ? raw.docsDone[i] : [], section.items.length)),
    stabCal: raw.stabCal === "gregorian" ? "gregorian" : "jalali",
    stabStart: iso(raw.stabStart),
    stabLong: raw.stabLong !== false,
    stabAcc: raw.stabAcc !== false,
    pulls,
    trials: asArray(raw.trials, 80).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const id = clip(r.id, 20);
      if (!id) return [];
      const ings = asArray(r.ings, 40).flatMap((ing) => {
        const g = asRecord(ing);
        if (!g) return [];
        return [{ name: clip(g.name, NAME), fn: clip(g.fn, 80), mg: clip(g.mg, 24) }];
      });
      return [{
        id,
        date: clip(r.date, 20),
        note: clip(r.note, LONG),
        ings,
        hardness: clip(r.hardness, 24),
        friability: clip(r.friability, 24),
        disintegration: clip(r.disintegration, 24),
        assay: clip(r.assay, 24),
        diss: clip(r.diss, 24),
      }];
    }),
    compare: asArray(raw.compare, 40).map((x) => clip(x, 20)).filter(Boolean),
    f2: asArray(raw.f2, 40).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      return [{ t: clip(r.t, 12), r: clip(r.r, 12), x: clip(r.x, 12) }];
    }),
    apis,
    excs,
    compat,
    cnotes,
    changes: asArray(raw.changes, 200).flatMap((row) => {
      const r = asRecord(row);
      if (!r) return [];
      const desc = clip(r.desc, TEXT);
      const id = clip(r.id, 40);
      if (!desc || !id) return [];
      return [{
        id,
        desc,
        reason: clip(r.reason, TEXT),
        level: oneOf<Level>(r.level, LEVELS, "mid"),
        impact: clip(r.impact, LONG),
        status: oneOf<CcStatus>(r.status, CC_STATUSES, "proposed"),
        date: iso(r.date),
      }];
    }),
  };
  if (!doc.name) return null;
  return doc;
}

export const PROJECT_JSON_MAX = 400_000;

export function projectTooLarge(doc: ProjectDoc): boolean {
  return JSON.stringify(doc).length > PROJECT_JSON_MAX;
}
