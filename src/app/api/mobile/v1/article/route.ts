import { beautyArticles } from "@/content/beauty-articles";
import { beautyStories } from "@/content/beauty";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Full magazine article or news story for offline reading in the app. */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  const article = beautyArticles.find((item) => item.slug === slug);
  if (article) return mobileJson(request, { ok: true, version: "1", kind: "article", article });
  const story = beautyStories.find((item) => item.id === slug);
  if (story) return mobileJson(request, { ok: true, version: "1", kind: "story", story });
  return mobileJson(request, { ok: false, code: "missing" }, 404);
}
