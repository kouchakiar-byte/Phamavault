/** True when the provider stopped because the output budget was used up. */
export function answerWasCut(reason: string | null): boolean {
  return reason === "length" || reason === "max_tokens";
}
