import { aiCopy } from "@/content/ai";
import { getUser } from "@/lib/auth";
import { deleteConversation, loadConversation, renameConversation } from "@/lib/ai/conversations";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

function json(body: unknown, status = 200) {
  return Response.json(body, { ...noStore, status });
}

function sameOrigin(request: Request): boolean {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Loads one conversation. The query is scoped to the signed-in account. */
export async function GET(_request: Request, ctx: RouteContext<"/api/ai/conversations/[id]">) {
  const user = await getUser().catch(() => null);
  if (!user) return json({ ok: false, code: "auth", message: aiCopy.auth.fa }, 401);
  const { id } = await ctx.params;
  const conversation = await loadConversation(user.id, id);
  if (!conversation) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 404);
  return json({ ok: true, conversation });
}

/** Renames a conversation owned by the signed-in account. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/ai/conversations/[id]">) {
  if (!sameOrigin(request)) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403);
  const user = await getUser().catch(() => null);
  if (!user) return json({ ok: false, code: "auth", message: aiCopy.auth.fa }, 401);
  const { id } = await ctx.params;
  let body: { title?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  }
  if (typeof body.title !== "string") return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 400);
  const renamed = await renameConversation(user.id, id, body.title);
  if (!renamed) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 404);
  return json({ ok: true, conversation: renamed });
}

/** Deletes a conversation owned by the signed-in account. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/ai/conversations/[id]">) {
  if (!sameOrigin(request)) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 403);
  const user = await getUser().catch(() => null);
  if (!user) return json({ ok: false, code: "auth", message: aiCopy.auth.fa }, 401);
  const { id } = await ctx.params;
  const removed = await deleteConversation(user.id, id);
  if (!removed) return json({ ok: false, code: "bad_request", message: aiCopy.badRequest.fa }, 404);
  return json({ ok: true });
}
