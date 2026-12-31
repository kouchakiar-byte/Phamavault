import { createHash } from "node:crypto";
import { beautyArticles } from "@/content/beauty-articles";
import { beautyStories } from "@/content/beauty";
import { calculationGroups, calculationRefs, calculations } from "@/content/calculations";
import { navGroups } from "@/content/nav-groups";
import { drugs } from "@/data/interactions";
import { ingredientRules } from "@/data/supplement-rules";
import { calcDefaults } from "@/lib/calc/defaults";
import { calcFields } from "@/lib/calc/fields";

export const MOBILE_CONTENT_VERSION = "1";

function navPayload() {
  return navGroups.map((group) => ({
    key: group.key,
    title: group.title,
    href: group.href ?? null,
    items: group.items.map((item) => ({
      key: item.key,
      href: item.href ?? null,
      absoluteHref: item.absoluteHref ?? null,
      label: item.label,
      comingSoon: Boolean(item.comingSoon),
    })),
  }));
}

function newsPayload() {
  return {
    articles: beautyArticles.map((article) => ({
      slug: article.slug,
      category: article.category,
      date: article.date,
      dateFa: article.dateFa,
      title: article.title,
      description: article.description,
      intro: article.intro,
    })),
    stories: beautyStories.map((story) => ({
      id: story.id,
      category: story.category,
      date: "date" in story ? story.date ?? null : null,
      title: story.title,
      intro: story.intro,
    })),
  };
}

function calculatorPayload() {
  return {
    groups: calculationGroups,
    items: calculations.map((calc) => ({
      key: calc.key,
      group: calc.group,
      label: calc.label,
      title: calc.title,
      equation: calc.equation,
      refs: calculationRefs[calc.key],
      fields: calcFields[calc.key] ?? [],
    })),
    defaults: calcDefaults,
  };
}

function pharmacyPayload() {
  return {
    drugs: drugs.map((drug) => ({ id: drug.id, en: drug.en, fa: drug.fa, aliases: drug.aliases ?? [] })),
    supplements: ingredientRules.map((rule) => ({
      id: rule.id,
      ingredients: rule.ing,
      drugs: rule.drugs,
      severity: rule.severity,
      evidence: rule.evidence,
      grade: rule.grade,
      primarySource: rule.primarySource,
      effect: rule.effect,
      action: rule.action,
      oralOnly: Boolean(rule.oralOnly),
      refs: rule.refs.map((ref) => ({ label: ref.label, url: ref.url, citation: ref.citation ?? null })),
    })),
  };
}

export function mobileContentBundle() {
  const body = {
    version: MOBILE_CONTENT_VERSION,
    nav: navPayload(),
    news: newsPayload(),
    calculators: calculatorPayload(),
    pharmacy: pharmacyPayload(),
  };
  const revision = createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  return { ...body, revision };
}

export type MobileContentBundle = ReturnType<typeof mobileContentBundle>;
