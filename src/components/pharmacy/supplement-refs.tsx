import type { Locale } from "@/i18n/config";
import { gradeCopy, gradeCriteria, type EvidenceGrade, type RuleRef } from "@/data/supplement-evidence";

const kindLabel: Record<RuleRef["kind"], { en: string; fa: string }> = {
  "fda-label": { en: "Label", fa: "برچسب" },
  smpc: { en: "SmPC", fa: "SmPC" },
  ods: { en: "NIH ODS", fa: "NIH ODS" },
  nccih: { en: "NCCIH", fa: "NCCIH" },
  "ema-hmpc": { en: "EMA HMPC", fa: "EMA HMPC" },
  cochrane: { en: "Cochrane", fa: "Cochrane" },
  article: { en: "Article", fa: "مقاله" },
  fda: { en: "FDA", fa: "FDA" },
  mskcc: { en: "MSKCC", fa: "MSKCC" },
  "pubmed-search": { en: "PubMed search", fa: "جست‌وجوی PubMed" },
  other: { en: "Source", fa: "منبع" },
};

const gradeTone: Record<EvidenceGrade, string> = {
  strong: "bg-molecule-50 text-molecule-700",
  moderate: "bg-capsule-400/20 text-capsule-700",
  weak: "bg-slate-100 text-slate-700",
};

export function EvidenceGradeBadge({ grade, locale }: { grade: EvidenceGrade; locale: Locale }) {
  return (
    <span
      title={gradeCriteria[grade][locale]}
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${gradeTone[grade]}`}
    >
      {locale === "fa" ? "شواهد" : "Evidence"}: {gradeCopy[grade][locale]}
    </span>
  );
}

export function SupplementRefs({ refs, locale }: { refs: RuleRef[]; locale: Locale }) {
  return (
    <ul className="mt-2 space-y-1 text-xs">
      {refs.map((ref) => (
        <li key={ref.url} className="leading-5">
          <span className="font-semibold text-muted">{kindLabel[ref.kind][locale]}: </span>
          <a href={ref.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-molecule-700 hover:underline">
            {ref.citation ?? ref.label} ↗
          </a>
          {ref.doi && (
            <a href={`https://doi.org/${ref.doi}`} target="_blank" rel="noopener noreferrer" dir="ltr" className="ms-2 text-molecule-700 hover:underline">
              DOI {ref.doi}
            </a>
          )}
          {ref.version && <span className="ms-2 text-muted" dir="ltr">{ref.version}</span>}
          {ref.supportsClaim === false && (
            <span className="ms-2 text-muted"> · {locale === "fa" ? "این پیوند تداخل این قاعده را ذکر نمی‌کند" : "This link does not state this rule’s interaction"}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
