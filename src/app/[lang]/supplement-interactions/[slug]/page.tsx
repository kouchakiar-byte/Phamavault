import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimpleHeader } from "@/components/simple-header";
import { Container } from "@/components/ui";
import { ingredientPagesCopy as t } from "@/content/ingredient-pages";
import { siteConfig } from "@/content/site";
import { brandCheckCopy } from "@/content/supplement-brands";
import { bi, type Bi } from "@/i18n/bi";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { ingredientPage, ingredientPages, relatedPages, shortName, type IngredientPage } from "@/lib/ingredient-pages";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";
import { brandsWith } from "@/lib/supplement-brands";

const tone = {
  contraindicated: "bg-red-700 text-white",
  major: "bg-red-100 text-red-800",
  moderate: "bg-capsule-400/20 text-capsule-700",
  minor: "bg-molecule-50 text-molecule-700",
} as const;

/** Interactions shown with their advice; the rest name the medicine, severity, effect and source. */
const FULL = 3;

export function generateStaticParams() {
  return ingredientPages.map((p) => ({ slug: p.slug }));
}

const find = async (params: PageProps<"/[lang]/supplement-interactions/[slug]">["params"]) => {
  const page = ingredientPage((await params).slug);
  if (!page) notFound();
  return page;
};

const fill = (text: Bi, page: IngredientPage): Bi => {
  const one = (l: "en" | "fa") =>
    text[l]
      .replace("{name}", shortName(page.ingredient[l]))
      .replace("{n}", String(page.findings.length))
      .replace("{drugs}", page.findings[0]?.rule.drugs[l] ?? "");
  return bi(one("en"), one("fa"));
};

export async function generateMetadata({ params }: PageProps<"/[lang]/supplement-interactions/[slug]">): Promise<Metadata> {
  const page = await find(params);
  return pageMetadata(fill(t.pageTitle, page), fill(page.findings.length === 1 ? t.descriptionOne : t.description, page), `${t.path}/${page.slug}`);
}

export default async function IngredientInteractionsPage({ params }: PageProps<"/[lang]/supplement-interactions/[slug]">) {
  const [locale, page] = await Promise.all([getLocale(), find(params)]);
  const show = (s: string) => (locale === "fa" ? isolateLatin(s) : s);
  const title = fill(t.pageTitle, page);
  const brands = brandsWith(page.ingredient.id, 12);
  const related = relatedPages(page);
  const url = (path: string) => `${siteConfig.url}${href(locale, path)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      name: title[locale],
      description: fill(page.findings.length === 1 ? t.descriptionOne : t.description, page)[locale],
      url: url(`${t.path}/${page.slug}`),
      inLanguage: locale,
      about: { "@type": "DietarySupplement", name: page.ingredient[locale] },
      publisher: { "@type": "Organization", name: "PharmaVault", url: siteConfig.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "PharmaVault", item: url("") },
        { "@type": "ListItem", position: 2, name: t.title[locale], item: url(t.path) },
        { "@type": "ListItem", position: 3, name: title[locale], item: url(`${t.path}/${page.slug}`) },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SimpleHeader locale={locale} title={title} back={{ href: href(locale, t.path), label: t.all }} />
      <Container className="py-12">
        <article className="mx-auto max-w-3xl space-y-8">
          <p className="rounded-card border border-molecule-500/30 bg-molecule-50/60 p-5 text-lg leading-9 text-ink">{show(fill(page.findings.length === 1 ? t.summaryOne : t.summary, page)[locale])}</p>

          <div className="space-y-4">
            {page.findings.map(({ rule }, i) => (
              <section key={rule.id} className="rounded-card border border-line bg-white p-5 leading-8">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-bold text-vault-900">{show(rule.drugs[locale])}</h2>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[rule.severity]}`}>{brandCheckCopy.severity[rule.severity][locale]}</span>
                </div>
                <p>
                  <span className="font-semibold text-muted">{t.effect[locale]}: </span>
                  {show(rule.effect[locale])}
                </p>
                {rule.dose && <p className="text-sm text-muted">{show(rule.dose.note[locale])}</p>}
                {i < FULL && (
                  <p>
                    <span className="font-semibold text-muted">{t.action[locale]}: </span>
                    {show(rule.action[locale])}
                  </p>
                )}
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span className="text-muted">{t.refs[locale]}:</span>
                  {rule.refs
                    .filter((ref) => ref.supportsClaim !== false)
                    .map((ref) => (
                      <a key={ref.url} href={ref.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-molecule-700 hover:underline">
                        {ref.label} ↗
                      </a>
                    ))}
                </p>
              </section>
            ))}
          </div>

          <section className="rounded-card border border-capsule-400/40 bg-capsule-400/10 p-5">
            <h2 className="font-bold text-vault-900">{t.tool[locale]}</h2>
            <p className="mt-1 text-sm leading-7 text-ink">
              {t.toolText[locale]} {page.findings.length > FULL && t.more[locale]}
            </p>
            <Link href={href(locale, "pharmacy/supplements")} className="mt-3 inline-flex rounded-full bg-vault-900 px-5 py-2 text-sm font-semibold text-white hover:bg-vault-800">
              {t.tool[locale]}
            </Link>
          </section>

          {brands.names.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-vault-900">{t.brands[locale]}</h2>
              <p className="mt-1 text-sm text-muted">{t.brandsText[locale].replace("{n}", String(brands.total))}</p>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {brands.names.map((b) => (
                  <li key={b.en + b.fa} className="rounded-full border border-line bg-white px-3 py-1">
                    <bdi>{locale === "fa" ? b.fa || b.en : b.en || b.fa}</bdi>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-vault-900">{t.related[locale]}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={href(locale, `${t.path}/${r.slug}`)} className="text-molecule-700 hover:underline">
                      {show(fill(t.pageTitle, r)[locale])}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="rounded-xl border border-line bg-paper px-4 py-3 text-xs leading-relaxed text-ink">{t.note[locale]}</p>
        </article>
      </Container>
    </>
  );
}
