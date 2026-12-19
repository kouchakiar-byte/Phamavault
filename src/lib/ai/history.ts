import type { HistoryMessage } from "./types";

/** How many recent messages the server keeps. Older ones are dropped instead of rejecting the question. */
export const HISTORY_KEEP = 24;

/** The reader asked for the rest of an answer that hit the output limit. */
export function isContinuation(text: string): boolean {
  return /^(?:ادامه پاسخ|ادامهٔ پاسخ|continue the answer|continue)\s*[.!]?\s*$/i.test(text.trim());
}

const SHORT_FOLLOW = 220;

/**
 * Recent turns for retrieval. A short follow-up keeps the previous question and a slice of the
 * previous answer, so the next question stays on that topic. A new long question stands alone.
 */
export function retrievalText(messages: HistoryMessage[]): string {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1];
  if (!latest) return "";
  const short = latest.content.trim().length < SHORT_FOLLOW;
  const prev = short && users.length > 1 ? users[users.length - 2].content.slice(0, 500) : "";
  const assistant = [...messages].reverse().find((message) => message.role === "assistant");
  const parts = [latest.content.slice(0, 2000)];
  if (prev) parts.unshift(prev);
  if (short && assistant) parts.push(assistant.content.slice(0, 500));
  return parts.join("\n");
}

/** Text the router sees. A short follow-up is classified with the previous question, so it stays on that topic. */
export function routingText(messages: HistoryMessage[]): string {
  const users = messages.filter((message) => message.role === "user" && !isContinuation(message.content));
  const latest = users[users.length - 1];
  if (!latest) return "";
  const prev = users.length > 1 ? users[users.length - 2].content : "";
  if (prev && latest.content.trim().length < SHORT_FOLLOW) return `${prev}\n${latest.content}`;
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
