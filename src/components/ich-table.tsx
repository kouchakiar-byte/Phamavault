"use client";

import { useState } from "react";
import { copy } from "@/content/site";
import { pages } from "@/content/pages";
import { regulatoryHub } from "@/content/regulatory";
import { useUrlParam } from "@/lib/use-url-param";
import type { IchGuideline } from "@/data";
import type { Locale } from "@/i18n/config";
import { isolateLatin } from "@/lib/bidi";
import { Field, FilterBar, TableWrap } from "./filters";

type Props = { locale: Locale; rows: IchGuideline[] };

const CATS = ["Q", "S", "E", "M"] as const;

export function IchTable({ locale, rows }: Props) {
  const urlQuery = useUrlParam("q");
  const [typed, setQuery] = useState<string | null>(null);
  const [cat, setCat] = useState<string>("");
  const query = typed ?? urlQuery;
  const t = pages.regulatory;
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => {
    if (cat && r.cat !== cat) return false;
    if (!q) return true;
    return `${r.code} ${r.en} ${r.fa} ${r.status.en} ${r.status.fa} ${r.summary.en} ${r.summary.fa} ${r.ctd.en}`.toLowerCase().includes(q);
  });
  const text = (value: string) => (locale === "fa" ? isolateLatin(value) : value);

  return (
    <>
      <FilterBar>
        <Field label={copy.common.search[locale]} htmlFor="g-q">
          <input id="g-q" type="search" className="field-input" value={query} onChange={(e) => setQuery(e.target.value)} />
        </Field>
        <Field label={regulatoryHub.category[locale]} htmlFor="g-cat">
          <select id="g-cat" className="field-input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{regulatoryHub.allCategories[locale]}</option>
            {CATS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>
      <TableWrap>
        <table className="db">
          <thead>
            <tr>
              <th>{t.code[locale]}</th>
              <th>{t.subject[locale]}</th>
              <th>{regulatoryHub.status[locale]}</th>
              <th>{regulatoryHub.summary[locale]}</th>
              <th>{regulatoryHub.ctdMap[locale]}</th>
              <th>{regulatoryHub.official[locale]}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.code} id={r.code}>
                <td className="num">{r.code}</td>
                <td>{text(r[locale])}</td>
                <td className="min-w-48 leading-relaxed">{text(r.status[locale])}</td>
                <td className="min-w-56 leading-relaxed">{text(r.summary[locale])}</td>
                <td className="num">{r.ctd[locale]}</td>
                <td>
                  <a href={r.url} className="text-molecule-700 underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
                    {regulatoryHub.open[locale]}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      {shown.length === 0 && (
        <p className="mt-3 text-sm text-muted">{locale === "fa" ? "ردیفی با این جستجو و دسته پیدا نشد." : "No guideline matches this search and category."}</p>
      )}
    </>
  );
}
