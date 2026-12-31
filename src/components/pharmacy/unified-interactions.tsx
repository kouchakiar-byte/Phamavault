"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { InteractionSearchBox } from "@/components/pharmacy/interaction-checker";
import { interactionsCopy as t } from "@/content/pharmacy";
import { supplementsCopy } from "@/content/pharmacy-tools";
import { brandCheckCopy } from "@/content/supplement-brands";
import type { Locale } from "@/i18n/config";
import { ingredient } from "@/lib/supplement-check";
import { searchUnified } from "@/lib/unified-interactions";
import { href } from "@/lib/paths";

/** Counter search that shows drug–drug results and matching supplement / herbal rules together. */
export function UnifiedInteractions({ locale }: { locale: Locale }) {
  const [q, setQ] = useState("");
  const hit = useMemo(() => (q.trim().length >= 2 ? searchUnified(q) : null), [q]);
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted">{t.unifiedLead[locale]}</p>
      <label className="block text-xs font-medium text-muted">
        {supplementsCopy.search[locale]}
        <input
          className="field-input mt-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.placeholder[locale]}
        />
      </label>
      {hit && hit.pairs.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-vault-900">{t.title[locale]}</h3>
          <ul className="space-y-2">
            {hit.pairs.map(({ a, b, rules }) => (
              <li key={`${a.id}-${b.id}`} className="rounded-card border border-line bg-white p-4 text-sm leading-7">
                <p className="font-bold text-vault-900">
                  {locale === "fa" ? a.fa : a.en} + {locale === "fa" ? b.fa : b.en}
                  <span className="ms-2 text-xs font-semibold text-capsule-700">{rules[0].oralOnly ? `${brandCheckCopy.potentialSeverity[locale]}: ` : ""}{t.severity[rules[0].severity][locale]}</span>
                </p>
                {rules[0].oralOnly && <p className="font-semibold text-amber-900">{brandCheckCopy.routeUnknown[locale]}</p>}
                <p>{rules[0].effect[locale]}</p>
                <p className="text-muted">{rules[0].management[locale]}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hit && hit.supplements.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-vault-900">{t.supplementsHeading[locale]}</h3>
          <ul className="grid gap-3 lg:grid-cols-2">
            {hit.supplements.map((r) => (
              <li key={r.id} className="rounded-card border border-line bg-white p-4 text-sm leading-7">
                <p className="font-bold text-vault-900">{r.drugs[locale]} <span className="text-xs font-semibold text-capsule-700">{r.oralOnly ? `${brandCheckCopy.potentialSeverity[locale]}: ` : ""}{brandCheckCopy.severity[r.severity][locale]}</span></p>
                <p className="text-ink">
                  <span className="font-semibold text-muted">{supplementsCopy.with[locale]}: </span>
                  {r.ing.map((id) => ingredient(id)[locale]).join(locale === "fa" ? "، " : ", ")}
                </p>
                {r.oralOnly && <p className="font-semibold text-amber-900">{brandCheckCopy.routeUnknown[locale]}</p>}
                {r.dose && <p className="font-semibold text-amber-900">{r.dose.note[locale]}</p>}
                <p>{r.effect[locale]}</p>
                <p>{r.action[locale]}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <InteractionSearchBox locale={locale} />
      <p className="text-sm">
        <Link href={href(locale, "pharmacy/supplements")} className="font-semibold text-molecule-700 hover:underline">
          {t.openSupplements[locale]}
        </Link>
        {" · "}
        <Link href={href(locale, "pharmacy/interactions")} className="font-semibold text-molecule-700 hover:underline">
          {t.open[locale]}
        </Link>
      </p>
    </div>
  );
}
