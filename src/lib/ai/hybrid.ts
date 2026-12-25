import type { Ranked } from "./rank.ts";

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

const RRF_K = 60;

export type VectorHit = { id: string; score: number };

/** Reciprocal rank fusion of a lexical list and a vector list. */
export function fuseRrf<T extends { chunk: { id: string }; score: number }>(lexical: T[], vector: T[], limit: number): T[] {
  const scores = new Map<string, { hit: T; score: number }>();
  const add = (list: T[]) => {
    list.forEach((hit, rank) => {
      const addend = 1 / (RRF_K + rank + 1);
      const prev = scores.get(hit.chunk.id);
      if (prev) prev.score += addend;
      else scores.set(hit.chunk.id, { hit, score: addend });
    });
  };
  add(lexical);
  add(vector);
  return [...scores.values()]
    .sort((a, b) => b.score - a.score || b.hit.score - a.hit.score)
    .slice(0, limit)
    .map((row) => ({ ...row.hit, score: row.score }));
}

/** Weighted blend when both scores are already on a comparable 0–1 scale. */
export function fuseWeighted(lexicalScore: number, vectorScore: number, lexicalWeight = 0.45): number {
  const lex = Number.isFinite(lexicalScore) ? Math.max(0, lexicalScore) : 0;
  const vec = Number.isFinite(vectorScore) ? Math.max(0, vectorScore) : 0;
  return lexicalWeight * lex + (1 - lexicalWeight) * vec;
}

export function rankByCosine(
  queryVec: number[],
  passages: { id: string; vector: number[] }[],
  limit: number,
): VectorHit[] {
  return passages
    .map((passage) => ({ id: passage.id, score: cosine(queryVec, passage.vector) }))
    .filter((hit) => hit.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function attachVectorHits<T extends Ranked>(lexical: T[], vectorIds: VectorHit[], lookup: (id: string) => T | undefined, limit: number): T[] {
  const vectorHits = vectorIds.flatMap((row) => {
    const hit = lookup(row.id);
    return hit ? [{ ...hit, score: row.score }] : [];
  });
  if (!vectorHits.length) return lexical.slice(0, limit);
  return fuseRrf(lexical, vectorHits, limit);
}
