import type { MetadataRoute } from "next";
import { issues } from "@/content/weekly";
import { beautyArticles } from "@/content/beauty-articles";
import { freeHandbooks } from "@/content/free-handbooks";
import { sections } from "@/content/sections";
import { calculationPath, calculations, calculationsReviewed } from "@/content/calculations";
import { ingredientPagesCopy } from "@/content/ingredient-pages";
import { questions, questionsWritten } from "@/content/questions";
import { siteConfig } from "@/content/site";
import { excipients, generalChapters, sops } from "@/data";
import dates from "@/data/data-dates.json";
import { locales } from "@/i18n/config";
import { chapterSlug } from "@/lib/chapter-slug";
import { excipientSlug } from "@/lib/excipient-slug";
import { ingredientPages } from "@/lib/ingredient-pages";

/** Publication day of a handbook page, or the content date of a database that has one. */
function lastModifiedFor(path: string): string | undefined {
  if (path === "weekly") return issues[0].date;
  const issue = freeHandbooks.find((h) => path === `free-handbooks/${h.slug}`);
  if (issue) return issue.published;
  if (path === "free-handbooks") return freeHandbooks.reduce((max, h) => (h.published > max ? h.published : max), freeHandbooks[0].published);
  if (path === "suppliers" || path.startsWith("suppliers/")) return dates.suppliers;
  if (path === "materials" || path.startsWith("materials/")) return dates.materials;
  if (path === "pharmacy" || path.startsWith("pharmacy/") || path.startsWith(ingredientPagesCopy.path)) return dates.pharmacy;
  if (path === "references" || path.startsWith("references/")) return dates.references;
  if (path === "tools" || path.startsWith("tools/")) return calculationsReviewed;
  if (path === "questions" || path.startsWith("questions/")) return questionsWritten;
  if (path === "beauty") return beautyArticles.reduce((max, article) => (article.date > max ? article.date : max), beautyArticles[0]?.date ?? "") || undefined;
  const beauty = beautyArticles.find((article) => path === `beauty/${article.slug}`);
  if (beauty) return beauty.date;
  return undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  // `fa`: Persian-only pages, listed once at their Persian address.
  const entries: { path: string; priority: number; changeFrequency: "weekly" | "monthly"; fa?: boolean }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "weekly", priority: 0.9, changeFrequency: "weekly", fa: true },
    { path: "beauty", priority: 0.8, changeFrequency: "weekly", fa: true },
    ...beautyArticles.map((article) => ({ path: `beauty/${article.slug}`, priority: 0.7, changeFrequency: "monthly" as const, fa: true })),
    ...["references", "references/general-chapters", "regulatory/bioequivalence", "regulatory/ctd", "regulatory/api", "regulatory/development", "regulatory/stability", "regulatory/impurities", "regulatory/methods", "regulatory/lifecycle", "qc/specifications-physicochemical", "qc/analytical-methods", "qc/impurities", "qc/stability", "qc/microbiology-sterile", "qc/lab-operations", "formulation/compatibility", "materials/salt-forms", "materials/solubility", "qa/forms", "tools", "ai", "free-handbooks", "pharmacy/interactions", ingredientPagesCopy.path, "pharmacy/leaflets", "pharmacy/pediatric-dose", "pharmacy/supplements", "coa-review", "coa-builder", "questions", "interview", "lab-brands", "bd"].map((path) => ({ path, priority: 0.9, changeFrequency: "weekly" as const })),
    ...freeHandbooks.map((h) => ({ path: `free-handbooks/${h.slug}`, priority: 0.8, changeFrequency: "monthly" as const })),
    ...sections
      .filter((s) => !s.href.startsWith("#") && s.href !== "tools")
      .map((s) => ({ path: s.href, priority: 0.8, changeFrequency: "weekly" as const })),
    ...excipients.items.map((x) => ({ path: `excipients/${excipientSlug(x.name)}`, priority: 0.7, changeFrequency: "monthly" as const })),
    ...generalChapters.items.map((c) => ({ path: `references/general-chapters/${chapterSlug(c.ph, c.code)}`, priority: 0.6, changeFrequency: "monthly" as const })),
    ...sops.items.filter((s) => s.text).map((s) => ({ path: `qa/${s.code.toLowerCase()}`, priority: 0.6, changeFrequency: "monthly" as const, fa: true })),
    ...ingredientPages.map((p) => ({ path: `${ingredientPagesCopy.path}/${p.slug}`, priority: 0.8, changeFrequency: "monthly" as const })),
    ...questions.map((q) => ({ path: `questions/${q.slug}`, priority: 0.7, changeFrequency: "monthly" as const })),
    ...calculations.map((c) => ({ path: calculationPath(c.key), priority: 0.8, changeFrequency: "monthly" as const })),
    ...["about", "contact", "terms", "privacy", "privacy-app"].map((path) => ({ path, priority: 0.3, changeFrequency: "monthly" as const })),
  ];
  const url = (locale: string, path: string) => `${siteConfig.url}/${locale}${path ? `/${path}` : ""}`;
  const seen = new Set<string>();
  return locales.flatMap((locale) =>
    entries
      .filter((e) => (!e.fa || locale === "fa") && !seen.has(`${locale}/${e.path}`) && seen.add(`${locale}/${e.path}`))
      .map((e) => {
        const lastModified = lastModifiedFor(e.path);
        return {
          url: url(locale, e.path),
          changeFrequency: e.changeFrequency,
          priority: locale === "fa" ? e.priority : Math.round(e.priority * 9) / 10,
          ...(lastModified ? { lastModified } : {}),
          ...(e.fa
            ? {}
            : { alternates: { languages: { ...Object.fromEntries(locales.map((l) => [l, url(l, e.path)])), "x-default": url("fa", e.path) } } }),
        };
      }),
  );
}
