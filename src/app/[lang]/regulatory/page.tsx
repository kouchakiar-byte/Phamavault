import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CtdTree } from "@/components/ctd-tree";
import { IchTable } from "@/components/ich-table";
import { PageHeader } from "@/components/page-header";
import { JumpNav, SubTitle } from "@/components/quality-blocks";
import { LinkRow, RegulatorySections } from "@/components/regulatory-sections";
import { Container } from "@/components/ui";
import { be } from "@/content/bioequivalence";
import { pages } from "@/content/pages";
import { foundations, officialSources, pillars, regulatoryHub as hub } from "@/content/regulatory";
import { regulatory } from "@/data";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(hub.title, hub.lead, "regulatory");

export default async function RegulatoryPage() {
  const locale = await getLocale();
  const t = (text: { en: string; fa: string }) => (locale === "fa" ? isolateLatin(text.fa) : text.en);
  return (
    <>
      <PageHeader locale={locale} section="regulatory" title={hub.title} lead={hub.lead} />
      <Container className="py-12">
        <p className="mb-8 rounded-card border-2 border-dashed border-molecule-400 bg-molecule-50 px-5 py-3.5 text-sm leading-relaxed text-molecule-700">{t(hub.note)}</p>
        <JumpNav
          locale={locale}
          label={t(hub.title)}
          items={[
            { id: "pillars", label: hub.pillarsTitle },
            { id: "foundations", label: hub.foundationsTitle },
            { id: "ich", label: hub.ichTitle },
            { id: "ctd", label: pages.regulatory.ctd },
            { id: "refs", label: hub.refsTitle },
          ]}
        />

        <SubTitle id="pillars" text={hub.pillarsTitle} locale={locale} />
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href={href(locale, "regulatory/bioequivalence")}
            className="group flex items-start gap-4 rounded-card border border-molecule-400/60 bg-gradient-to-l from-molecule-50 to-white p-5 transition hover:border-molecule-500 hover:shadow-md"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold text-vault-900">{be.title[locale]}</span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">{be.lead[locale]}</span>
            </span>
            {locale === "fa" ? <ArrowLeft className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" /> : <ArrowRight className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" />}
          </Link>
          {pillars.map((p) => (
            <Link
              key={p.slug}
              href={href(locale, `regulatory/${p.slug}`)}
              className="group flex items-start gap-4 rounded-card border border-line bg-white p-5 transition hover:border-molecule-500 hover:shadow-md"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold text-vault-900">{t(p.title)}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{t(p.lead)}</span>
              </span>
              {locale === "fa" ? <ArrowLeft className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" /> : <ArrowRight className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" />}
            </Link>
          ))}
        </div>

        <div className="mt-4">
          <SubTitle id="foundations" text={hub.foundationsTitle} locale={locale} />
          <RegulatorySections sections={foundations} locale={locale} />
        </div>

        <SubTitle id="ich" text={hub.ichTitle} locale={locale} lead={hub.ichLead} />
        <IchTable locale={locale} rows={regulatory.ich} />

        <SubTitle id="ctd" text={pages.regulatory.ctd} locale={locale} />
        <CtdTree modules={regulatory.ctd} locale={locale} />
        <p className="mt-4">
          <Link href={href(locale, "regulatory/ctd")} className="text-sm font-medium text-molecule-700 hover:underline">
            {t(pillars[0].title)}
          </Link>
        </p>

        <SubTitle id="refs" text={hub.refsTitle} locale={locale} />
        <ul className="space-y-2 text-sm leading-relaxed">
          {officialSources.map((s) => (
            <li key={s.url}>
              <a href={s.url} className="font-medium text-molecule-700 hover:underline" target="_blank" rel="noreferrer" dir="ltr">
                {s.label}
              </a>
              <span className="text-muted"> — {t(s.note)}</span>
            </li>
          ))}
        </ul>
        <LinkRow
          locale={locale}
          items={[
            { href: "qc", label: { en: "Quality control", fa: "کنترل کیفیت" } },
            { href: "qa", label: { en: "Quality assurance", fa: "تضمین کیفیت" } },
            { href: "qa/qc-022", label: { en: "SOP QC-022", fa: "SOP QC-022" } },
            { href: "free-handbooks/validation", label: { en: "Validation handbook", fa: "هندبوک Validation" } },
            { href: "references", label: { en: "References", fa: "رفرنس‌ها" } },
          ]}
        />
      </Container>
    </>
  );
}
