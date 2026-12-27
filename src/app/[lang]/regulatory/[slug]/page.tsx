import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { JumpNav } from "@/components/quality-blocks";
import { RegulatorySections } from "@/components/regulatory-sections";
import { Container } from "@/components/ui";
import { pillarBySlug, pillars, regulatoryHub } from "@/content/regulatory";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export function generateStaticParams() {
  return pillars.map((p) => ({ slug: p.slug }));
}

const find = async (params: PageProps<"/[lang]/regulatory/[slug]">["params"]) => {
  const { slug } = await params;
  const pillar = pillarBySlug[slug];
  if (!pillar) notFound();
  return pillar;
};

export async function generateMetadata({ params }: PageProps<"/[lang]/regulatory/[slug]">): Promise<Metadata> {
  const pillar = await find(params);
  return pageMetadata(pillar.title, pillar.lead, `regulatory/${pillar.slug}`);
}

export default async function RegulatoryPillarPage({ params }: PageProps<"/[lang]/regulatory/[slug]">) {
  const [locale, pillar] = await Promise.all([getLocale(), find(params)]);
  const lead = locale === "fa" ? { ...pillar.lead, fa: isolateLatin(pillar.lead.fa) } : pillar.lead;
  const title = locale === "fa" ? { ...pillar.title, fa: isolateLatin(pillar.title.fa) } : pillar.title;
  return (
    <>
      <PageHeader
        locale={locale}
        section="regulatory"
        title={title}
        lead={lead}
        back={{ href: href(locale, "regulatory"), label: regulatoryHub.back }}
      />
      <Container className="py-12">
        <JumpNav locale={locale} label={title[locale]} items={pillar.sections.map((s) => ({ id: s.id, label: s.title }))} />
        <RegulatorySections sections={pillar.sections} locale={locale} />
      </Container>
    </>
  );
}
