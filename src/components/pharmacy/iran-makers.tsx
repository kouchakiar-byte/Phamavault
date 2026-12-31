"use client";

import { useEffect, useRef, useState } from "react";
import { orangeBook as t } from "@/content/pharmacy";
import type { Locale } from "@/i18n/config";
import type { IranDrugResult, IranGeneric } from "@/lib/iran-drugs";
import { splitStrength } from "@/lib/drug-title";
import { moieties, sameSet } from "@/lib/moieties";

const n = (x: number, locale: Locale) => x.toLocaleString(locale === "fa" ? "fa-IR-u-nu-latn" : "en-US");


/** One request per term for all the cards of a search (e.g. every metformin combination). */
const requests = new Map<string, Promise<IranDrugResult | "locked">>();
const lookup = (term: string) => {
  let p = requests.get(term);
  if (!p) {
    p = fetch(`/api/iran-drugs?q=${encodeURIComponent(term)}`).then(
      (res): Promise<IranDrugResult | "locked"> => (res.status === 403 ? Promise.resolve("locked") : res.json()),
    );
    // Share concurrent card lookups only. A failed lookup must not stick until reload.
    requests.set(term, p);
    const release = () => requests.delete(term);
    void p.then(release, release);
  }
  return p;
};

/**
 * The Iranian licensed products of an Orange Book ingredient, read from the
 * local register snapshot when the card scrolls into view. Products match when they
 * have exactly the same active moieties (salts and dosage words aside).
 */
export function IranMakers({ locale, ingredient, active = true }: { locale: Locale; ingredient: string; active?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const started = useRef<string | null>(null);
  const [state, setState] = useState<"waiting" | "loading" | "done" | "failed" | "locked">("waiting");
  const [generics, setGenerics] = useState<IranGeneric[]>([]);
  const [meta, setMeta] = useState<{ at: string; stale: boolean } | null>(null);
  const wanted = moieties(ingredient);
  const term = [...wanted][0] ?? ingredient;

  useEffect(() => {
    const el = box.current;
    const key = JSON.stringify([ingredient, term]);
    if (!el || !active || started.current === key) return;
    let observing = true;
    const io = new IntersectionObserver((entries) => {
      // A queued callback can arrive after a panel was hidden. Never start
      // a new register lookup for an invisible card or an already-read one.
      if (!observing || !el.getClientRects().length || !entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      started.current = key;
      setState("loading");
      lookup(term)
        .then((r) => {
          if (started.current !== key) return;
          if (r === "locked") return setState("locked");
          if (r.status === "unavailable") return setState("failed");
          setMeta({ at: r.fetchedAt, stale: r.stale });
          const target = moieties(ingredient);
          setGenerics(r.generics.filter((g) => sameSet(moieties(g.titleEn.split("(")[0]), target)));
          setState("done");
        })
        .catch(() => {
          if (started.current === key) setState("failed");
        });
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => {
      observing = false;
      io.disconnect();
    };
  }, [active, term, ingredient]);

  return (
    <div ref={box} className="mt-1">
      {(state === "waiting" || state === "loading") && <p className="text-sm text-muted">{t.iranLoading[locale]}</p>}
      {state === "failed" && <p className="text-sm text-muted">{t.iranFailed[locale]}</p>}
      {state === "locked" && <p className="text-sm text-muted">{t.iranLocked[locale]}</p>}
      {state === "done" && generics.length === 0 && <p className="text-sm text-muted">{t.iranNone[locale]}</p>}
      {state === "done" &&
        generics.map((g) => (
          <div key={g.genericCode + g.titleEn} className="mt-2 overflow-x-auto rounded-xl border border-line">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-vault-50 px-3 py-2 text-sm font-bold text-vault-900">
              <span>{splitStrength(g.titleFa || g.titleEn)[0]}</span>
              {splitStrength(g.titleFa || g.titleEn)[1] && (
                <span dir="ltr" className="rounded-md bg-white px-1.5 py-0.5 text-xs font-semibold text-molecule-700 ring-1 ring-line">
                  {splitStrength(g.titleFa || g.titleEn)[1]}
                </span>
              )}
              <span className="text-xs font-normal text-muted">{t.iranCount[locale].replace("{n}", n(g.products.length, locale))}</span>
            </p>
            <table className="db">
              <thead>
                <tr>
                  <th>{t.iranCols.company[locale]}</th>
                  <th>{t.iranCols.pack[locale]}</th>
                  <th>{t.iranCols.price[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {g.products.map((p) => (
                  <tr key={p.productCode || p.brandOwner + p.pack}>
                    <td className="font-medium text-vault-900">
                      {p.brandOwner || "—"}
                      {p.licenseHolder && (
                        <span className="block text-xs font-normal text-muted">{t.iranCols.licence[locale]}: {p.licenseHolder}</span>
                      )}
                      {(p.brandFa || p.brandEn) && (
                        <span className="block text-xs font-normal text-molecule-700">{locale === "fa" ? p.brandFa || p.brandEn : p.brandEn || p.brandFa}</span>
                      )}
                    </td>
                    <td className="text-xs">
                      <span className="block" dir="ltr" style={{ textAlign: "start" }}>
                        {p.pack}
                      </span>
                      <span className="mt-0.5 block text-muted">
                        {t.iranCodes[locale].replace("{p}", p.productCode || "—").replace("{g}", p.genericCode || "—")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      {p.priceRial !== null ? `${n(Math.round(p.priceRial / 10), locale)} ${t.toman[locale]}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {state === "done" && meta?.at && (
        <p className="mt-1.5 text-[0.7rem] text-muted">
          {t.iranUpdated[locale].replace(
            "{date}",
            new Date(meta.at).toLocaleString(locale === "fa" ? "fa-IR-u-ca-persian-nu-latn" : "en-GB", {
              timeZone: "Asia/Tehran",
              dateStyle: "medium",
              timeStyle: "short",
            }),
          )}
        </p>
      )}
      {state === "done" && meta?.stale && <p className="mt-1.5 text-[0.7rem] text-vault-900">{t.iranStale[locale]}</p>}
      {state === "done" && <p className="mt-1.5 text-[0.7rem] text-muted">{t.iranSource[locale]}</p>}
    </div>
  );
}
