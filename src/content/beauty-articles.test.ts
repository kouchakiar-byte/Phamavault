import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { beautyArticleBySlug, beautyArticles } from "./beauty-articles.ts";

const article = beautyArticleBySlug("melasma-tranexamic-acid");
const magazine = readFileSync(new URL("../components/beauty-magazine.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[lang]/beauty/[slug]/page.tsx", import.meta.url), "utf8");

test("melasma article keeps a stable slug, 33 references and the hydroquinone caution", () => {
  assert.ok(article);
  assert.equal(article.slug, "melasma-tranexamic-acid");
  assert.equal(article.date, "2026-12-31");
  assert.equal(article.references.length, 33);
  assert.match(article.blocks.map((block) => ("text" in block ? block.text : "")).join("\n"), /نیازمند تأیید/);
  assert.match(readFileSync(new URL("../components/beauty-article.tsx", import.meta.url), "utf8"), /bv-caution/);
  assert.match(article.references[29], /نیازمند تأیید/);
  const dumped = JSON.stringify(article);
  assert.doesNotMatch(dumped, /پیش‌نویس برای مجله فارمابیوتی/);
  assert.doesNotMatch(dumped, /در انتظار تأیید علیرضا کوچکی/);
  assert.doesNotMatch(dumped, /ChatGPT|Claude|Grok|OpenAI|Anthropic/i);
  assert.equal(beautyArticles.length, 1);
});

test("magazine archive links to the article and sitemap lists the beauty URLs", () => {
  assert.match(magazine, /\/fa\/beauty\/"\+a\.slug/);
  assert.match(sitemap, /path: "beauty"/);
  assert.match(sitemap, /beauty\/\$\{article\.slug\}/);
  assert.match(page, /"@type": "Article"/);
  assert.match(page, /PharmaVault editorial team/);
});
