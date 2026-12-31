/**
 * Kinetic photometric BET calculation (reaction time versus concentration).
 * International Pharmacopoeia 3.4:
 * https://digicollections.net/phint/en/d/Jb/7.3.4.html
 * FDA Pyrogen and Endotoxins Testing Q&A, March 2026 (MVD):
 * https://www.fda.gov/media/83477/download
 *
 * Evaluates entered summary data, not assay validation or a batch release decision.
 */
type LalInputs = {
  standardConcentrations: readonly number[];
  standardTimes: readonly number[];
  sampleTime: number;
  spikedTime: number;
  spike: number;
  dilution: number;
  /** EU/mL in undiluted product. Zero explicitly disables the limit comparison. */
  limit: number;
  /** Documented negative-control outcome under the applicable method/kit criteria. */
  negativeControl: string;
};

type LalStatus =
  | "invalidCurve" | "invalidInputs" | "numericalError"
  | "sampleAboveRange" | "beyondMvd" | "ppcOutOfRange" | "invalidRecovery" | "recoveryUncertain"
  | "controlPending" | "controlFailed" | "noLimit"
  | "belowLimit" | "atLimit" | "aboveLimit";

type Concentration = {
  range: "measured" | "below" | "above";
  /** Value in the range, or the endpoint forming a lower/upper reporting bound. */
  value: number;
};

type LalEvaluation = {
  status: LalStatus;
  slope?: number;
  intercept?: number;
  correlation?: number;
  mvd?: number;
  sample?: Concentration;
  product?: Concentration;
  recovery?: number;
  recoveryLowerBound?: number;
};

const positive = (n: number) => Number.isFinite(n) && n > 0;
const average = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;

export function evaluateKineticLal(input: LalInputs): LalEvaluation {
  const { standardConcentrations: cs, standardTimes: ts, sampleTime, spikedTime, spike, dilution, limit, negativeControl } = input;
  if (cs.length < 3 || cs.length !== ts.length || new Set(cs).size < 3 || !cs.every(positive) || !ts.every(positive)) {
    return { status: "invalidCurve" };
  }
  const xs = cs.map(Math.log10), ys = ts.map(Math.log10);
  const mx = average(xs), my = average(ys);
  const sxx = xs.reduce((sum, x) => sum + (x - mx) ** 2, 0);
  const syy = ys.reduce((sum, y) => sum + (y - my) ** 2, 0);
  const sxy = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0);
  if (!(sxx > 0 && syy > 0)) return { status: "invalidCurve" };

  const slope = sxy / sxx, intercept = my - slope * mx;
  const correlation = sxy / Math.sqrt(sxx * syy);
  const result = (status: LalStatus, details: Partial<LalEvaluation> = {}): LalEvaluation => ({
    slope, intercept, correlation, ...details, status,
  });
  if (![slope, intercept, correlation].every(Number.isFinite) || !(slope < 0) || Math.abs(correlation) < 0.98) {
    return result("invalidCurve");
  }

  if (!positive(sampleTime) || !positive(spikedTime) || !positive(spike) || !Number.isFinite(dilution) || dilution < 1 || !Number.isFinite(limit) || limit < 0) {
    return result("invalidInputs");
  }

  const low = Math.min(...cs), high = Math.max(...cs);
  const lowLog = Math.log10(low), highLog = Math.log10(high);
  const mvd = limit > 0 ? limit / low : undefined;
  if (mvd !== undefined && !Number.isFinite(mvd)) return result("numericalError");

  function concentration(t: number): Concentration | undefined {
    const logC = (Math.log10(t) - intercept) / slope;
    if (!Number.isFinite(logC)) return undefined;
    // Do not extrapolate outside the calibrated interval. Snap only floating-point
    // roundoff at a represented endpoint; do not use displayed rounding in verdicts.
    const tol = Number.EPSILON * 16 * Math.max(1, Math.abs(lowLog), Math.abs(highLog), Math.abs(logC));
    if (logC < lowLog - tol) return { range: "below", value: low };
    if (logC > highLog + tol) return { range: "above", value: high };
    const value = Math.abs(logC - lowLog) <= tol ? low : Math.abs(logC - highLog) <= tol ? high : 10 ** logC;
    return positive(value) ? { range: "measured", value } : undefined;
  }

  const sample = concentration(sampleTime), ppc = concentration(spikedTime);
  if (!sample || !ppc) return result("numericalError", { mvd });
  const product = { ...sample, value: sample.value * dilution };
  if (!positive(product.value)) return result("numericalError", { mvd, sample });
  const details = { mvd, sample, product };

  if (sample.range === "above") return result("sampleAboveRange", details);
  if (ppc.range !== "measured") return result("ppcOutOfRange", details);
  // A non-quantifiable sample contributes zero in the conventional PPC check.
  // Its product concentration remains a strict upper bound, not a measured zero.
  const recovery = ((ppc.value - (sample.range === "below" ? 0 : sample.value)) / spike) * 100;
  if (!Number.isFinite(recovery)) return result("numericalError", details);
  const recoveryLowerBound = sample.range === "below" ? Math.max(0, (ppc.value - low) / spike * 100) : undefined;
  const checked = { ...details, recovery, recoveryLowerBound };
  if (mvd !== undefined && (dilution > mvd || low * dilution > limit)) return result("beyondMvd", checked);
  if (recovery < 50 || recovery > 200) return result("invalidRecovery", checked);
  if (recoveryLowerBound !== undefined && recoveryLowerBound < 50) return result("recoveryUncertain", checked);
  if (negativeControl === "fail") return result("controlFailed", checked);
  if (negativeControl !== "pass") return result("controlPending", checked);
  if (limit === 0) return result("noLimit", checked);

  if (sample.range === "below") {
    // "< bound" establishes strict conformance only if the bound is at/below the limit.
    return result(product.value <= limit ? "belowLimit" : "beyondMvd", checked);
  }
  if (Math.abs(product.value - limit) <= Number.EPSILON * 16 * Math.max(product.value, limit)) return result("atLimit", checked);
  return result(product.value < limit ? "belowLimit" : "aboveLimit", checked);
}
