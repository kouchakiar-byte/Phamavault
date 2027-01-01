/* Reconcile the potency-corrected API mass with the nominal core/pack mass.
 * This is a mathematical starting-formula check, not batch approval.
 */
import type { Finding, Input, Note, Row } from "./formulation-advisor.ts";

type DispensingRow = Pick<Row, "id" | "name" | "key" | "role" | "kg">;
export type Dispensing = {
  rows: DispensingRow[];
  total: number;
  target: number;
  apiFactor: number;
  reconciled: boolean;
};

const sumKg = (rows: readonly DispensingRow[]) => rows.reduce((sum, row) => sum + row.kg, 0);
const roundFactor = (x: number) => Number(x.toPrecision(8));

/** Optional engine defaults are not suitable for a user-cleared form field. */
export function readPotencyInputs(values: { assay: string; water: string; overage: string }): { assay: number; water: number; overage: number } {
  const read = (value: string) => {
    const trimmed = value.trim();
    return /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(trimmed) ? Number(trimmed) : NaN;
  };
  return { assay: read(values.assay), water: read(values.water), overage: read(values.overage) };
}

export function reconcileDispensing(
  input: Input,
  rows: Row[],
  target: number,
  nominalFeasible: boolean,
  eligible: (row: Row) => boolean,
  adjustments: Note[],
  findings: Finding[],
): Dispensing {
  const assay = input.assay ?? 100;
  const water = input.water ?? 0;
  const overage = input.overage ?? 0;
  const validInputs =
    Number.isFinite(assay) && assay > 0 &&
    Number.isFinite(water) && water >= 0 && water < 100 &&
    Number.isFinite(overage) && overage >= 0 &&
    Number.isSafeInteger(input.units) && input.units > 0 &&
    Number.isFinite(target) && target > 0 &&
    rows.length > 0 && rows[0].role === "api" && rows[0].kg > 0 &&
    rows.every((row) => Number.isFinite(row.kg) && row.kg >= 0);
  const factor = validInputs ? (100 / assay) * (100 / (100 - water)) * (1 + overage / 100) : NaN;
  if (!Number.isFinite(factor) || factor <= 0 || !Number.isFinite(rows[0]?.kg * factor) || rows[0]?.kg * factor <= 0) {
    findings.push({ code: "batchInvalidInputs", level: "high" });
    return { rows: [], total: NaN, target, apiFactor: NaN, reconciled: false };
  }

  const corrected = rows.map(({ id, name, key, role, kg }) => ({
    id, name, key, role, kg: role === "api" ? kg * factor : kg,
  }));
  const apiFactor = roundFactor(factor);
  const total = sumKg(corrected);
  // Compare unrounded masses, allowing only floating-point noise.
  const tolerance = Math.max(Number.EPSILON * Math.abs(target) * 64, 1e-10);
  const fail = () => {
    findings.push({ code: "batchUnreconciled", level: "high", values: {
      target: Number(target.toFixed(6)), total: Number(total.toFixed(6)),
    } });
    return { rows: corrected, total, target, apiFactor, reconciled: false };
  };

  // Do not turn an already incomplete or overfilled nominal recipe into a
  // seemingly balanced dispensing formula by offsetting its missing mass.
  if (!nominalFeasible || Math.abs(sumKg(rows) - target) > tolerance || !Number.isFinite(total)) return fail();

  // A nominal automatic q.s. value outside a declared range cannot be
  // treated as a usable dispensing formula, even when the delta is zero.
  const outOfRange = rows.filter((row) => row.qs && row.range && (
    row.kg < (row.range[0] / 100) * target - tolerance ||
    row.kg > (row.range[1] / 100) * target + tolerance
  ));
  if (outOfRange.length > 0) {
    for (const row of outOfRange) findings.push({ code: "batchQsOutOfRange", level: "high", values: {
      name: row.name, pct: Number(((row.kg / target) * 100).toFixed(6)),
      min: row.range![0], max: row.range![1],
    } });
    return { rows: corrected, total, target, apiFactor, reconciled: false };
  }

  // The caller admits only known catalogue materials with the relevant role;
  // a null catalogue range explicitly denotes q.s., whereas an unknown
  // custom material does not give reliable correction capacity.
  const candidates = rows.flatMap((row, index) => {
    if (!row.qs || row.manual || row.switched || !eligible(row)) return [];
    const lo = ((row.range?.[0] ?? 0) / 100) * target;
    const hi = ((row.range?.[1] ?? 100) / 100) * target;
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo < 0 || hi < lo ||
      row.kg < lo - tolerance || row.kg > hi + tolerance) return [];
    return [{ index, lo, hi }];
  });

  const trial = corrected.map((row) => ({ ...row }));
  let remainder = target - total;
  for (const { index, lo, hi } of candidates) {
    if (Math.abs(remainder) <= tolerance) break;
    const before = trial[index].kg;
    const after = Math.min(hi, Math.max(lo, before + remainder));
    trial[index].kg = after;
    remainder -= after - before;
  }
  const trialTotal = sumKg(trial);
  // Atomic: if capacity is insufficient, keep the original excipients, do
  // not leave partially adjusted weights with a false success statement.
  if (Math.abs(remainder) > tolerance || Math.abs(trialTotal - target) > tolerance) return fail();

  for (const { index } of candidates) {
    const delta = trial[index].kg - corrected[index].kg;
    if (Math.abs(delta) > tolerance) adjustments.push({
      code: "potency", values: { name: trial[index].name, kg: Number(trial[index].kg.toFixed(6)) },
    });
  }
  return { rows: trial, total: trialTotal, target, apiFactor, reconciled: true };
}
