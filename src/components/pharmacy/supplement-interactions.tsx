"use client";

import { useState } from "react";
import { useGuestGate, useSettled } from "@/lib/use-guest-use";
import { GuestLimit } from "@/components/guest-limit";
import { supplementsCopy as t } from "@/content/pharmacy-tools";
import { brandCheckCopy } from "@/content/supplement-brands";
import { ingredientRules } from "@/data/supplement-rules";
import type { Locale } from "@/i18n/config";
import { ingredient } from "@/lib/supplement-check";
import { EvidenceGradeBadge, SupplementRefs } from "@/components/pharmacy/supplement-refs";

const tone = {
  contraindicated: "bg-red-700 text-white",
  major: "bg-red-100 text-red-800",
  moderate: "bg-capsule-400/20 text-capsule-700",
  minor: "bg-molecule-50 text-molecule-700",
} as const;

const norm = (s: string) => s.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[‌\s]+/g, " ").trim();

/** General rules from the same ingredient engine as the brand checker. */
export function SupplementInteractions({ locale }: { locale: Locale }) {
  const [q, setQ] = useState("");
  const query = norm(q);
  const settled = useSettled(query);
  const gate = useGuestGate("pharmacy", settled.length >= 2 ? `supplements:${settled}` : null);
  const waiting = query.length >= 2 && (settled !== query || gate === "pending");
  const blocked = query.length >= 2 && !waiting && gate === "blocked";
  const rows = ingredientRules.filter((r) => {
    if (!query) return true;
    const names = r.ing.flatMap((id) => {
      const item = ingredient(id);
      return [item.fa, item.en, ...(item.aka ?? [])];
    });
    return [r.drugs.fa, r.drugs.en, r.id, ...names].some((s) => norm(s).includes(query));
  });
  return (
    <div className="space-y-4">
      <label className="block text-xs font-medium text-muted">
        {t.search[locale]}
        <input className="field-input mt-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder[locale]} />
      </label>
      {blocked && <GuestLimit locale={locale} />}
      {!blocked && !waiting && rows.length === 0 && <p className="text-muted">{brandCheckCopy.nothing[locale]}</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {(blocked || waiting ? [] : rows).map((r) => (
          <article key={r.id} className="rounded-card border border-line bg-white p-4 text-sm leading-7">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-vault-900">{r.ing.map((id) => ingredient(id)[locale]).join(locale === "fa" ? "، " : ", ")}</h3>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[r.severity]}`}>{r.oralOnly ? `${brandCheckCopy.potentialSeverity[locale]}: ` : ""}{brandCheckCopy.severity[r.severity][locale]}</span>
            </div>
            {r.oralOnly && <p className="my-2 rounded-lg bg-amber-50 px-2 font-semibold text-amber-900">{brandCheckCopy.routeUnknown[locale]}</p>}
            <p className="mt-1"><EvidenceGradeBadge grade={r.grade} locale={locale} /></p>
            {r.primarySource !== "verified" && <p className="text-xs font-semibold text-amber-900">{r.primarySource}</p>}
            <p className="text-ink">
              <span className="font-semibold text-muted">{t.with[locale]}: </span>
              {r.drugs[locale]}
            </p>
            <p>
              <span className="font-semibold text-muted">{t.effect[locale]}: </span>
              {r.effect[locale]}
            </p>
            <p>
              <span className="font-semibold text-muted">{t.action[locale]}: </span>
              {r.action[locale]}
            </p>
            {r.dose && <p className="font-semibold text-amber-900">{r.dose.note[locale]}</p>}
            <SupplementRefs refs={r.refs} locale={locale} />
          </article>
        ))}
      </div>
    </div>
  );
}
