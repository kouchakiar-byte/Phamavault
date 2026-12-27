import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { JumpNav } from "@/components/quality-blocks";
import { QcSections } from "@/components/qc-sections";
import { Container } from "@/components/ui";
import { qcCategories, qcCategoryBySlug, qcHub } from "@/content/qc-hub";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export function generateStaticParams() {
  return qcCategories.map((p) => ({ slug: p.slug }));
}

const find = async (params: PageProps<"/[lang]/qc/[slug]">["params"]) => {
  const { slug } = await params;
  const category = qcCategoryBySlug[slug];
  if (!category) notFound();
  return category;
};

export async function generateMetadata({ params }: PageProps<"/[lang]/qc/[slug]">): Promise<Metadata> {
  const category = await find(params);
  return pageMetadata(category.title, category.lead, `qc/${category.slug}`);
}

export default async function QcCategoryPage({ params }: PageProps<"/[lang]/qc/[slug]">) {
  const [locale, category] = await Promise.all([getLocale(), find(params)]);
  const lead = locale === "fa" ? { ...category.lead, fa: isolateLatin(category.lead.fa) } : category.lead;
  const title = locale === "fa" ? { ...category.title, fa: isolateLatin(category.title.fa) } : category.title;
  return (
    <>
      <PageHeader locale={locale} section="qc" title={title} lead={lead} back={{ href: href(locale, "qc"), label: qcHub.back }} />
      <Container className="py-12">
        <JumpNav
          locale={locale}
          label={title[locale]}
          items={category.sections.map((s) => ({ id: s.id, label: locale === "fa" ? { ...s.label, fa: isolateLatin(s.label.fa) } : s.label }))}
        />
        <QcSections slug={category.slug} locale={locale} />
      </Container>
    </>
  );
}
