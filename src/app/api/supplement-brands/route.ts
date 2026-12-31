import { getUser } from "@/lib/auth";
import { guestApiUse } from "@/lib/guest-api";
import { lockedSections } from "@/lib/site-search";
import { searchBrands } from "@/lib/supplement-brands";

/** GET /api/supplement-brands?q=livergol — licensed supplements and herbal products by the name on the box, company or IRC. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  if ((await lockedSections())("pharmacy")) {
    // Guests: each search is one free use of the pharmacy section.
    const guest = !(await getUser().catch(() => null));
    if (!guest || !(await guestApiUse("pharmacy", `supplement:${q}`))) return Response.json({ error: guest ? "guest" : "locked" }, { status: 403 });
  }
  return Response.json(searchBrands(q), { headers: { "Cache-Control": "private, max-age=300" } });
}
