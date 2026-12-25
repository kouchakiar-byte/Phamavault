import { embedConfig } from "./config.ts";
import { embedKey, getPassageEmbedding, getQueryEmbedding, missingEmbeddings, setPassageEmbedding, setQueryEmbedding } from "./embed-cache.ts";
import { attachVectorHits, rankByCosine } from "./hybrid.ts";
import { CANDIDATE_LIMIT, retrieve, siteIndex } from "./knowledge.ts";
import { searchPassageVectors, storePassageVector } from "./pgvector.ts";
import { embedTexts, passageEmbedText, queryEmbedText, type SiteBudget } from "./provider.ts";
import type { Ranked } from "./rank.ts";

function passageKey(chunk: { title: string; text: string }): string {
  return passageEmbedText({ text: `${chunk.title}\n${chunk.text}` });
}

async function ensureQueryVector(query: string, budget?: SiteBudget): Promise<number[] | null> {
  const cfg = embedConfig();
  if (!cfg) return null;
  const q = queryEmbedText(query);
  const cached = getQueryEmbedding(q);
  if (cached) return cached;
  const vectors = await embedTexts(cfg, [q], budget);
  const vector = vectors?.[0];
  if (!vector) return null;
  setQueryEmbedding(q, vector);
  return vector;
}

async function ensurePassageVectors(texts: string[], budget?: SiteBudget): Promise<void> {
  const cfg = embedConfig();
  if (!cfg) return;
  const missing = texts.filter((text) => getPassageEmbedding(text) == null);
  if (!missing.length) return;
  for (let i = 0; i < missing.length; i += 32) {
    const batch = missing.slice(i, i + 32);
    const vectors = await embedTexts(cfg, batch, budget);
    if (!vectors) return;
    for (let j = 0; j < batch.length; j++) {
      const vector = vectors[j];
      if (!vector) continue;
      setPassageEmbedding(batch[j], vector);
      void storePassageVector(embedKey(batch[j]), vector);
    }
  }
}

/**
 * Hybrid retrieval: BM25 candidates plus vector neighbours over cached
 * passage embeddings. pgvector is used when the extension is present;
 * otherwise cosine search runs in memory. Lexical order is kept when
 * embeddings are not configured or a call fails.
 */
export async function retrieveHybrid(query: string, budget?: SiteBudget, limit = CANDIDATE_LIMIT): Promise<Ranked[]> {
  const lexical = retrieve(query, limit);
  const cfg = embedConfig();
  if (!cfg) return lexical;

  const queryVec = await ensureQueryVector(query, budget);
  if (!queryVec) return lexical;

  const index = siteIndex();
  const texts = index.chunks.map((chunk) => passageKey(chunk));
  const missing = missingEmbeddings(queryEmbedText(query), texts);
  if (missing.passages.length && missing.passages.length <= 64) {
    await ensurePassageVectors(missing.passages, budget);
  }

  const pgHits = await searchPassageVectors(queryVec, limit);
  let vectorRanked: { id: string; score: number }[] = [];
  if (pgHits?.length) {
    const byKey = new Map(index.chunks.map((chunk) => [embedKey(passageKey(chunk)), chunk.id]));
    vectorRanked = pgHits.flatMap((hit) => {
      const id = byKey.get(hit.key);
      return id ? [{ id, score: hit.score }] : [];
    });
  } else {
    const cached = index.chunks.flatMap((chunk) => {
      const vector = getPassageEmbedding(passageKey(chunk));
      return vector ? [{ id: chunk.id, vector }] : [];
    });
    vectorRanked = rankByCosine(queryVec, cached, limit);
  }

  if (!vectorRanked.length) return lexical;
  const lookup = (id: string): Ranked | undefined => {
    const fromLex = lexical.find((hit) => hit.chunk.id === id);
    if (fromLex) return fromLex;
    const chunk = index.chunks.find((item) => item.id === id);
    return chunk ? { chunk, score: 0 } : undefined;
  };
  return attachVectorHits(lexical, vectorRanked, lookup, limit);
}
