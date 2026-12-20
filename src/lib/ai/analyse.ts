import type { Table } from "./documents.ts";

/*
 * Descriptive statistics for a table of results, computed here so the figures in the
 * answer are arithmetic and not something a model wrote. Per numeric column: n, mean,
 * SD, RSD, range, median, and — when the question gives specification limits — the
 * count outside them with Cp and Cpk. The trend is a least-squares slope over the row
 * order, which is what a stability or in-process series needs.
 */

export type ColumnStats = {
  name: string;
  n: number;
  mean: number;
  sd: number;
  rsd: number;
  min: number;
  max: number;
  median: number;
  /** Least-squares slope per row; null when fewer than three points. */
  slope: number | null;
  outOfSpec: number | null;
  cp: number | null;
  cpk: number | null;
};

export type TableStats = { name: string; rows: number; columns: ColumnStats[] };

export type Spec = { lsl: number | null; usl: number | null };

/** Persian and Arabic digits to ASCII, then the number in a cell such as "99.4 %", written either way. */
export function toNumber(raw: string): number | null {
  if (!raw) return null;
  const ascii = raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٫،]/g, ".")
    .replace(/[\s,%]/g, "")
    .trim();
  if (!ascii || !/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(ascii)) return null;
  const n = Number(ascii);
  return Number.isFinite(n) ? n : null;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function sd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Least-squares slope of the values against their row order. */
function slope(xs: number[]): number | null {
  if (xs.length < 3) return null;
  const n = xs.length;
  const mx = (n - 1) / 2;
  const my = mean(xs);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - mx) * (xs[i] - my);
    den += (i - mx) ** 2;
  }
  return den ? num / den : null;
}

export function columnStats(name: string, values: number[], spec: Spec): ColumnStats | null {
  if (values.length < 2) return null;
  const m = mean(values);
  const s = sd(values);
  const hasL = spec.lsl != null;
  const hasU = spec.usl != null;
  const outOfSpec = hasL || hasU ? values.filter((v) => (hasL && v < spec.lsl!) || (hasU && v > spec.usl!)).length : null;
  let cp: number | null = null;
  let cpk: number | null = null;
  if (s > 0) {
    if (hasL && hasU) cp = (spec.usl! - spec.lsl!) / (6 * s);
    const upper = hasU ? (spec.usl! - m) / (3 * s) : Infinity;
    const lower = hasL ? (m - spec.lsl!) / (3 * s) : Infinity;
    const k = Math.min(upper, lower);
    if (Number.isFinite(k)) cpk = k;
  }
  return {
    name,
    n: values.length,
    mean: m,
    sd: s,
    rsd: m !== 0 ? (s / Math.abs(m)) * 100 : 0,
    min: Math.min(...values),
    max: Math.max(...values),
    median: median(values),
    slope: slope(values),
    outOfSpec,
    cp,
    cpk,
  };
}

/** Columns that are mostly numbers are analysed; an id or date column is left alone. */
export function analyseTable(table: Table, spec: Spec): TableStats | null {
  const columns: ColumnStats[] = [];
  const width = Math.max(table.head.length, ...table.rows.map((r) => r.length), 0);
  for (let c = 0; c < width; c++) {
    const cells = table.rows.map((row) => row[c] ?? "").filter((cell) => cell !== "");
    if (cells.length < 2) continue;
    const numbers = cells.map(toNumber).filter((n): n is number => n != null);
    if (numbers.length < 2 || numbers.length < cells.length * 0.7) continue;
    const stats = columnStats(table.head[c]?.trim() || `Column ${c + 1}`, numbers, spec);
    if (stats) columns.push(stats);
  }
  return columns.length ? { name: table.name, rows: table.rows.length, columns } : null;
}

/** Specification limits written in the question, e.g. "95 تا 105" or "LSL 95 USL 105". */
export function specFromQuestion(question: string): Spec {
  const text = question
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const pair = /(-?\d+(?:\.\d+)?)\s*(?:تا|to|–|—|-|\.\.\.)\s*(-?\d+(?:\.\d+)?)/.exec(text);
  if (pair) {
    const a = Number(pair[1]);
    const b = Number(pair[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && a !== b) return { lsl: Math.min(a, b), usl: Math.max(a, b) };
  }
  const lsl = /(?:LSL|حد\s*پایین|حداقل)\D{0,12}(-?\d+(?:\.\d+)?)/i.exec(text);
  const usl = /(?:USL|حد\s*بالا|حداکثر)\D{0,12}(-?\d+(?:\.\d+)?)/i.exec(text);
  return { lsl: lsl ? Number(lsl[1]) : null, usl: usl ? Number(usl[1]) : null };
}

const round = (n: number) => {
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 2 : abs >= 1 ? 3 : 4;
  return Number(n.toFixed(digits)).toString();
};

/**
 * The statistics as a block for the prompt. The model explains these figures and may
 * not change them; the same wording tells it so.
 */
export function analysisPrompt(stats: TableStats[], spec: Spec): string {
  if (!stats.length) return "";
  const lines = stats.map((table) => {
    const rows = table.columns.map((c) => {
      const parts = [
        `column "${c.name}": n=${c.n}`,
        `mean=${round(c.mean)}`,
        `SD=${round(c.sd)}`,
        `RSD=${round(c.rsd)}%`,
        `min=${round(c.min)}`,
        `max=${round(c.max)}`,
        `median=${round(c.median)}`,
      ];
      if (c.slope != null) parts.push(`trend(slope per row)=${round(c.slope)}`);
      if (c.outOfSpec != null) parts.push(`outside the stated limits=${c.outOfSpec}`);
      if (c.cp != null) parts.push(`Cp=${round(c.cp)}`);
      if (c.cpk != null) parts.push(`Cpk=${round(c.cpk)}`);
      return `  - ${parts.join(", ")}`;
    });
    return `Table "${table.name}" (${table.rows} data rows):\n${rows.join("\n")}`;
  });
  const limits = spec.lsl != null || spec.usl != null ? `\nSpecification limits taken from the question: LSL=${spec.lsl ?? "none"}, USL=${spec.usl ?? "none"}.` : "";
  return `PharmaVault Analysis block — these statistics were computed by PharmaVault from the attached data. They are authoritative: quote them as they are, do not recalculate them and do not round them differently. Explain what they mean for the product or method, and say what still has to be confirmed.${limits}\n${lines.join("\n")}`;
}
