import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { JumpNav, SubTitle } from "@/components/quality-blocks";
import { QcAreas } from "@/components/qc-sections";
import { QcHashRedirect } from "@/components/qc-hash-redirect";
import { LinkRow } from "@/components/regulatory-sections";
import { Container } from "@/components/ui";
import { qc } from "@/content/quality";
import { qcCategories, qcHub as hub } from "@/content/qc-hub";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(hub.title, hub.lead, "qc");

export default async function QcPage() {
  const locale = await getLocale();
  const t = (text: { en: string; fa: string }) => (locale === "fa" ? isolateLatin(text.fa) : text.en);
  return (
    <>
      <QcHashRedirect locale={locale} />
      <PageHeader locale={locale} section="qc" title={hub.title} lead={hub.lead} />
      <Container className="py-12">
        <p className="mb-8 rounded-card border-2 border-dashed border-molecule-400 bg-molecule-50 px-5 py-3.5 text-sm leading-relaxed text-molecule-700">{t(hub.note)}</p>
        <JumpNav
          locale={locale}
          label={t(hub.title)}
          items={[
            { id: "pillars", label: locale === "fa" ? { ...hub.pillarsTitle, fa: isolateLatin(hub.pillarsTitle.fa) } : hub.pillarsTitle },
            { id: "tools", label: locale === "fa" ? { ...hub.toolsTitle, fa: isolateLatin(hub.toolsTitle.fa) } : hub.toolsTitle },
            { id: "areas", label: locale === "fa" ? { ...hub.areasTitle, fa: isolateLatin(hub.areasTitle.fa) } : hub.areasTitle },
          ]}
        />

        <SubTitle id="pillars" text={hub.pillarsTitle} locale={locale} />
        <div className="grid gap-4 md:grid-cols-2">
          {qcCategories.map((p) => (
            <Link
              key={p.slug}
              href={href(locale, `qc/${p.slug}`)}
              className="group flex items-start gap-4 rounded-card border border-line bg-white p-5 transition hover:border-molecule-500 hover:shadow-md"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold text-vault-900">{t(p.title)}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{t(p.lead)}</span>
                <span className="mt-3 block text-xs leading-relaxed text-molecule-700">{p.highlights.map((h) => t(h)).join(" · ")}</span>
              </span>
              {locale === "fa" ? <ArrowLeft className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" /> : <ArrowRight className="mt-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" />}
            </Link>
          ))}
        </div>

        <SubTitle id="tools" text={hub.toolsTitle} locale={locale} />
        <LinkRow
          locale={locale}
          items={[
            { href: "tools", label: { en: "QC calculators: HPLC/UV, SST, f2, CU, KF, Q3C, Q3D", fa: "ماشین‌حساب‌های QC: HPLC/UV، SST، f2، CU، KF، Q3C، Q3D" } },
            { href: "coa-review", label: { en: "CoA review", fa: "بررسی CoA" } },
            { href: "coa-builder", label: { en: "CoA builder", fa: "ساخت CoA" } },
            { href: "free-handbooks/hplc", label: { en: "HPLC handbook", fa: "هندبوک HPLC" } },
            { href: "free-handbooks/gc", label: { en: "GC handbook", fa: "هندبوک GC" } },
            { href: "free-handbooks/oos", label: { en: "OOS handbook", fa: "هندبوک OOS" } },
            { href: "free-handbooks/validation", label: { en: "Analytical method validation handbook", fa: "هندبوک صحه‌گذاری روش آنالیز" } },
            { href: "free-handbooks/dissolution", label: { en: "Dissolution handbook", fa: "هندبوک Dissolution" } },
            { href: "references", label: { en: "General chapters", fa: "فصل‌های عمومی" } },
            { href: "regulatory/stability", label: { en: "Regulatory stability", fa: "پایداری رگولاتوری" } },
            { href: "qa", label: { en: "Quality assurance", fa: "تضمین کیفیت" } },
            { href: "qc/lab-operations#sops", label: { en: "QC SOP directory", fa: "فهرست SOPهای QC" } },
          ]}
        />

        <SubTitle id="areas" text={qc.areasTitle} locale={locale} />
        <QcAreas locale={locale} />
      </Container>
    </>
  );
}
