import { searchAmarnameh } from "@/lib/amarnameh";

/** GET /api/amarnameh/search?q=پنتوپرازول — generic hits from the Amarnameh index. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const hits = await searchAmarnameh(q, 20);
  return Response.json({ q, hits }, { headers: { "Cache-Control": "public, max-age=300" } });
}
