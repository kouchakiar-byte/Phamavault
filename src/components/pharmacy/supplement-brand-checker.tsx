"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Plus, Search, X } from "lucide-react";
import { GuestLimit } from "@/components/guest-limit";
import { brandCheckCopy as t } from "@/content/supplement-brands";
import type { Drug } from "@/data/interactions";
import { pendingVerification, type SupplementSeverity } from "@/data/supplement-rules";
import { EvidenceGradeBadge, SupplementRefs } from "@/components/pharmacy/supplement-refs";
import type { Locale } from "@/i18n/config";
import { isolateText } from "@/lib/bidi";
import type { BrandSearch } from "@/lib/supplement-brands";
import {
  confirmIngredient,
  duplicates,
  findInteractions,
  findingAction,
  initialContents,
  hasDrugRules,
  hasRules,
  ingredient,
  ingredients,
  suggestDrugs,
  withoutFinding,
  type BrandProduct,
  type Contents,
  type Finding,
  type MedicineRoute,
  type SelectedMedicine,
} from "@/lib/supplement-check";

const tone: Record<SupplementSeverity, { pill: string; edge: string }> = {
  contraindicated: { pill: "bg-red-700 text-white", edge: "border-s-red-700" },
  major: { pill: "bg-red-100 text-red-800", edge: "border-s-red-500" },
  moderate: { pill: "bg-capsule-400/20 text-capsule-700", edge: "border-s-amber-400" },
  minor: { pill: "bg-molecule-50 text-molecule-700", edge: "border-s-sky-300" },
};

const MAX = 6;
type Chosen = { product: BrandProduct; confirmed: string[]; possible: string[] };

const n = (x: number, locale: Locale) => x.toLocaleString(locale === "fa" ? "fa-IR-u-nu-latn" : "en-US");
const manualProduct = (id: number): BrandProduct => ({
  id, en: "", fa: "", company: "", kind: "supplement", licence: "", active: true, basis: "none", ingredients: [], possible: [], topical: false, irc: "", packs: 0, verify: false,
});

/** Search a product by the name on its box, correct its ingredients, and see what it interacts with. */
export function SupplementBrandChecker({ locale }: { locale: Locale }) {
  const fa = locale === "fa";
  const show = (s: string) => (fa ? isolateText(s) : s);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<BrandSearch | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "locked" | "guest" | "failed">("idle");
  const [wait, setWait] = useState(0);
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [patient, setPatient] = useState<SelectedMedicine[]>([]);

  const [drugText, setDrugText] = useState("");
  const request = useRef<AbortController | null>(null);
  const manualId = useRef(0);
  const full = chosen.length >= MAX;

  const name = (p: BrandProduct) => (fa ? p.fa || p.en : p.en || p.fa) || `${t.manualName[locale]} ${n(-p.id, locale)}`;
  const other = (p: BrandProduct) => (fa ? (p.fa ? p.en : "") : p.en ? p.fa : "");

  const changeQuery = (text: string) => {
    request.current?.abort();
    setQuery(text);
    setResult(null);
    setWait(0);
    setState("idle");
  };

  const run = async (text: string) => {
    const q = text.trim();
    if (q.length < 2 || full) return;
    changeQuery(text);
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setState("loading");
    try {
      const res = await fetch(`/api/supplement-brands?q=${encodeURIComponent(q)}`, { signal });
      if (signal.aborted) return;
      if (res.status === 429) {
        setWait(Number(res.headers.get("Retry-After")) || 60);
        return setState("idle");
      }
      if (res.status === 403) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (signal.aborted) return;
        return setState(body.error === "guest" ? "guest" : "locked");
      }
      if (!res.ok) return setState("failed");
      const data = (await res.json()) as BrandSearch;
      if (signal.aborted) return;
      if (!Array.isArray(data.products) || data.term !== q) return setState("failed");
      setResult(data);
      setState("idle");
    } catch {
      if (!signal.aborted) setState("failed");
    }
  };

  const choose = (product: BrandProduct) => {
    changeQuery("");
    setChosen((list) => (list.length >= MAX || list.some((c) => c.product.id === product.id) ? list : [...list, { product, ...initialContents(product) }]));
  };
  const update = (id: number, change: (c: Chosen) => Chosen) => setChosen((list) => list.map((c) => (c.product.id === id ? change(c) : c)));

  // The oral interactions of a product applied to the skin would mislead.
  const contents: Contents[] = useMemo(() => chosen.filter((c) => !c.product.topical), [chosen]);
  const found = useMemo(() => findInteractions(contents, patient), [contents, patient]);
  const sure = found.filter((f) => f.confirmed && !f.doseConditional);
  const doseHeld = found.filter((f) => f.doseConditional);
  const guessed = found.filter((f) => !f.ingredientConfirmed && f.routeStatus !== "not-applicable");
  const routeHeld = found.filter((f) => f.routeStatus === "unconfirmed");
  const missing = chosen.filter((c) => !c.product.topical && !c.confirmed.length && !c.possible.length);
  const pending = Boolean(drugText.trim() || query.trim());
  const twice = duplicates(contents);
  const unsupported = patient.filter((drug) => !hasDrugRules(drug));
  const clear = withoutFinding(patient.filter(hasDrugRules), found);
  const uncovered = [...new Set(contents.flatMap((c) => [...c.confirmed, ...c.possible]))].filter((id) => !hasRules(id));
  const label = (id: string) => show(ingredient(id)[locale]);

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(query);
        }}
        className="space-y-3 rounded-card border border-line bg-white p-4"
      >
        <label className="block text-sm font-bold text-vault-900" htmlFor="supplement-brand">
          {t.label[locale]}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="supplement-brand"
            type="search"
            dir={query ? "auto" : fa ? "rtl" : "ltr"}
            autoComplete="off"
            className="field-input min-w-0 flex-1 text-base"
            value={query}
            maxLength={80}
            disabled={full}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder={show(t.placeholder[locale])}
          />
          <button
            type="submit"
            disabled={full || query.trim().length < 2 || state === "loading"}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-molecule-600 px-6 py-2.5 font-semibold text-white hover:bg-molecule-700 disabled:opacity-60"
          >
            <Search className="size-4" aria-hidden="true" />
            {t.search[locale]}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {t.examples.map((x) => (
            <button
              key={x}
              type="button"
              disabled={full}
              onClick={() => void run(x)}
              className="rounded-full border border-line px-3 py-1 text-molecule-700 hover:border-molecule-400"
            >
              <bdi>{x}</bdi>
            </button>
          ))}
          <button type="button" disabled={full} onClick={() => choose(manualProduct(--manualId.current))} className="rounded-full border border-dashed border-molecule-400 px-3 py-1 font-semibold text-molecule-700">
            {t.manual[locale]}
          </button>
        </div>
        {full && (
          <p role="status" className="text-sm font-bold text-amber-900">
            {fa ? `حداکثر ${MAX} فرآورده قابل بررسی است. برای افزودن مورد دیگر، یکی را حذف کنید.` : `At most ${MAX} products can be checked. Remove one to add another.`}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted">{show(t.coverage[locale])}</p>
      </form>

      <div aria-live="polite" className="space-y-3">
        {state === "loading" && <p className="text-sm text-muted">{t.loading[locale]}</p>}
        {state === "guest" && <GuestLimit locale={locale} />}
        {state === "locked" && <p className="rounded-xl bg-capsule-400/10 px-4 py-3 text-sm text-vault-900">{t.locked[locale]}</p>}
        {state === "failed" && <p className="rounded-xl bg-capsule-400/10 px-4 py-3 text-sm text-vault-900">{t.failed[locale]}</p>}
        {wait > 0 && <p className="rounded-xl bg-capsule-400/10 px-4 py-3 text-sm">{t.wait[locale].replace("{s}", n(wait, locale))}</p>}
        {state === "idle" && result && result.total === 0 && <p className="rounded-xl bg-vault-50 px-4 py-3 text-sm text-ink">{t.none[locale]}</p>}
        {state === "idle" && result && result.total > 0 && (
          <div className="rounded-card border border-line bg-white">
            <p className="border-b border-line px-4 py-2 text-xs text-muted">
              {result.approximate ? t.approximate[locale] : t.found[locale].replace("{n}", n(result.total, locale))}
              {!result.approximate && result.total > result.products.length && ` · ${t.shown[locale].replace("{k}", n(result.products.length, locale))}`}
            </p>
            <ul className="max-h-96 divide-y divide-line overflow-y-auto">
              {result.products.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={chosen.some((c) => c.product.id === p.id)} onClick={() => choose(p)} className="w-full px-4 py-2.5 text-start hover:bg-molecule-50 disabled:opacity-60">
                    {chosen.some((c) => c.product.id === p.id) && <span>{fa ? "قبلاً انتخاب شده" : "Already selected"}</span>}
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <b className="text-vault-900">
                        <bdi>{name(p)}</bdi>
                      </b>
                      {other(p) && (
                        <span className="text-xs text-muted">
                          <bdi>{other(p)}</bdi>
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      <bdi>{p.company}</bdi>
                      {p.licence && ` · ${t.licence[p.licence][locale]}`}
                      {!p.active && ` · ${t.inactive[locale]}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {chosen.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-vault-900">{t.chosen[locale]}</h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {chosen.map((c) => (
              <article key={c.product.id} className="space-y-3 rounded-card border border-line bg-white p-4 text-sm leading-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-vault-900">
                      <bdi>{name(c.product)}</bdi>
                    </h4>
                    {other(c.product) && (
                      <p className="text-xs text-muted">
                        <bdi>{other(c.product)}</bdi>
                      </p>
                    )}
                    {c.product.company && (
                      <p className="text-xs text-muted">
                        <bdi>{c.product.company}</bdi> · {t.kind[c.product.kind][locale]}
                        {c.product.licence && ` · ${t.licence[c.product.licence][locale]}`}
                        {!c.product.active && ` · ${t.inactive[locale]}`}
                      </p>
                    )}
                    {c.product.irc && (
                      <p className="text-xs text-muted">
                        <bdi dir="ltr">IRC {c.product.irc}</bdi>
                        {c.product.packs > 1 && ` · ${t.packs[locale].replace("{n}", n(c.product.packs, locale))}`}
                      </p>
                    )}
                  </div>
                  <button type="button" aria-label={t.remove[locale]} onClick={() => {
                    setChosen((list) => list.filter((x) => x !== c));
                    if (chosen.length === 1) {
                      setPatient([]);
                      setDrugText("");
                    }
                  }} className="rounded-full border border-line p-1.5 text-muted hover:text-red-700">
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div>
                  <p className="font-semibold text-muted">{t.contents[locale]}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {c.confirmed.map((id) => (
                      <span key={id} className="inline-flex items-center gap-1 rounded-full bg-molecule-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                        {label(id)}
                        <button type="button" aria-label={`${t.remove[locale]}: ${ingredient(id)[locale]}`} onClick={() => update(c.product.id, (x) => ({ ...x, confirmed: x.confirmed.filter((i) => i !== id) }))}>
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                    {!c.confirmed.length && <span className="text-xs text-muted">—</span>}
                  </div>
                </div>

                {c.possible.length > 0 && (
                  <div>
                    <p className="font-semibold text-capsule-700">{t.possible[locale]}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {c.possible.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => update(c.product.id, (x) => ({ ...x, ...confirmIngredient(x, id) }))}
                          className="inline-flex items-center gap-1 rounded-full border border-dashed border-capsule-700 px-2.5 py-0.5 text-xs text-ink hover:bg-capsule-400/10"
                        >
                          <Check className="size-3" aria-hidden="true" />
                          {label(id)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label className="block text-xs font-medium text-muted">
                  <Plus className="me-1 inline size-3.5" aria-hidden="true" />
                  {t.addFromBox[locale]}
                  <select
                    className="field-input mt-1"
                    value=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id) update(c.product.id, (x) => ({ ...x, ...confirmIngredient(x, id) }));
                    }}
                  >
                    <option value="">—</option>
                    {[...ingredients]
                      .sort((a, b) => a[locale].localeCompare(b[locale], locale))
                      .filter((i) => !c.confirmed.includes(i.id))
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i[locale]}
                        </option>
                      ))}
                  </select>
                </label>

                {c.product.company && <p className="rounded-xl bg-vault-50 px-3 py-2 text-xs leading-relaxed text-ink">{t.basis[c.product.basis][locale]}</p>}
                {c.product.verify && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-900">{t.verify[locale]}</p>}
                {c.product.topical && <p className="rounded-xl bg-capsule-400/10 px-3 py-2 text-xs leading-relaxed text-ink">{t.topical[locale]}</p>}
              </article>
            ))}
          </div>
          <PatientDrugs locale={locale} patient={patient} setPatient={setPatient} text={drugText} setText={setDrugText} />
        </section>
      )}

      {contents.length > 0 && (
        <section className="space-y-4" aria-live="polite">
          <h3 className="flex flex-wrap items-baseline gap-2 text-lg font-bold text-vault-900">
            {t.results[locale]}
            {sure.length > 0 && <span className="text-sm font-semibold">{fa ? "بر اساس اجزای ثبت‌شده یا انتخابی" : "Recorded or selected ingredients"} ({n(sure.length, locale)})</span>}
            {guessed.length > 0 && <span className="text-sm font-semibold text-amber-900">{fa ? "بر اساس اجزای احتمالی" : "Possible ingredients"} ({n(guessed.length, locale)})</span>}
          </h3>
          {pending && (
            <p className="rounded-xl bg-amber-50 p-3 font-bold text-amber-900">
              {fa ? "بررسی ناقص است. نام‌های تایپ‌شده تا انتخاب از فهرست بررسی نمی‌شوند." : "Incomplete check. Typed entries are not checked until selected."}
            </p>
          )}
          {missing.length > 0 && (
            <p className="rounded-xl bg-amber-50 p-3 font-bold text-amber-900">
              {fa ? "به علت نامشخص بودن اجزا بررسی نشد. اجزا را از روی جعبه وارد کنید" : "Not checked because ingredients are missing. Add ingredients from the box"}: {missing.map((c) => show(name(c.product))).join(fa ? "، " : ", ")}
            </p>
          )}
          {unsupported.length > 0 && (
            <p className="rounded-xl bg-amber-50 p-3 font-bold text-amber-900">
              {fa ? "بررسی نشد؛ برای این داروها دادهٔ تداخل با مکمل نداریم" : "Not checked. No supplement interaction rules for these medicines"}: {unsupported.map((d) => show(d[locale])).join(fa ? "، " : ", ")}
            </p>
          )}
          {uncovered.length > 0 && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {t.uncovered[locale]} {uncovered.map(label).join(fa ? "، " : ", ")}
            </p>
          )}
          {twice.length > 0 && (
            <p className="flex items-start gap-2 rounded-xl border border-capsule-400/40 bg-capsule-400/10 px-4 py-3 text-sm text-ink">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-capsule-700" aria-hidden="true" />
              <span>
                {t.duplicate[locale]} <b>{twice.map(label).join(fa ? "، " : ", ")}</b>
              </span>
            </p>
          )}
          {!pending && !missing.length && !uncovered.length && found.length === 0 && patient.length === 0 && <p className="rounded-xl bg-vault-50 px-4 py-3 text-sm text-ink">{t.nothing[locale]}</p>}
          {!pending && !missing.length && !uncovered.length && clear.length > 0 && (
            <p className="rounded-xl bg-vault-50 px-4 py-3 text-sm text-ink">
              {t.nothingFor[locale]} <b>{clear.map((d) => show(d[locale])).join(fa ? "، " : ", ")}</b>
            </p>
          )}
          {pendingVerification.some((item) => patient.some((d) => (item.drugs as readonly string[]).includes(d.id)) && contents.some((c) => c.confirmed.includes(item.ingredient) || c.possible.includes(item.ingredient))) && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{pendingVerification[0].note[locale]}</p>
          )}
          {routeHeld.length > 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{t.routeUnknown[locale]}</p>}
          {doseHeld.length > 0 && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.doseNote[locale]}</p>
          )}
          <FindingList list={found.filter((f) => !f.doseConditional)} locale={locale} show={show} label={label} />
          {doseHeld.length > 0 && <FindingList list={doseHeld} locale={locale} show={show} label={label} />}
        </section>
      )}

      <p className="rounded-xl border border-capsule-400/40 bg-capsule-400/10 px-4 py-3 text-xs leading-relaxed text-ink">{show(t.disclaimer[locale])}</p>
    </div>
  );
}

function PatientDrugs({ locale, patient, setPatient, text, setText }: {
  locale: Locale;
  patient: SelectedMedicine[];
  setPatient: (d: SelectedMedicine[]) => void;
  text: string;
  setText: (value: string) => void;
}) {
  const list = suggestDrugs(text).filter((d) => !patient.some((p) => p.id === d.id));
  const add = (d: Drug) => {
    setPatient([...patient, { ...d, route: "unknown" }]);
    setText("");
  };
  const show = (s: string) => (locale === "fa" ? isolateText(s) : s);
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <label className="block text-sm font-bold text-vault-900" htmlFor="supplement-drugs">
        {t.drugs[locale]}
      </label>
      <p className="text-xs text-muted">{t.drugsHint[locale]}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {patient.map((d) => (
          <div key={d.id} className="min-w-0 rounded-xl border border-line px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-2 font-semibold text-vault-900">
              <span>{show(d[locale])}</span>
              <button type="button" aria-label={`${t.remove[locale]}: ${d[locale]}`} onClick={() => setPatient(patient.filter((p) => p.id !== d.id))}>
                <X className="size-3" aria-hidden="true" />
              </button>
            </div>
            <label className="mt-1 block text-muted" htmlFor={`supplement-route-${d.id}`}>{t.route[locale]}</label>
            <select
              id={`supplement-route-${d.id}`}
              aria-label={`${t.route[locale]}: ${d[locale]}`}
              className="field-input mt-1"
              value={d.route ?? "unknown"}
              onChange={(e) => setPatient(patient.map((p) => p.id === d.id ? { ...p, route: e.target.value as MedicineRoute } : p))}
            >
              {(Object.keys(t.routeOptions) as MedicineRoute[]).map((route) => (
                <option key={route} value={route}>{t.routeOptions[route][locale]}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <input
        id="supplement-drugs"
        dir={text ? "auto" : locale === "fa" ? "rtl" : "ltr"}
        autoComplete="off"
        className="field-input mt-2"
        value={text}
        placeholder={t.drugsPlaceholder[locale]}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          const exact = list.filter((d) => [d.en, d.fa, ...(d.aliases ?? [])].some((name) => name.toLowerCase() === text.trim().toLowerCase()));
          if (exact.length === 1) add(exact[0]);
        }}
      />
      {text.trim() && (
        <p role="status" className="mt-2 text-sm font-semibold text-amber-900">
          {list.length
            ? locale === "fa" ? "هنوز اضافه نشده است. دارو را از فهرست انتخاب کنید." : "Not added yet. Choose a medicine from the list."
            : locale === "fa" ? "داروی جدیدی اضافه نشد. داروهای انتخاب‌شده را ببینید یا نام ژنریک را بدون دوز وارد کنید." : "No new medicine added. Check selected medicines or enter the generic name without a dose."}
        </p>
      )}
      {list.length > 0 && (
        <ul className="mt-1 divide-y divide-line rounded-xl border border-line text-sm">
          {list.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => add(d)} className="w-full px-3 py-2 text-start hover:bg-molecule-50">
                {show(d[locale])}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FindingList({ list, locale, show, label }: { list: Finding[]; locale: Locale; show: (s: string) => string; label: (id: string) => string }) {
  const comma = locale === "fa" ? "، " : ", ";
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {list.map((finding) => {
        const { rule, via, drugs, ingredientConfirmed, routeStatus } = finding;
        return (
          <article key={`${rule.id}-${routeStatus}`} className={`rounded-card border border-s-4 border-line bg-white p-4 text-sm leading-7 ${routeStatus === "not-applicable" ? "border-s-line" : tone[rule.severity].edge}`}>
            {!ingredientConfirmed && <p className="mb-2 rounded-lg bg-amber-50 px-2 font-bold text-amber-900">{t.possibleTitle[locale]}</p>}
            {routeStatus !== "applies" && <p className="mb-2 rounded-lg bg-amber-50 px-2 font-bold text-amber-900">{routeStatus === "unconfirmed" ? t.routeUnknown[locale] : t.routeNotApplicable[locale]}</p>}
            {rule.dose && <p className="mb-2 rounded-lg bg-amber-50 px-2 font-bold text-amber-900">{rule.dose.note[locale]}</p>}
            <div className="flex items-start justify-between gap-3">
              <h4 className="font-bold text-vault-900">{show(rule.drugs[locale])}</h4>
              {routeStatus !== "not-applicable" && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[rule.severity].pill}`}>{routeStatus === "unconfirmed" ? `${t.potentialSeverity[locale]}: ` : ""}{t.severity[rule.severity][locale]}</span>}
            </div>
            <p className="mt-1"><EvidenceGradeBadge grade={rule.grade} locale={locale} /></p>
            {rule.primarySource !== "verified" && <p className="text-xs font-semibold text-amber-900">{rule.primarySource}</p>}
            {drugs.length > 0 && (
              <p className="font-semibold text-red-800">
                {t.concerns[locale]}: {drugs.map((d) => show(`${d[locale]} (${t.routeOptions[d.route ?? "unknown"][locale]})`)).join(comma)}
              </p>
            )}
            <p>
              <span className="font-semibold text-muted">{t.via[locale]}: </span>
              {via.map(label).join(comma)}
            </p>
            {routeStatus !== "not-applicable" && <p>
              <span className="font-semibold text-muted">{t.effect[locale]}: </span>
              {show(rule.effect[locale])}
            </p>}
            <p>
              <span className="font-semibold text-muted">{t.action[locale]}: </span>
              {show(findingAction(finding)[locale])}
            </p>
            <p className="mt-1 text-xs text-muted">{t.evidence[rule.evidence][locale]}</p>
            <SupplementRefs refs={rule.refs} locale={locale} />
          </article>
        );
      })}
    </div>
  );
}
