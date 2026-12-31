import { aiCopy } from "@/content/ai";
import { getUser } from "@/lib/auth";
import { listConversations, sanitizeTurns, saveConversation } from "@/lib/ai/conversations";
import { allowApiOrigin } from "@/lib/mobile-api";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200) {
  return Response.json(body, { ...noStore, status });
}

function sameOrigin(request: Request): boolean {
  return allowApiOrigin(request);
}

/** Lists the signed-in account's saved PharmaVault AI conversations. */
export async function GET() {
  const user = await getUser().catch(() => null);
  if (!user) return json({ ok: false, code: "auth", message: aiCopy.auth.fa }, 401);
  const listed = await listConversations(user.id);
  return json({ ok: true, persisted: listed.persisted, conversations: listed.conversations });
}

/** Creates or updates a conversation owned by the signed-in account. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403);
  const user = await getUser().catch(() => null);
  if (!user) return json({ ok: false, code: "auth", message: aiCopy.auth.fa }, 401);
  let body: { id?: unknown; title?: unknown; messages?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  }
  const messages = sanitizeTurns(body.messages);
  if (!messages) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  const saved = await saveConversation(user.id, {
    id: typeof body.id === "string" ? body.id : undefined,
    title: typeof body.title === "string" ? body.title : undefined,
    messages,
  });
  if (!saved) return json({ ok: true, persisted: false, conversation: null });
  return json({ ok: true, persisted: true, conversation: saved });
}
