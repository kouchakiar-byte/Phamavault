import type { Ranked } from "./rank.ts";

/**
 * Multi-section R&D / regulatory questions. Retrieval keeps passages from each
 * asked Knowledge Center topic so a synthesis answer can cite formulation,
 * compatibility, QC and ICH/CTD together.
 */

export type SynthesisTopic = "formulation" | "compatibility" | "qc" | "ich" | "ctd";

const TOPIC_QUERY: Record<SynthesisTopic, RegExp> = {
  formulation: /فرمول|فرمولاسیون|formulation|excipient|ماده جانبی|cream|ointment|ژل|کرم|پماد|قرص|کپسول/i,
  compatibility: /سازگار|compatibility|incompatib|ناسازگار|maillard|API.?excipient/i,
  qc: /کنترل کیفیت|\bqc\b|assay|dissolution|انحلال|impurit|ناخالصی|specification|یکنواختی|uniformity/i,
  ich: /\bich\b|راهنمای ICH|Q1A|Q2\(|Q3[ACD]|پایداری ICH/i,
  ctd: /\bctd\b|ماژول|module\s*3|3\.2\.[PS]|پرونده ثبت/i,
};

const TOPIC_KIND: Record<SynthesisTopic, Set<string>> = {
  formulation: new Set(["handbook", "free-handbook", "excipient", "advisor", "formula-template", "material"]),
  compatibility: new Set(["compatibility", "excipient"]),
  qc: new Set(["qc", "coa", "chapter", "calculator"]),
  ich: new Set(["ich", "regulatory"]),
  ctd: new Set(["ctd", "regulatory"]),
};

export function synthesisTopics(question: string): SynthesisTopic[] {
  return (Object.keys(TOPIC_QUERY) as SynthesisTopic[]).filter((topic) => TOPIC_QUERY[topic].test(question));
}

export function isSynthesisQuery(question: string): boolean {
  return synthesisTopics(question).length >= 2;
}

/** Keep the ranked order, then insert the best unused hit from each asked topic. */
export function diversifySources(question: string, hits: Ranked[], limit: number): Ranked[] {
  const topics = synthesisTopics(question);
  if (topics.length < 2 || !hits.length) return hits.slice(0, limit);
  const picked: Ranked[] = [];
  const seen = new Set<string>();
  const take = (hit: Ranked) => {
    if (seen.has(hit.chunk.id) || picked.length >= limit) return;
    seen.add(hit.chunk.id);
    picked.push(hit);
  };
  for (const topic of topics) {
    const hit = hits.find((item) => TOPIC_KIND[topic].has(item.chunk.kind) && !seen.has(item.chunk.id));
    if (hit) take(hit);
  }
  for (const hit of hits) take(hit);
  return picked;
}

export function synthesisPrompt(question: string, locale: "fa" | "en"): string {
  const topics = synthesisTopics(question);
  if (topics.length < 2) return "";
  const names = topics.join(", ");
  if (locale === "en") {
    return `PharmaVault synthesis block — this question asks for a multi-section R&D or regulatory answer covering: ${names}. Use a short heading for each of those topics. Cite only the numbered passages. If a topic has no passage, say that the Knowledge Base did not return a passage for it. Do not invent an ICH revision, a CTD module number or a numeric limit.`;
  }
  return `PharmaVault synthesis block — این پرسش یک پاسخ چندبخشی R&D یا رگولاتوری می‌خواهد که این موضوع‌ها را پوشش دهد: ${names}. برای هر موضوع یک عنوان کوتاه بنویسید. فقط گذرهای شماره‌دار را استناد کنید. اگر برای موضوعی گذری نیامده، بگویید Knowledge Base برای آن گذر نداده است. شماره بازنگری ICH، شماره ماژول CTD یا حد عددی نسازید.`;
}
