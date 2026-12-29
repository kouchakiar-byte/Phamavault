import Link from "next/link";
import { contextualPharmacyLinks } from "@/lib/pharmacy-links";
import { leaflets } from "@/content/pharmacy-tools";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/paths";

const copy = {
  interactions: { en: "Check interactions", fa: "بررسی تداخل" },
  leaflet: { en: "Patient leaflet", fa: "بروشور بیمار" },
};

/** Direct links from a search hit to the interaction checker and matching leaflets. */
export function ContextLinks({
  term, locale, formEvidence = [], includeInteractions = true,
}: {
  term: string;
  locale: Locale;
  formEvidence?: readonly string[];
  includeInteractions?: boolean;
}) {
  const { drugId, leaflets: keys } = contextualPharmacyLinks(term, formEvidence);
  const interaction = includeInteractions && drugId;
  if (!interaction && keys.length === 0) return null;
  return (
    <p className="mt-2 flex flex-wrap gap-2 text-xs">
      {interaction && (
        <Link
          href={`${href(locale, "pharmacy/interactions")}?d=${drugId}`}
          className="rounded-full border border-line bg-white px-2.5 py-1 font-semibold text-molecule-700 hover:border-molecule-500"
        >
          {copy.interactions[locale]}
        </Link>
      )}
      {keys.map((key) => {
        const leaf = leaflets.find((l) => l.key === key);
        if (!leaf) return null;
        return (
          <Link
            key={key}
            href={`${href(locale, "pharmacy/leaflets")}#${key}`}
            className="rounded-full border border-line bg-white px-2.5 py-1 font-semibold text-molecule-700 hover:border-molecule-500"
          >
            {copy.leaflet[locale]}: {leaf.title[locale]}
          </Link>
        );
      })}
    </p>
  );
}
