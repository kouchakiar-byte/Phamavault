import { PageHeader } from "@/components/page-header";
import { FreshnessBadge } from "@/components/pharmacy/freshness-badge";
import { PharmacyWorkspace } from "@/components/pharmacy/workspace";
import { Container } from "@/components/ui";
import { pharmacyPage } from "@/content/pharmacy";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";

export const generateMetadata = () => pageMetadata(pharmacyPage.title, pharmacyPage.lead, "pharmacy");

export default async function PharmacyPage() {
  const locale = await getLocale();
  return (
    <>
      <PageHeader locale={locale} section="pharmacy" title={pharmacyPage.title} lead={pharmacyPage.lead} />
      <Container className="space-y-8 py-12">
        <div className="space-y-3">
          <FreshnessBadge locale={locale} />
          <p className="rounded-xl border border-capsule-400/40 bg-capsule-400/10 px-4 py-3 text-sm leading-relaxed text-ink">
            {pharmacyPage.disclaimer[locale]}
          </p>
        </div>
        <PharmacyWorkspace locale={locale} />
      </Container>
    </>
  );
}
