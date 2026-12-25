import { randomUUID } from "node:crypto";
import { databaseConfigured, db } from "@/lib/db";
import type { HistoryMessage } from "./types.ts";

/**
 * Saved PharmaVault AI conversations. Every query is scoped to the signed-in
 * user id. If DATABASE_URL is missing or the database fails, callers receive
 * an empty list or a null conversation and the live chat continues in memory.
 */

export const CONVERSATION_LIMIT = 50;
export const MESSAGE_LIMIT = 40;
export const TITLE_LIMIT = 80;
export const CONTENT_LIMIT = 8000;

export type SavedTurn = { role: "user" | "assistant"; content: string };

export type ConversationSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

export type ConversationRecord = ConversationSummary & {
  messages: SavedTurn[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isConversationId(value: string): boolean {
  return UUID.test(value);
}

export function conversationTitle(messages: SavedTurn[], fallback = "PharmaVault AI"): string {
  const first = messages.find((message) => message.role === "user")?.content.trim() ?? "";
  const title = first.replace(/\s+/g, " ").slice(0, TITLE_LIMIT);
  return title || fallback;
}

export function sanitizeTurns(input: unknown): SavedTurn[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MESSAGE_LIMIT) return null;
  const messages: SavedTurn[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const row = item as { role?: unknown; content?: unknown };
    if (row.role !== "user" && row.role !== "assistant") return null;
    if (typeof row.content !== "string") return null;
    const content = row.content.trim().slice(0, CONTENT_LIMIT);
    if (!content) return null;
    messages.push({ role: row.role, content });
  }
  return messages;
}

/** True only when the row belongs to this signed-in account. */
export function ownsConversation(row: { userId: string } | null, userId: string): boolean {
  return Boolean(row && userId && row.userId === userId);
}

export function asHistory(messages: SavedTurn[]): HistoryMessage[] {
  return messages.map((message) => ({ role: message.role, content: message.content }));
}

async function ready(): Promise<boolean> {
  if (!databaseConfigured()) return false;
  try {
    await db();
    return true;
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return false;
  }
}

export async function listConversations(userId: string): Promise<{ persisted: boolean; conversations: ConversationSummary[] }> {
  if (!(await ready())) return { persisted: false, conversations: [] };
  try {
    const { rows } = await (await db()).query<{ id: string; title: string; updated_at: Date }>(
      "select id, title, updated_at from ai_conversations where user_id = $1 order by updated_at desc limit $2",
      [userId, CONVERSATION_LIMIT],
    );
    return {
      persisted: true,
      conversations: rows.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at.toISOString() })),
    };
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return { persisted: false, conversations: [] };
  }
}

export async function loadConversation(userId: string, id: string): Promise<ConversationRecord | null> {
  if (!isConversationId(id) || !(await ready())) return null;
  try {
    const { rows } = await (await db()).query<{ id: string; user_id: string; title: string; messages: SavedTurn[]; updated_at: Date }>(
      "select id, user_id, title, messages, updated_at from ai_conversations where id = $1 and user_id = $2",
      [id, userId],
    );
    const row = rows[0];
    if (!ownsConversation(row ? { userId: String(row.user_id) } : null, userId) || !row) return null;
    const messages = sanitizeTurns(row.messages) ?? [];
    return { id: row.id, title: row.title, updatedAt: row.updated_at.toISOString(), messages };
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return null;
  }
}

export async function saveConversation(
  userId: string,
  input: { id?: string; title?: string; messages: SavedTurn[] },
): Promise<ConversationRecord | null> {
  if (!(await ready())) return null;
  const messages = sanitizeTurns(input.messages);
  if (!messages) return null;
  const title = (input.title?.trim() || conversationTitle(messages)).slice(0, TITLE_LIMIT);
  const id = input.id && isConversationId(input.id) ? input.id : randomUUID();
  try {
    const pool = await db();
    if (input.id && isConversationId(input.id)) {
      const updated = await pool.query<{ id: string; title: string; updated_at: Date }>(
        `update ai_conversations set title = $3, messages = $4::jsonb, updated_at = now()
         where id = $1 and user_id = $2
         returning id, title, updated_at`,
        [id, userId, title, JSON.stringify(messages)],
      );
      if (updated.rows[0]) {
        return { id, title: updated.rows[0].title, updatedAt: updated.rows[0].updated_at.toISOString(), messages };
      }
    }
    const count = await pool.query<{ n: string }>("select count(*)::text as n from ai_conversations where user_id = $1", [userId]);
    if (Number(count.rows[0]?.n ?? 0) >= CONVERSATION_LIMIT) {
      await pool.query(
        `delete from ai_conversations where id = (
           select id from ai_conversations where user_id = $1 order by updated_at asc limit 1
         ) and user_id = $1`,
        [userId],
      );
    }
    const inserted = await pool.query<{ id: string; title: string; updated_at: Date }>(
      `insert into ai_conversations (id, user_id, title, messages)
       values ($1, $2, $3, $4::jsonb)
       on conflict (id) do update set title = excluded.title, messages = excluded.messages, updated_at = now()
       where ai_conversations.user_id = $2
       returning id, title, updated_at`,
      [id, userId, title, JSON.stringify(messages)],
    );
    const row = inserted.rows[0];
    if (!row) return null;
    return { id: row.id, title: row.title, updatedAt: row.updated_at.toISOString(), messages };
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return null;
  }
}

export async function renameConversation(userId: string, id: string, title: string): Promise<ConversationSummary | null> {
  const clean = title.trim().slice(0, TITLE_LIMIT);
  if (!clean || !isConversationId(id) || !(await ready())) return null;
  try {
    const { rows } = await (await db()).query<{ id: string; title: string; updated_at: Date }>(
      `update ai_conversations set title = $3, updated_at = now()
       where id = $1 and user_id = $2
       returning id, title, updated_at`,
      [id, userId, clean],
    );
    const row = rows[0];
    return row ? { id: row.id, title: row.title, updatedAt: row.updated_at.toISOString() } : null;
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return null;
  }
}

export async function deleteConversation(userId: string, id: string): Promise<boolean> {
  if (!isConversationId(id) || !(await ready())) return false;
  try {
    const result = await (await db()).query("delete from ai_conversations where id = $1 and user_id = $2", [id, userId]);
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error("ai conversations", error instanceof Error ? error.name : "db");
    return false;
  }
}
