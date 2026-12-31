"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { amarnamehPage as t, marketStatusText } from "@/content/amarnameh";
import type { AmarnamehCatalog, GenericRecord, SearchHit } from "@/lib/amarnameh";
import type { Locale } from "@/i18n/config";
import { isolateLatin } from "@/lib/bidi";
import { formatNumber } from "@/lib/format";

type Props = { locale: Locale; catalog: AmarnamehCatalog };

const tx = (locale: Locale, text: { en: string; fa: string }) => (locale === "fa" ? isolateLatin(text.fa) : text.en);

function hemmat(irr: number) {
  return (Math.round((irr / 1e13) * 100) / 100).toFixed(2);
}

function billion(irr: number) {
  return irr / 1e9;
}

export function AmarnamehDashboard({ locale, catalog }: Props) {
  const [period, setPeriod] = useState(catalog.latest_period);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchState, setSearchState] = useState<"idle" | "loading" | "empty">("idle");
  const [generic, setGeneric] = useState<GenericRecord | null>(null);
  const overview = catalog.overview[period as keyof typeof catalog.overview];
  const yearReady = catalog.available_periods.includes(period);

  const openGeneric = async (code: string) => {
    const res = await fetch(`/api/amarnameh/generic?code=${encodeURIComponent(code)}`);
    if (!res.ok) return;
    setGeneric((await res.json()) as GenericRecord);
  };

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const handle = window.setTimeout(async () => {
      setSearchState("loading");
      try {
        const res = await fetch(`/api/amarnameh/search?q=${encodeURIComponent(q)}`);
        const body = (await res.json()) as { hits: SearchHit[] };
        setHits(body.hits);
        setSearchState(body.hits.length ? "idle" : "empty");
        if (body.hits[0]) void openGeneric(body.hits[0].code);
      } catch {
        setHits([]);
        setSearchState("empty");
      }
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query]);

  const visibleHits = query.trim().length < 2 ? [] : hits;
  const visibleSearchState = query.trim().length < 2 ? "idle" : searchState;

  const maxAtc = useMemo(() => Math.max(...(overview?.top_atc.map((row) => row.value_consumer_irr) ?? [1])), [overview]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {catalog.year_span.map((year) => {
          const ready = catalog.available_periods.includes(year);
          const active = period === year;
          return (
            <button
              key={year}
              type="button"
              onClick={() => setPeriod(year)}
              title={ready ? year : tx(locale, t.missingYear)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                active ? "bg-vault-900 text-white" : ready ? "border border-line bg-white text-vault-900 hover:border-molecule-500" : "border border-dashed border-line bg-paper text-muted"
              }`}
            >
              <bdi dir="ltr">{year}</bdi>
            </button>
          );
        })}
      </div>
      {catalog.year_span.some((year) => !catalog.available_periods.includes(year)) && (
        <ul className="space-y-1 text-sm text-muted">
          {catalog.year_span
            .filter((year) => !catalog.available_periods.includes(year))
            .map((year) => (
              <li key={year}>
                <bdi dir="ltr">{year}</bdi>
                {": "}
                {tx(locale, t.missingYear)}
              </li>
            ))}
        </ul>
      )}

      {!yearReady || !overview ? (
        <p className="rounded-card border border-dashed border-capsule-500/50 bg-capsule-50 px-5 py-8 text-center text-lg font-semibold text-vault-900">
          <bdi dir="ltr">{period}</bdi>
          {" · "}
          {tx(locale, t.missingYear)}
        </p>
      ) : (
        <>
          {Number(period) >= Number(catalog.pricing_note_from_period) && (
            <p className="rounded-xl border border-capsule-400/40 bg-capsule-50 px-4 py-3 text-sm leading-relaxed text-ink">{tx(locale, t.pricingNote)}</p>
          )}
          <p className="text-sm text-muted">{tx(locale, t.noCagr)}</p>

          <section>
            <h2 className="text-xl font-bold text-vault-900">
              {tx(locale, t.overview)} · <bdi dir="ltr">{period}</bdi>
            </h2>
            <p className="mt-1 text-sm text-muted">
              {tx(locale, t.source)} · <bdi dir="ltr">{overview.source_file}</bdi>
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Kpi label={tx(locale, t.value)} value={`${hemmat(overview.totals.total_value_consumer_irr)} ${tx(locale, t.hemmat)}`} hint={formatNumber(overview.totals.total_value_consumer_irr, locale)} />
              <Kpi label={tx(locale, t.quantity)} value={formatNumber(overview.totals.total_units, locale)} hint={`${tx(locale, t.packs)}: ${formatNumber(overview.totals.total_packs, locale)}`} />
              <Kpi
                label={tx(locale, t.domestic)}
                value={`${overview.totals.domestic_value_share_pct}%`}
                hint={`${hemmat(overview.totals.domestic_value_consumer_irr)} ${tx(locale, t.hemmat)}`}
              />
              <Kpi
                label={tx(locale, t.imported)}
                value={`${overview.totals.imported_value_share_pct}%`}
                hint={`${hemmat(overview.totals.imported_value_consumer_irr)} ${tx(locale, t.hemmat)}`}
              />
            </div>
            <div className="mt-4 overflow-hidden rounded-full bg-vault-100">
              <div className="flex h-3">
                <div className="bg-molecule-600" style={{ width: `${overview.totals.domestic_value_share_pct}%` }} />
                <div className="bg-capsule-500" style={{ width: `${overview.totals.imported_value_share_pct}%` }} />
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <RankCard
              title={tx(locale, t.atc)}
              rows={overview.top_atc.map((row) => ({
                key: row.atc1,
                label: `${row.atc1} · ${locale === "fa" ? row.title.fa : row.title.en}`,
                value: row.value_consumer_irr,
                share: row.share_pct,
              }))}
              max={maxAtc}
              locale={locale}
            />
            <RankCard
              title={tx(locale, t.companies)}
              rows={overview.top_companies.map((row) => ({
                key: row.name,
                label: row.name,
                value: row.value_consumer_irr,
                share: row.share_pct,
              }))}
              max={overview.top_companies[0]?.value_consumer_irr ?? 1}
              locale={locale}
            />
            <RankCard
              title={tx(locale, t.generics)}
              rows={overview.top_generics.map((row) => ({
                key: row.generic_code,
                label: locale === "fa" && row.name_fa ? `${row.name_fa} · ${row.generic_name}` : row.generic_name,
                value: row.value_consumer_irr,
                share: row.share_pct,
              }))}
              max={overview.top_generics[0]?.value_consumer_irr ?? 1}
              locale={locale}
              onPick={(code) => {
                setQuery("");
                void openGeneric(code);
              }}
            />
          </div>
          <p className="text-sm text-muted">
            {tx(locale, t.unclassifiedAtc)}{" "}
            <bdi dir="ltr">{overview.atc_coverage.classified_share_pct}%</bdi>
          </p>
        </>
      )}

      <section className="rounded-card border border-line bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-vault-900">{tx(locale, t.searchTitle)}</h2>
        <p className="mt-1 text-sm text-muted">{tx(locale, t.searchHint)}</p>
        <label className="mt-4 flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2">
          <Search className="size-4 text-molecule-700" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => {
              setGeneric(null);
              setQuery(e.target.value);
            }}
            placeholder={tx(locale, t.searchPlaceholder)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
        {visibleSearchState === "loading" && <p className="mt-3 text-sm text-muted">{tx(locale, t.loading)}</p>}
        {visibleSearchState === "empty" && <p className="mt-3 text-sm text-muted">{tx(locale, t.searchEmpty)}</p>}
        {visibleHits.length > 0 && (
          <ul className="mt-4 divide-y divide-line">
            {visibleHits.map((hit) => (
              <li key={hit.code}>
                <button type="button" onClick={() => void openGeneric(hit.code)} className="flex w-full flex-col items-start gap-1 py-3 text-start hover:text-molecule-700">
                  <span className="font-semibold text-vault-900">{hit.nameFa || hit.name || hit.code}</span>
                  <span className="text-xs text-muted" dir="ltr">
                    {hit.name ?? hit.code} · {hit.code}
                    {hit.atc ? ` · ${hit.atc}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!generic && visibleHits.length === 0 && <p className="mt-4 text-sm text-muted">{tx(locale, t.selectGeneric)}</p>}
        {generic && <GenericPanel locale={locale} catalog={catalog} generic={generic} />}
      </section>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-card border border-line bg-white p-4 shadow-sm">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-mono text-2xl font-bold text-vault-900">
        <bdi dir="ltr">{value}</bdi>
      </p>
      <p className="mt-1 text-xs text-muted">
        <bdi dir="ltr">{hint}</bdi>
      </p>
    </div>
  );
}

function RankCard({
  title,
  rows,
  max,
  locale,
  onPick,
}: {
  title: string;
  rows: { key: string; label: string; value: number; share: number | null }[];
  max: number;
  locale: Locale;
  onPick?: (key: string) => void;
}) {
  return (
    <section className="rounded-card border border-line bg-white p-4 shadow-sm">
      <h3 className="font-bold text-vault-900">{title}</h3>
      <ul className="mt-3 space-y-3">
        {rows.map((row) => (
          <li key={row.key}>
            <button type="button" className="w-full text-start" onClick={() => onPick?.(row.key)} disabled={!onPick}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="line-clamp-2 text-vault-900">{locale === "fa" ? isolateLatin(row.label) : row.label}</span>
                <span className="shrink-0 font-mono text-xs text-muted">
                  <bdi dir="ltr">
                    {hemmat(row.value)} {tx(locale, t.hemmat)}
                  </bdi>
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-vault-100">
                <div className="h-full bg-molecule-600" style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }} />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GenericPanel({ locale, catalog, generic }: { locale: Locale; catalog: AmarnamehCatalog; generic: GenericRecord }) {
  const status = marketStatusText[generic.market_supply_status];
  const points = catalog.year_span.map((year) => {
    const row = generic.periods[year];
    return { year, row, missingYear: !catalog.available_periods.includes(year) };
  });
  const maxValue = Math.max(...points.map((p) => p.row?.value_consumer_irr ?? 0), 1);
  const focusYear = catalog.available_periods.includes(catalog.latest_period) ? catalog.latest_period : catalog.available_periods[0];
  const focus = generic.periods[focusYear];

  return (
    <div className="mt-6 space-y-5 border-t border-line pt-5">
      <div>
        <p className="text-sm font-semibold text-molecule-700">
          {tx(locale, t.marketStatus)}
          {status ? ` · ${tx(locale, status)}` : ""}
        </p>
        <h3 className="mt-1 text-lg font-bold text-vault-900">{generic.name_fa || generic.generic_name || generic.code}</h3>
        <p className="text-sm text-muted" dir="ltr">
          {generic.generic_name ?? generic.code} · {generic.code}
          {generic.atc_code ? ` · ATC ${generic.atc_code}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {points.map((point) => (
          <div key={point.year} className="flex flex-col items-center gap-2">
            <div className="flex h-28 w-full items-end justify-center rounded-lg bg-paper px-1">
              {point.missingYear || !point.row ? (
                <span className="px-1 text-center text-[10px] leading-tight text-muted">{point.missingYear ? tx(locale, t.missingYear) : tx(locale, t.notReported)}</span>
              ) : (
                <div className="w-3/5 rounded-t bg-molecule-600" style={{ height: `${Math.max(8, (point.row.value_consumer_irr / maxValue) * 100)}%` }} />
              )}
            </div>
            <bdi dir="ltr" className="text-xs font-semibold">
              {point.year}
            </bdi>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 text-start font-medium">{tx(locale, t.tableYear)}</th>
              <th className="py-2 text-start font-medium">{tx(locale, t.tableValue)}</th>
              <th className="py-2 text-start font-medium">{tx(locale, t.tableUnits)}</th>
              <th className="py-2 text-start font-medium">{tx(locale, t.value)}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.year} className="border-b border-line/70">
                <td className="py-2">
                  <bdi dir="ltr">{point.year}</bdi>
                </td>
                {point.missingYear ? (
                  <td className="py-2 text-muted" colSpan={3}>
                    {tx(locale, t.missingYear)}
                  </td>
                ) : !point.row ? (
                  <td className="py-2 text-muted" colSpan={3}>
                    {tx(locale, t.notReported)}
                  </td>
                ) : (
                  <>
                    <td className="py-2 font-mono">
                      <bdi dir="ltr">{formatNumber(Math.round(point.row.value_consumer_irr), locale)}</bdi>
                    </td>
                    <td className="py-2 font-mono">
                      <bdi dir="ltr">{formatNumber(point.row.units, locale)}</bdi>
                    </td>
                    <td className="py-2 font-mono">
                      <bdi dir="ltr">
                        {billion(point.row.value_consumer_irr).toFixed(2)} {tx(locale, t.billionRial)}
                      </bdi>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {focus && (
        <div>
          <h4 className="font-bold text-vault-900">
            {tx(locale, t.companyBreakdown)} · <bdi dir="ltr">{focusYear}</bdi>
          </h4>
          <p className="mt-1 text-xs text-muted">{tx(locale, t.source)}</p>
          <ul className="mt-3 space-y-2">
            {focus.companies.slice(0, 12).map((company) => (
              <li key={company.name} className="flex items-center justify-between gap-3 text-sm">
                <span>{company.name}</span>
                <span className="font-mono text-xs text-muted">
                  <bdi dir="ltr">
                    {company.share_pct ?? "—"}% · {formatNumber(Math.round(company.value_consumer_irr), locale)}
                  </bdi>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
