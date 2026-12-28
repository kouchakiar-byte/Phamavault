import { pharmacyPage } from "@/content/pharmacy";
import type { Locale } from "@/i18n/config";
import { withReviewedMonth } from "@/lib/data-dates";

/** Consistent last-reviewed + official-source badge for pharmacy pages. */
export function FreshnessBadge({ locale }: { locale: Locale }) {
  return (
    <p className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-molecule-500/30 bg-molecule-50 px-3 py-1.5 text-xs font-semibold text-vault-900">
      <span>{pharmacyPage.freshness[locale]}</span>
      <span className="font-medium text-muted">{withReviewedMonth(pharmacyPage.reviewed[locale], "pharmacy", locale)}</span>
      <span className="font-normal text-muted">{pharmacyPage.officialRef[locale]}:</span>
      <bdi dir="ltr" className="font-normal text-muted">
        {pharmacyPage.officialRefList}
      </bdi>
    </p>
  );
}
