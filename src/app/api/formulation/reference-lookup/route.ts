import { lookupReference } from "@/lib/reference-lookup";
import { getUser } from "@/lib/auth";
import { guestApiUse } from "@/lib/guest-api";
import { lockedSections } from "@/lib/site-search";

/** GET /api/formulation/reference-lookup?q=Mounjaro — curated FDA PI match plus live openFDA / DailyMed labels. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 80).trim();
  if (q.length < 2) return Response.json({ error: "query" }, { status: 400, headers: { "Cache-Control": "private, no-store" } });
  if ((await lockedSections())("formulation")) {
    const guest = !(await getUser().catch(() => null));
    if (!guest || !(await guestApiUse("formulation", `refl:${q}`))) return Response.json({ error: guest ? "guest" : "locked" }, { status: 403 });
  }
  const live = url.searchParams.get("live") !== "0";
  const result = await lookupReference(q, { live });
  return Response.json(result, { headers: { "Cache-Control": "private, max-age=3600" } });
}
