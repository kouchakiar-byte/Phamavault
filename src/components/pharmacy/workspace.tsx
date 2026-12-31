"use client";

import { Fragment, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Baby, FlaskConical, Leaf, Pill, ArrowLeftRight } from "lucide-react";
import { BudCalculator } from "@/components/pharmacy/bud-calculator";
import { CompoundingBasics, CompoundingTables } from "@/components/pharmacy/compounding-guide";
import { IranDrugSearch } from "@/components/pharmacy/iran-drug-search";
import { LeafletBoard } from "@/components/pharmacy/leaflet";
import { OrangeBookSearch } from "@/components/pharmacy/orange-book-search";
import { PediatricDose } from "@/components/pharmacy/pediatric-dose";
import { SupplementBrandChecker } from "@/components/pharmacy/supplement-brand-checker";
import { UnifiedInteractions } from "@/components/pharmacy/unified-interactions";
import { compounding, compoundingGuide, iranDrugs, orangeBook, pharmacyPage } from "@/content/pharmacy";
import { leaflets, leafletsCopy, pedDoseCopy, pedDrugs } from "@/content/pharmacy-tools";
import { brandCheckCopy } from "@/content/supplement-brands";
import { calculation, calculationPath } from "@/content/calculations";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/paths";
import { RefList } from "@/components/pharmacy/refs";
import { PHARMACY_TABS as TABS, type PharmacyTab as Tab, createPharmacySession, mountPharmacyTab, resetPharmacySession } from "@/lib/pharmacy-session";

const HASH_TAB: Record<string, Tab> = {
  search: "search",
  "iran-drugs": "search",
  "orange-book": "search",
  interactions: "interactions",
  supplements: "supplements",
  "supplement-brands": "supplements",
  dose: "dose",
  "pediatric-dose": "dose",
  leaflets: "dose",
  compounding: "compounding",
};

const icons = { search: Pill, interactions: ArrowLeftRight, supplements: Leaf, dose: Baby, compounding: FlaskConical };

function readTab(): Tab {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("tab");
  if (q && (TABS as readonly string[]).includes(q)) return q as Tab;
  const hash = window.location.hash.slice(1);
  return HASH_TAB[hash] ?? "search";
}

function writeTab(tab: Tab) {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  url.hash = tab;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("hashchange"));
}

const subscribeTab = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  window.addEventListener("hashchange", onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("hashchange", onChange);
  };
};

export function PharmacyWorkspace({ locale }: { locale: Locale }) {
  const tab = useSyncExternalStore(subscribeTab, readTab, () => "search" as Tab);

  const [session, setSession] = useState(() => createPharmacySession(tab));
  // A deep link, Back or a tab click can select a panel. Adjust while
  // rendering so the newly visited panel is mounted on its first display.
  const current = mountPharmacyTab(session, tab);
  if (current !== session) setSession(current);

  const reset = () => {
    const confirmed = window.confirm(locale === "fa"
      ? "جست‌وجوها، انتخاب‌ها و اطلاعات بیمار در میزکار پاک شوند؟ مشخصات چاپی داروخانه حفظ می‌شود."
      : "Clear searches, selections and patient inputs? The saved pharmacy print details are kept.");
    if (!confirmed) return;
    // Remove the existing optional Orange Book deep-link seed; otherwise
    // resetting search might refill and automatically fetch the old query.
    const url = new URL(window.location.href);
    url.searchParams.delete("ob");
    window.history.replaceState(null, "", url);
    setSession((previous) => resetPharmacySession(previous, tab));
  };

  const select = (next: Tab) => {
    writeTab(next);
  };

  const w = pharmacyPage.workspace;
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-vault-900">{w.title[locale]}</h2>
            <p className="mt-1 text-xs text-muted">
              {locale === "fa"
                ? "ورودی‌ها هنگام تغییر زبانه در این میزکار می‌مانند. پیش از بیمار بعدی، اطلاعات را پاک کنید."
                : "Entries stay in this workspace when you switch tabs. Clear them before the next patient."}
            </p>
          </div>
          <button type="button" onClick={reset} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-vault-900 hover:border-molecule-400">
            {locale === "fa" ? "بیمار جدید / پاک کردن ورودی‌ها" : "New patient / clear entries"}
          </button>
        </div>
        <div role="tablist" aria-label={w.title[locale]} className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {TABS.map((id) => {
            const Icon = icons[id];
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={on}
                aria-controls={`panel-${id}`}
                onClick={() => select(id)}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-3 text-start text-sm font-bold transition ${
                  on ? "border-molecule-500 bg-molecule-600 text-white" : "border-line bg-white text-vault-900 hover:border-molecule-400"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {w.tabs[id][locale]}
              </button>
            );
          })}
        </div>
      </div>

      <Fragment key={current.revision}>
      {current.mounted.includes("search") && (
        <section role="tabpanel" id="panel-search" aria-labelledby="tab-search" hidden={tab !== "search"} inert={tab !== "search"} className="space-y-10">
          <div id={iranDrugs.key} className="space-y-4">
            <h3 className="text-2xl font-bold text-vault-900">{iranDrugs.title[locale]}</h3>
            <p className="text-muted">{iranDrugs.lead[locale]}</p>
            <IranDrugSearch locale={locale} />
          </div>
          <div id={orangeBook.key} className="space-y-4">
            <h3 className="text-2xl font-bold text-vault-900">{orangeBook.title[locale]}</h3>
            <p className="text-muted">{orangeBook.lead[locale]}</p>
            <OrangeBookSearch locale={locale} active={tab === "search"} />
            <p className="text-sm leading-relaxed text-ink">{orangeBook.note[locale]}</p>
            <RefList refs={orangeBook.refs} locale={locale} />
          </div>
        </section>
      )}

      {current.mounted.includes("interactions") && (
        <section role="tabpanel" id="panel-interactions" aria-labelledby="tab-interactions" hidden={tab !== "interactions"} inert={tab !== "interactions"} className="space-y-4 rounded-3xl border border-capsule-400/40 bg-capsule-50 p-6">
          <h3 className="text-2xl font-bold text-vault-900">{w.tabs.interactions[locale]}</h3>
          <UnifiedInteractions locale={locale} />
        </section>
      )}

      {current.mounted.includes("supplements") && (
        <section role="tabpanel" id="panel-supplements" aria-labelledby="tab-supplements" hidden={tab !== "supplements"} inert={tab !== "supplements"} className="space-y-4">
          <h3 className="text-2xl font-bold text-vault-900">{brandCheckCopy.title[locale]}</h3>
          <p className="text-muted">{brandCheckCopy.lead[locale]}</p>
          <SupplementBrandChecker locale={locale} />
        </section>
      )}

      {current.mounted.includes("dose") && (
        <section role="tabpanel" id="panel-dose" aria-labelledby="tab-dose" hidden={tab !== "dose"} inert={tab !== "dose"} className="space-y-10">
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-2xl font-bold text-vault-900">{pedDoseCopy.title[locale]}</h3>
              <Link href={href(locale, "pharmacy/pediatric-dose")} className="text-sm font-semibold text-molecule-700 hover:underline">
                {pedDoseCopy.title[locale]}
              </Link>
            </div>
            <PediatricDose locale={locale} />
            <RefList refs={pedDrugs.flatMap((d) => d.refs)} locale={locale} />
          </div>
          <div className="rounded-3xl border border-line bg-white p-5">
            <h3 className="text-lg font-bold text-vault-900">{calculation("crcl").title[locale]}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {locale === "fa"
                ? "ماشین‌حساب کلیرانس کراتینین (کاکرافت–گالت) و ⁦eGFR (CKD-EPI 2021)⁩ با راهنمای انتخاب وزن و هشدار ⁦AKI⁩."
                : "Creatinine clearance (Cockcroft–Gault) and eGFR (CKD-EPI 2021), with the weight-selection guide and the AKI warning."}
            </p>
            <Link
              href={href(locale, calculationPath("crcl"))}
              className="mt-3 inline-flex rounded-full bg-vault-900 px-4 py-2 text-sm font-semibold text-white hover:bg-vault-800"
            >
              {calculation("crcl").label[locale]}
            </Link>
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-2xl font-bold text-vault-900">{leafletsCopy.title[locale]}</h3>
              <Link href={href(locale, "pharmacy/leaflets")} className="text-sm font-semibold text-molecule-700 hover:underline">
                {leafletsCopy.title[locale]}
              </Link>
            </div>
            <LeafletBoard leaflets={leaflets} locale={locale} refsLabel={pharmacyPage.refsLabel[locale]} active={tab === "dose"} />
          </div>
        </section>
      )}

      {current.mounted.includes("compounding") && (
        <section role="tabpanel" id="panel-compounding" aria-labelledby="tab-compounding" hidden={tab !== "compounding"} inert={tab !== "compounding"} className="space-y-6">
          <h3 className="text-2xl font-bold text-vault-900">{compounding.title[locale]}</h3>
          <p className="text-muted">{compounding.lead[locale]}</p>
          <CompoundingBasics locale={locale} />
          <div id="cmp-bud">
            <h4 className="mb-3 text-lg font-bold text-vault-900">{compounding.budTitle[locale]}</h4>
            <BudCalculator locale={locale} />
            <p className="mt-3 text-sm leading-relaxed text-ink">{compounding.budNote[locale]}</p>
            <RefList refs={compounding.refs} locale={locale} />
          </div>
          <div id="cmp-record" className="rounded-card border border-line bg-white p-5">
            <h4 className="text-lg font-bold text-vault-900">{compounding.recordTitle[locale]}</h4>
            <ul className="mt-3 list-disc space-y-1.5 ps-5 leading-relaxed text-ink">
              {compounding.record.map((r) => (
                <li key={r.en}>{r[locale]}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-muted">{compounding.recordNote[locale]}</p>
          </div>
          <CompoundingTables locale={locale} />
          <div>
            <h4 className="text-lg font-bold text-vault-900">{compounding.formulasTitle[locale]}</h4>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {compounding.formulas.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-line bg-white px-3 py-2.5 hover:border-molecule-500">
                    <span className="block font-bold text-vault-900">
                      <bdi>{l.label}</bdi>
                    </span>
                    <span className="block text-xs text-muted">{l.note[locale]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted">{compoundingGuide.factsTitle[locale]}</p>
        </section>
      )}
      </Fragment>
    </div>
  );
}
