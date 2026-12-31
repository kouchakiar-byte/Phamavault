type Status =
  | "invalid"
  | "not-entered"
  | "unpaired"
  | "mass-exceeds-dose"
  | "incomplete"
  | "incomplete-exceeds"
  | "within"
  | "exceeds";

type Assessment = {
  status: Status;
  option1Applicable: boolean;
  componentMass: number | null;
  intake: number | null;
};

/** ICH Q3C(R9) §3.3. An Option 2 summation must include all components at
 * the maximum daily product dose; a partial subtotal cannot establish compliance.
 * Inputs are masses in g/day and same-solvent concentrations in mass ppm.
 */
export function assessResidualSolvents({ dose, pde, masses, ppms }: {
  dose: number;
  pde: number;
  masses: readonly number[];
  ppms: readonly number[];
}): Assessment {
  const positive = (n: number) => Number.isFinite(n) && n > 0;
  const validPpm = (n: number) => Number.isFinite(n) && n >= 0;
  const validBasis = positive(dose) && positive(pde);
  const option1Applicable = validBasis && dose <= 10;
  const empty = (status: Status): Assessment => ({ status, option1Applicable, componentMass: null, intake: null });

  if (!validBasis || !masses.every(positive) || !ppms.every(validPpm)) return empty("invalid");
  if (masses.length === 0 && ppms.length === 0) return empty("not-entered");
  if (masses.length !== ppms.length) return empty("unpaired");

  const componentMass = masses.reduce((sum, mass) => sum + mass, 0);
  const terms = masses.map((mass, i) => mass * ppms[i] / 1000);
  const intake = terms.reduce((sum, term) => sum + term, 0);
  if (!Number.isFinite(componentMass) || !Number.isFinite(intake) ||
      terms.some((term, i) => ppms[i] > 0 && term === 0)) return empty("invalid");

  // Tolerate floating-point summation error, not a real mass deficit (or surplus).
  const tolerance = 4 * Number.EPSILON * Math.max(dose, componentMass) * masses.length;
  const delta = componentMass - dose;
  const result = (status: Status): Assessment => ({ status, option1Applicable, componentMass, intake });
  if (delta > tolerance) return result("mass-exceeds-dose");
  if (delta < -tolerance) return result(intake > pde ? "incomplete-exceeds" : "incomplete");
  return result(intake <= pde ? "within" : "exceeds");
}
