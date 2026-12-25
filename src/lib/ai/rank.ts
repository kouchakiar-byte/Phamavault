/** Lexical index for the PharmaVault Knowledge Base. No network, no model. */

export type Chunk = {
  id: string;
  kind: string;
  title: string;
  text: string;
  /** Dedupe key. Two topics of one handbook must not share it. */
  path: string;
  /** Page link when it differs from the dedupe key. */
  href?: string;
  /** Knowledge Center section, shown with a citation. */
  sectionFa?: string;
  sectionEn?: string;
};

export type Ranked = { chunk: Chunk; score: number };

const STOP = new Set([
  "از", "به", "در", "که", "را", "با", "برای", "این", "یک", "و", "یا", "است", "شد", "شود", "می", "باشد", "آن", "ها", "های",
  "خود", "تا", "بر", "هر", "نیز", "اگر", "اما", "چون", "بین", "مورد", "the", "a", "an", "of", "and", "to", "for", "in",
  "on", "is", "are", "was", "be", "by", "with", "from", "as", "at", "or", "that", "this", "it", "its",
]);

export function normalizeAi(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ً-ْ]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\u200c\u200d\u200e\u200f\u2066-\u2069]/g, " ")
    .replace(/[^\p{L}\p{N}.<>\-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expand(token: string): string[] {
  if (!token.includes("-")) return [token];
  return [token, ...token.split("-").filter((part) => part.length >= 2 || /\d/.test(part))];
}

export function tokenize(value: string): string[] {
  const out: string[] = [];
  for (const raw of normalizeAi(value).split(" ")) {
    if (!raw) continue;
    for (const token of expand(raw)) {
      if (STOP.has(token)) continue;
      if (token.length < 2 && !/\d/.test(token)) continue;
      out.push(token);
    }
  }
  return out;
}

type Posting = { i: number; tf: number };

export type Index = {
  chunks: Chunk[];
  postings: Map<string, Posting[]>;
  lens: number[];
  avgLen: number;
};

export function buildIndex(chunks: Chunk[]): Index {
  const postings = new Map<string, Posting[]>();
  const lens: number[] = [];
  chunks.forEach((chunk, i) => {
    const title = tokenize(chunk.title);
    const body = tokenize(chunk.text);
    const tf = new Map<string, number>();
    for (const token of body) tf.set(token, (tf.get(token) ?? 0) + 1);
    for (const token of title) tf.set(token, (tf.get(token) ?? 0) + 3);
    lens.push(Math.max(1, body.length + title.length));
    for (const [token, n] of tf) {
      const list = postings.get(token);
      if (list) list.push({ i, tf: n });
      else postings.set(token, [{ i, tf: n }]);
    }
  });
  const avgLen = lens.reduce((sum, n) => sum + n, 0) / (lens.length || 1);
  return { chunks, postings, lens, avgLen: avgLen || 1 };
}

const K1 = 1.2;
const B = 0.65;

export function searchIndex(index: Index, query: string, limit = 8): Ranked[] {
  const terms = [...new Set(tokenize(query))];
  if (!terms.length || !index.chunks.length) return [];
  const scores = new Map<number, number>();
  const nDocs = index.chunks.length;
  for (const term of terms) {
    const post = index.postings.get(term);
    if (!post?.length) continue;
    const idf = Math.log(1 + (nDocs - post.length + 0.5) / (post.length + 0.5));
    for (const { i, tf } of post) {
      const denom = tf + K1 * (1 - B + (B * index.lens[i]) / index.avgLen);
      scores.set(i, (scores.get(i) ?? 0) + (idf * (tf * (K1 + 1))) / denom);
    }
  }
  const phrase = normalizeAi(query);
  if (phrase.length >= 8 && phrase.includes(" ")) {
    for (const [i, score] of scores) {
      const hay = normalizeAi(`${index.chunks[i].title} ${index.chunks[i].text}`);
      if (hay.includes(phrase)) scores.set(i, score + 3);
    }
  }
  const ranked = [...scores.entries()]
    .map(([i, score]) => ({ chunk: index.chunks[i], score }))
    .filter((hit) => hit.score >= 0.6)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return [];
  const floor = ranked[0].score * 0.35;
  return ranked.filter((hit) => hit.score >= floor).slice(0, limit);
}

const FORMULATION_KINDS = new Set(["handbook", "free-handbook", "excipient", "advisor", "formula-template"]);

export function isFormulationQuery(query: string): boolean {
  return /فرمول|فرمولاسیون|formulation|excipient|ماده جانبی|قرص|کپسول|tablet|capsule|granulat|گرانول|روکش|coating|disintegrat|binder|lubricant|پرس مستقیم|direct compression/i.test(query);
}

/**
 * For a formulation question, handbook, excipient and formulation passages
 * move ahead of a similarly scored supplier or SOP hit. A clearly stronger
 * unrelated hit stays first.
 */
export function preferFormulation<T extends Ranked>(query: string, hits: T[]): T[] {
  if (!hits.length || !isFormulationQuery(query)) return hits;
  const top = hits.reduce((best, hit) => Math.max(best, hit.score), 0) || 1;
  return hits
    .map((hit, index) => ({
      hit,
      index,
      score: hit.score + (FORMULATION_KINDS.has(hit.chunk.kind) ? top * 0.28 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((row) => row.hit);
}

/** Keeps the best-ranked passages, with more than one window from a long document. */
export function selectPassages(hits: Ranked[], limit = 6, perPath = 2): Chunk[] {
  const seen = new Map<string, number>();
  const out: Chunk[] = [];
  for (const hit of hits) {
    const n = seen.get(hit.chunk.path) ?? 0;
    if (n >= perPath) continue;
    seen.set(hit.chunk.path, n + 1);
    out.push(hit.chunk);
    if (out.length >= limit) break;
  }
  return out;
}
