import { databaseConfigured, db } from "@/lib/db";

/**
 * Optional pgvector store. If the extension is missing, every call returns
 * null and retrieval stays on the in-memory embedding cache.
 */

type State = { ready: boolean | null; dim: number | null };

const g = globalThis as unknown as { pvAiPgvector?: State };

function state(): State {
  g.pvAiPgvector ??= { ready: null, dim: null };
  return g.pvAiPgvector;
}

export function pgvectorStatus(): boolean | null {
  return state().ready;
}

export function resetPgvectorState(): void {
  g.pvAiPgvector = { ready: null, dim: null };
}

async function probe(): Promise<boolean> {
  const current = state();
  if (current.ready != null) return current.ready;
  if (!databaseConfigured()) {
    current.ready = false;
    return false;
  }
  try {
    const pool = await db();
    await pool.query("create extension if not exists vector");
    current.ready = true;
    return true;
  } catch {
    current.ready = false;
    return false;
  }
}

async function ensureTable(dim: number): Promise<boolean> {
  if (!(await probe())) return false;
  const current = state();
  if (current.dim === dim) return true;
  try {
    const pool = await db();
    await pool.query(
      `create table if not exists ai_passage_embeddings (
         key text primary key,
         embedding vector(${dim}) not null
       )`,
    );
    current.dim = dim;
    return true;
  } catch {
    current.ready = false;
    return false;
  }
}

function literal(vector: number[]): string {
  return `[${vector.map((n) => (Number.isFinite(n) ? n : 0)).join(",")}]`;
}

export async function storePassageVector(key: string, vector: number[]): Promise<void> {
  if (!vector.length) return;
  if (!(await ensureTable(vector.length))) return;
  try {
    const pool = await db();
    await pool.query(
      `insert into ai_passage_embeddings (key, embedding) values ($1, $2::vector)
       on conflict (key) do update set embedding = excluded.embedding`,
      [key, literal(vector)],
    );
  } catch {
    state().ready = false;
  }
}

export async function searchPassageVectors(query: number[], limit: number): Promise<{ key: string; score: number }[] | null> {
  if (!query.length) return null;
  if (!(await ensureTable(query.length))) return null;
  try {
    const pool = await db();
    const result = await pool.query<{ key: string; score: string | number }>(
      `select key, 1 - (embedding <=> $1::vector) as score
       from ai_passage_embeddings
       order by embedding <=> $1::vector
       limit $2`,
      [literal(query), limit],
    );
    return result.rows.map((row) => ({ key: row.key, score: Number(row.score) }));
  } catch {
    state().ready = false;
    return null;
  }
}
