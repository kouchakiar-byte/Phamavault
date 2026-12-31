import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BeautyArticleView } from "@/components/beauty-article";
import { beautyArticleBySlug, beautyArticles } from "@/content/beauty-articles";
import { siteConfig } from "@/content/site";
import { bi } from "@/i18n/bi";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return beautyArticles.map((article) => ({ slug: article.slug }));
}

async function load(params: PageProps<"/[lang]/beauty/[slug]">["params"]) {
  const { slug } = await params;
  const article = beautyArticleBySlug(slug);
  if (!article) notFound();
  return article;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/beauty/[slug]">): Promise<Metadata> {
  const article = await load(params);
  const meta = await pageMetadata(bi(article.title, article.title), bi(article.description, article.description), `beauty/${article.slug}`, true);
  return {
    ...meta,
    title: article.title,
    description: article.description,
    openGraph: {
      ...meta.openGraph,
      title: article.title,
      description: article.description,
      type: "article",
      publishedTime: article.date,
      authors: [article.author],
      url: `/fa/beauty/${article.slug}`,
    },
  };
}

export default async function BeautyArticlePage({ params }: PageProps<"/[lang]/beauty/[slug]">) {
  const article = await load(params);
  const pageUrl = `${siteConfig.url}/fa/beauty/${article.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    inLanguage: "fa",
    datePublished: article.date,
    dateModified: article.date,
    author: { "@type": "Organization", name: "PharmaVault editorial team" },
    publisher: { "@type": "Organization", name: "PharmaVault", url: siteConfig.url },
    mainEntityOfPage: pageUrl,
    url: pageUrl,
    image: `${siteConfig.url}/beauty/${article.image}.webp`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BeautyArticleView article={article} />
    </>
  );
}
