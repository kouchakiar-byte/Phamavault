import { beautyArticles } from "@/content/beauty-articles";
import { beautyStories } from "@/content/beauty";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Latest headlines for opt-in polling. No device token is stored. */
export async function GET(request: Request) {
  const articles = beautyArticles.slice(0, 5).map((article) => ({
    id: article.slug,
    title: article.title,
    date: article.date,
  }));
  const stories = beautyStories.slice(0, 5).map((story) => ({
    id: story.id,
    title: story.title,
    date: story.date,
  }));
  return mobileJson(request, { ok: true, version: "1", items: [...articles, ...stories] });
}
