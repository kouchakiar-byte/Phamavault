/** Strict decimal measurement lists. An empty explicit field or a non-decimal token is not zero. */
export function parseMeasurementList(input: string | undefined): number[] {
  const normalized = (input ?? "").trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".");
  if (!normalized) return [];
  return normalized.split(/[,;،؛]/).flatMap((field) => {
    const part = field.trim();
    if (!part) return [NaN];
    return part.split(/\s+/).map((token) =>
      /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token) ? Number(token) : NaN,
    );
  });
}

/** Exactly one finite decimal measurement; malformed prefixes or multiple numbers are invalid. */
export function parseMeasurementNumber(input: string | undefined): number {
  const values = parseMeasurementList(input);
  return values.length === 1 && Number.isFinite(values[0]) ? values[0] : NaN;
}
