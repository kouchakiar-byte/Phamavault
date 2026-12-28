/** WHO TRS 929 Annex 4 §5.1, using the textual formulas rather than Table 1. */
export function samplingPlan(N: number) {
  if (!Number.isSafeInteger(N) || N < 1) return null;
  const root = Math.sqrt(N);
  return {
    nIdentity: N <= 4 ? N : Math.min(N, Math.round(1 + root)),
    pIdentity: N,
    pComposite: Math.min(N, Math.ceil(0.4 * root)),
    rIdentity: N,
    rIndividual: Math.min(N, Math.ceil(1.5 * root)),
  };
}
