import type { Slot } from "./types";

/**
 * PharmaVault Router. The classifier picks a preferred slot; if that model is
 * missing or later fails, the next configured slot in this order is used.
 * Model 2 is last for text, because a document model is a poor default for a calculation.
 * For an upload, Model 2 stays first and the others are the text fallback.
 */
export const FALLBACK_ORDER: Record<Slot, readonly Slot[]> = {
  model1: ["model1", "model3", "model2"],
  model2: ["model2", "model1", "model3"],
  model3: ["model3", "model1", "model2"],
};

export function pickModel(preferred: Slot, available: readonly Slot[]): { slot: Slot; fallback: boolean } | null {
  const have = new Set(available);
  const slot = FALLBACK_ORDER[preferred].find((item) => have.has(item));
  if (!slot) return null;
  return { slot, fallback: slot !== preferred };
}

/** Configured slots in the order the router will try them for this question. */
export function routeChain(preferred: Slot, available: readonly Slot[]): Slot[] {
  const have = new Set(available);
  return FALLBACK_ORDER[preferred].filter((item) => have.has(item));
}
