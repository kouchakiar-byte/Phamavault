import { PageHeader } from "@/components/page-header";
import { FreshnessBadge } from "@/components/pharmacy/freshness-badge";
import { SupplementBrandChecker } from "@/components/pharmacy/supplement-brand-checker";
import { SupplementInteractions } from "@/components/pharmacy/supplement-interactions";
import { SupplementStandards } from "@/components/pharmacy/supplement-standards";
import { Container } from "@/components/ui";
import { pharmacyPage } from "@/content/pharmacy";
import { supplementsCopy as t } from "@/content/pharmacy-tools";
import { brandCheckCopy as b } from "@/content/supplement-brands";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(b.title, b.lead, "pharmacy/supplements");

export default async function SupplementsPage() {
  const locale = await getLocale();
  return (
    <>
      <PageHeader locale={locale} section="pharmacy" title={b.title} lead={b.lead} back={{ href: href(locale, "pharmacy"), label: pharmacyPage.title }} />
      <Container className="space-y-6 py-12">
        <FreshnessBadge locale={locale} />
        <SupplementStandards locale={locale} />
        <p className="rounded-xl border border-capsule-400/40 bg-capsule-400/10 px-4 py-3 text-sm leading-relaxed text-ink">{t.note[locale]}</p>
        <SupplementBrandChecker locale={locale} />
        <section className="space-y-4 border-t border-line pt-8">
          <h2 className="text-2xl font-bold text-vault-900">{b.general[locale]}</h2>
          <p className="text-muted">{t.lead[locale]}</p>
          <SupplementInteractions locale={locale} />
        </section>
      </Container>
    </>
  );
}
