import { createHash } from "node:crypto";

/** In-memory embeddings keyed by a hash of the exact text that was embedded. */

type Store = {
  passages: Map<string, number[]>;
  queries: Map<string, number[]>;
};

const g = globalThis as unknown as { pvAiEmbedCache?: Store };

function store(): Store {
  g.pvAiEmbedCache ??= { passages: new Map(), queries: new Map() };
  return g.pvAiEmbedCache;
}

export function embedKey(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function getPassageEmbedding(text: string): number[] | undefined {
  return store().passages.get(embedKey(text));
}

export function setPassageEmbedding(text: string, vector: number[]): void {
  store().passages.set(embedKey(text), vector);
}

export function getQueryEmbedding(text: string): number[] | undefined {
  return store().queries.get(embedKey(text));
}

export function setQueryEmbedding(text: string, vector: number[]): void {
  store().queries.set(embedKey(text), vector);
}

export function passageCacheSize(): number {
  return store().passages.size;
}

export function queryCacheSize(): number {
  return store().queries.size;
}

/** Texts that still need an embeddings call. Query first when it is missing. */
export function missingEmbeddings(query: string, passages: string[]): { query: boolean; passages: string[] } {
  return {
    query: getQueryEmbedding(query) == null,
    passages: passages.filter((text) => getPassageEmbedding(text) == null),
  };
}

export function clearEmbedCache(): void {
  g.pvAiEmbedCache = { passages: new Map(), queries: new Map() };
}
