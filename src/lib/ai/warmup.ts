import { embedConfig } from "./config.ts";
import { embedKey, getPassageEmbedding } from "./embed-cache.ts";
import { siteIndex } from "./knowledge.ts";
import { storePassageVector } from "./pgvector.ts";
import { passageEmbedText, warmPassageEmbeddings } from "./provider.ts";

/** Builds the lexical knowledge index so the first question after boot is not a cold start. */
export function warmKnowledgeIndex(): void {
  siteIndex();
}

/** Precomputes passage embeddings when an embeddings endpoint is configured. Failures stay silent. */
export async function warmKnowledgeEmbeddings(): Promise<void> {
  if (!embedConfig()) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const passages = siteIndex().chunks.map((chunk) => passageEmbedText({ text: `${chunk.title}\n${chunk.text}` }));
  await warmPassageEmbeddings(passages);
  for (const text of passages) {
    const vector = getPassageEmbedding(text);
    if (vector) await storePassageVector(embedKey(text), vector);
  }
}
