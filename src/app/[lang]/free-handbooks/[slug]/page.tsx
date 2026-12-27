import bannerPhoto from "../../../../../public/pv-free-handbooks.webp";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { GatedHandbookDownload } from "@/components/handbook-archive";
import { HandbookDownload, handbookArchive, handbookArchiveItem, issueLabel } from "@/components/free-handbook-feature";
import { SimpleHeader } from "@/components/simple-header";
import { Container } from "@/components/ui";
import { freeHandbookCopy as t, freeHandbooks, isFreeHandbook, type FreeHandbook } from "@/content/free-handbooks";
import { copy, siteConfig } from "@/content/site";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export function generateStaticParams() {
  return freeHandbooks.map((h) => ({ slug: h.slug }));
}

const plain = (s: string) => s.replace(/[⁦-⁩]/g, "");

async function load(params: PageProps<"/[lang]/free-handbooks/[slug]">["params"]): Promise<FreeHandbook> {
  const { slug } = await params;
  const handbook = freeHandbooks.find((h) => h.slug === slug);
  if (!handbook) notFound();
  return handbook;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/free-handbooks/[slug]">): Promise<Metadata> {
  const [locale, handbook] = await Promise.all([getLocale(), load(params)]);
  const meta = await pageMetadata(handbook.title, handbook.subtitle, `free-handbooks/${handbook.slug}`);
  const image = handbook.cover;
  return {
    ...meta,
    title: handbook.title[locale],
    description: handbook.subtitle[locale],
    openGraph: {
      ...meta.openGraph,
      title: handbook.title[locale],
      description: handbook.subtitle[locale],
      images: [{ url: image.src, width: image.width, height: image.height, alt: handbook.coverAlt[locale] }],
    },
  };
}

export default async function FreeHandbookPage({ params }: PageProps<"/[lang]/free-handbooks/[slug]">) {
  const [locale, handbook] = await Promise.all([getLocale(), load(params)]);
  const isFree = isFreeHandbook(handbook);
  const archive = handbookArchive(locale);
  const item = handbookArchiveItem(handbook, locale);
  const links = {
    ...archive.links,
    loginHref: `${href(locale, "account/login")}?next=${encodeURIComponent(item.pageHref)}`,
  };
  const others = [...freeHandbooks].filter((h) => h.slug !== handbook.slug).sort((a, b) => a.issue - b.issue);
  const num = (n: number) => n.toLocaleString(locale === "fa" ? "fa-IR-u-nu-latn" : "en-US");
  const pageUrl = `${siteConfig.url}${item.pageHref}`;
  const image = handbook.cover.src.startsWith("http") ? handbook.cover.src : `${siteConfig.url}${handbook.cover.src}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Book",
      name: plain(handbook.title[locale]),
      description: plain(handbook.subtitle[locale]),
      inLanguage: "fa",
      image,
      url: pageUrl,
      datePublished: handbook.published,
      numberOfPages: handbook.pages,
      isAccessibleForFree: isFree,
      author: { "@type": "Organization", name: "PharmaVault" },
      publisher: { "@type": "Organization", name: "PharmaVault", url: siteConfig.url },
      hasPart: handbook.chapters.map((c, i) => ({ "@type": "Chapter", position: i + 1, name: plain(c[locale]) })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: copy.nav.home[locale], item: `${siteConfig.url}${href(locale)}` },
        { "@type": "ListItem", position: 2, name: t.pageTitle[locale], item: `${siteConfig.url}${href(locale, "free-handbooks")}` },
        { "@type": "ListItem", position: 3, name: plain(handbook.title[locale]), item: pageUrl },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SimpleHeader photo={bannerPhoto}
        locale={locale}
        eyebrow={t.eyebrow}
        title={{ en: handbook.title.en, fa: isolateLatin(handbook.title.fa) }}
        lead={{ en: handbook.subtitle.en, fa: isolateLatin(handbook.subtitle.fa) }}
        back={{ href: href(locale, "free-handbooks"), label: t.pageTitle }}
      >
        <p className="mt-4 text-sm font-bold text-capsule-400">{isolateLatin(issueLabel(handbook, locale))}</p>
      </SimpleHeader>

      <Container className="py-12 lg:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div>
            <div className="overflow-hidden rounded-xl shadow-xl shadow-vault-900/15 ring-1 ring-line">
              <Image src={handbook.cover} alt={handbook.coverAlt[locale]} sizes="288px" placeholder="blur" className="h-auto w-full" />
            </div>
            <p className="mt-4 text-sm text-muted">{item.size}</p>
            <div className="mt-4">
              {isFree ? (
                <HandbookDownload handbook={handbook} locale={locale} />
              ) : (
                <div className="space-y-3">
                  <p className="inline-flex items-center gap-1 rounded-full bg-capsule-400/15 px-2.5 py-0.5 text-xs font-bold text-capsule-700">
                    <Lock className="size-3" aria-hidden="true" />
                    {t.subscribers[locale]}
                  </p>
                  <GatedHandbookDownload item={item} labels={archive.labels} links={links} />
                </div>
              )}
            </div>
          </div>

          {handbook.chapters.length > 0 && (
            <section>
              <h2 className="text-2xl font-extrabold text-vault-900">{t.contents[locale]}</h2>
              <ol className="mt-6 grid gap-3 sm:grid-cols-2">
                {handbook.chapters.map((c, i) => (
                  <li key={c.en} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm shadow-vault-900/5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-vault-900 text-sm font-extrabold text-capsule-400">
                      {num(i + 1)}
                    </span>
                    <span className="text-sm font-bold leading-relaxed text-vault-900">{isolateLatin(c[locale]).replace(/(USP|ICH|Ph\. Eur\.)\s*<[^>]+>/g, (m) => `\u2066${m}\u2069`)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {handbook.slug === "tablet-defects" && (
          <section className="mt-10 rounded-card border border-line bg-white p-5">
            <h2 className="text-lg font-bold text-vault-900">{locale === "fa" ? "ابزارها و مراجع مرتبط" : "Related tools and references"}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {[
                ["tools/tablet-friability", locale === "fa" ? "فرسایش‌پذیری قرص" : "Tablet friability"],
                ["tools/tablet-tensile-strength", locale === "fa" ? "استحکام کششی قرص" : "Tablet tensile strength"],
                ["tools/carr-index-hausner", locale === "fa" ? "جریان‌پذیری پودر" : "Powder flow"],
                ["excipients", locale === "fa" ? "بانک مواد جانبی" : "Excipient bank"],
                ["suppliers", locale === "fa" ? "جست‌وجوی تأمین‌کننده" : "Supplier search"],
              ].map(([path, label]) => (
                <li key={path}>
                  <Link href={href(locale, path)} className="inline-flex rounded-full border border-line bg-paper px-3 py-1.5 text-sm font-semibold text-vault-900 hover:border-molecule-500">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {others.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-extrabold text-vault-900">{t.archiveTitle[locale]}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{t.archiveLead[locale]}</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {others.map((h) => {
                const free = isFreeHandbook(h);
                return (
                  <li key={h.slug}>
                    <Link href={href(locale, `free-handbooks/${h.slug}`)} className="group flex gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm shadow-vault-900/5 transition hover:border-capsule-400">
                      <Image src={h.cover} alt="" width={80} height={112} className="h-20 w-14 shrink-0 rounded-md object-cover ring-1 ring-line" />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-molecule-700">{isolateLatin(issueLabel(h, locale))}</span>
                        <span className="mt-1 block font-extrabold leading-snug text-vault-900 group-hover:underline">{isolateLatin(h.title[locale])}</span>
                        <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${free ? "bg-molecule-50 text-molecule-700" : "bg-capsule-400/15 text-capsule-700"}`}>
                          {free ? t.free[locale] : t.subscribers[locale]}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
