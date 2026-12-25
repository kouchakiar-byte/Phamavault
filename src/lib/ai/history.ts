import type { HistoryMessage } from "./types";

/** How many recent messages the server keeps. Older ones are dropped instead of rejecting the question. */
export const HISTORY_KEEP = 40;

/** Messages sent verbatim to the model. Older turns become a rolling summary. */
export const HISTORY_ACTIVE = 10;

/** The reader asked for the rest of an answer that hit the output limit. */
export function isContinuation(text: string): boolean {
  return /^(?:ادامه پاسخ|ادامهٔ پاسخ|continue the answer|continue)\s*[.!]?\s*$/i.test(text.trim());
}

const SHORT_FOLLOW = 220;

const FOLLOW_CUE =
  /^(?:و\s+|پس\s+|درباره|راجع به|what about|how about|and |also |same for|و برای|دوزش|پایداری|stability|dose)\b/i;

/** True when the latest user turn is a short follow-up that needs the previous subject. */
export function isShortFollowUp(text: string): boolean {
  const clean = text.trim();
  if (!clean || isContinuation(clean)) return false;
  if (clean.length < SHORT_FOLLOW) return true;
  return FOLLOW_CUE.test(clean) && clean.length < 280;
}

function subjectFrom(text: string): string {
  const latin = text.match(/\b[A-Z][A-Za-z0-9+\-]{2,}(?:\s+[A-Z][A-Za-z0-9+\-]{2,}){0,3}\b/g) ?? [];
  const codes = text.match(/\b(?:ICH\s+)?[QSEM]\d+[A-Z]?(?:\([^)]+\))?|\bUSP\s*<[^>]+>|\b\d+(?:[.,]\d+)?\s*(?:mg|g|mL|%)/gi) ?? [];
  const words = text
    .replace(/[^\p{L}\p{N}\s+\-]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 4)
    .slice(0, 12);
  return [...new Set([...latin, ...codes, ...words])].slice(0, 16).join(" ");
}

/**
 * Deterministic rewrite of a short follow-up. Pulls the subject from the previous
 * question and a slice of the previous answer. No extra model call.
 */
export function rewriteFollowUp(messages: HistoryMessage[]): string {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1];
  if (!latest) return "";
  if (!isShortFollowUp(latest.content) || users.length < 2) return latest.content;
  const prev = users[users.length - 2].content;
  const assistant = [...messages].reverse().find((message) => message.role === "assistant");
  const subject = subjectFrom(`${prev}\n${assistant?.content.slice(0, 400) ?? ""}`);
  return [subject, prev.slice(0, 400), latest.content].filter(Boolean).join("\n");
}

/**
 * Recent turns for retrieval. A short follow-up keeps the previous question and a slice of the
 * previous answer, so the next question stays on that topic. A new long question stands alone.
 */
export function retrievalText(messages: HistoryMessage[]): string {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1];
  if (!latest) return "";
  const rewritten = rewriteFollowUp(messages);
  const short = isShortFollowUp(latest.content);
  const prev = short && users.length > 1 ? users[users.length - 2].content.slice(0, 500) : "";
  const assistant = [...messages].reverse().find((message) => message.role === "assistant");
  const parts = [rewritten.slice(0, 2000) || latest.content.slice(0, 2000)];
  if (prev && !rewritten.includes(prev.slice(0, 80))) parts.unshift(prev);
  if (short && assistant) parts.push(assistant.content.slice(0, 500));
  return parts.join("\n");
}

const KEEP_LINE =
  /\b(?:API|tablet|capsule|HPLC|ICH|USP|limit|range|batch|stability|dissolution|assay)\b|قرص|کپسول|پایداری|انحلال|فرمول|حد |محدوده|\d+(?:[.,]\d+)?\s*(?:mg|g|mL|%|°C)/i;

/**
 * Compact deterministic summary of turns that fall outside the active window.
 * No model call, so the daily budget is unchanged.
 */
export function rollingSummary(messages: HistoryMessage[], active = HISTORY_ACTIVE): string {
  if (messages.length <= active) return "";
  const older = messages.slice(0, -active);
  const lines: string[] = [];
  for (const message of older) {
    const snippet = message.content.replace(/\s+/g, " ").trim().slice(0, 280);
    if (!snippet) continue;
    if (message.role === "user" || KEEP_LINE.test(snippet)) {
      lines.push(`${message.role === "user" ? "Q" : "A"}: ${snippet}`);
    }
    if (lines.length >= 12) break;
  }
  if (!lines.length) return "";
  return `Earlier conversation summary (constraints, APIs and decisions kept from older turns):\n${lines.join("\n")}`;
}

/** Text the router sees. A short follow-up is classified with the previous question, so it stays on that topic. */
export function routingText(messages: HistoryMessage[]): string {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1];
  if (!latest) return "";
  const prev = users.length > 1 ? users[users.length - 2].content : "";
  if (prev && isShortFollowUp(latest.content)) return `${prev}\n${latest.content}`;
  return latest.content;
}

/** Drops a trailing «ادامه پاسخ» so retrieval and the formula engine see the question being continued. */
export function contextMessages(messages: HistoryMessage[]): HistoryMessage[] {
  const last = messages[messages.length - 1];
  if (last && isContinuation(last.content) && messages.some((message) => message.role === "assistant")) return messages.slice(0, -1);
  return messages;
}

/** Validates chat history and keeps the newest messages when the client sends a long thread. */
export function parseHistory(value: unknown, keep = HISTORY_KEEP): HistoryMessage[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const tail = value.length > keep ? value.slice(-keep) : value;
  const out: HistoryMessage[] = [];
  for (const item of tail) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    out.push({ role, content: content.slice(0, 8000) });
  }
  if (out[out.length - 1]?.role !== "user") return null;
  return out;
}
