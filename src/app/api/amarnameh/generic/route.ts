import { getAmarnamehGeneric } from "@/lib/amarnameh";

/** GET /api/amarnameh/generic?code=02333 — one generic, loaded from its shard. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  const generic = await getAmarnamehGeneric(code);
  if (!generic) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(generic, { headers: { "Cache-Control": "public, max-age=300" } });
}
