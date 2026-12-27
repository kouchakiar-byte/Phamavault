"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { bi, type Bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { account } from "@/content/account";
import { isolateText } from "@/lib/bidi";
import { copy } from "@/content/site";
import { refUrl, refsForTitle } from "@/content/calculations";
import { BiTitle } from "../ui";
import { calculations } from "@/content/calculations";

/* Shared building blocks for every calculator panel. */

const { exampleBadge } = account.gate;

export type Values = Record<string, string>;
export type Ctx = { locale: Locale; v: Values; set: (key: string, value: string) => void; /** Worked example only: inputs are locked. */ demo?: boolean };

export const num = (s: string | undefined) => parseFloat(s ?? "");

// ---------- shared building blocks ----------

export function NumberInput({ ctx, id, label, readOnly = false }: { ctx: Ctx; id: string; label: Bi; readOnly?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted">
        {label[ctx.locale]}
      </label>
      <input
        id={id}
        type="number"
        step="any"
        className="field-input"
        value={ctx.v[id] ?? ""}
        readOnly={readOnly}
        onChange={(e) => ctx.set(id, e.target.value)}
      />
    </div>
  );
}

export type Preset = { label: Bi; values: string[] };

/** A select whose options fill (and lock) a set of number inputs, plus "custom". */
export function PresetSelect({ ctx, id, label, presets, targets }: { ctx: Ctx; id: string; label: Bi; presets: Preset[]; targets: string[] }) {
  const value = ctx.v[id] ?? "0";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted">
        {label[ctx.locale]}
      </label>
      <select
        id={id}
        className="field-input"
        value={value}
        onChange={(e) => {
          ctx.set(id, e.target.value);
          const preset = presets[Number(e.target.value)];
          if (preset) targets.forEach((t, i) => ctx.set(t, preset.values[i]));
        }}
      >
        {presets.map((p, i) => (
          <option key={i} value={i}>
            {p.label[ctx.locale]}
          </option>
        ))}
        <option value="custom">{copy.common.custom[ctx.locale]}</option>
      </select>
    </div>
  );
}

export const isLocked = (ctx: Ctx, id: string) => (ctx.v[id] ?? "0") !== "custom";

export function Select({ ctx, id, label, options }: { ctx: Ctx; id: string; label: Bi; options: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted">
        {label[ctx.locale]}
      </label>
      <select id={id} className="field-input" value={ctx.v[id]} onChange={(e) => ctx.set(id, e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

/** A select with bilingual option labels. */
export function Choice({ ctx, id, label, options }: { ctx: Ctx; id: string; label: Bi; options: { value: string; label: Bi }[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted">
        {label[ctx.locale]}
      </label>
      <select id={id} className="field-input" value={ctx.v[id]} onChange={(e) => ctx.set(id, e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label[ctx.locale]}
          </option>
        ))}
      </select>
    </div>
  );
}

export type Result = { label: Bi; value: string; hidden?: boolean };

const REVEAL_MS = 3000;

/** Decorative only. Never substitute simulated numbers for the calculated values. */
function DigitRain({ locale }: { locale: Locale }) {
  return (
    <div className="absolute inset-0 isolate flex items-center justify-center overflow-hidden rounded-xl bg-[#031b1c] motion-reduce:hidden print:hidden">
      <style>{`
        @keyframes pvCalcRain { to { transform: translateY(50%); } }
        @keyframes pvCalcProgress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      `}</style>
      <div aria-hidden="true" dir="ltr" className="absolute inset-0 -z-10 flex justify-around overflow-hidden font-mono text-xs select-none">
        {Array.from({ length: 24 }, (_, i) => {
          const digits = String(314159265 + i * 2718281);
          return (
            <span
              key={i}
              className="relative -top-full h-[200%] text-center text-emerald-400"
              style={{ animation: `pvCalcRain ${750 + (i * 137) % 610}ms linear -${i * 83}ms infinite` }}
            >
              {[0, 1].map((half) => (
                <span key={half} className="flex h-1/2 flex-col justify-evenly leading-none" style={{ maskImage: "linear-gradient(transparent, #000 80%, #000 90%, transparent)" }}>
                  <span className="whitespace-pre text-emerald-400/70">{digits.slice(0, 6).split("").join("\n")}</span>
                  <span className="text-emerald-100" style={{ textShadow: "0 0 7px #34efab" }}>{digits[6]}</span>
                </span>
              ))}
            </span>
          );
        })}
      </div>
      <span className="rounded-full border border-emerald-300/30 bg-[#031b1c]/95 px-4 py-1.5 text-sm font-bold text-emerald-100">
        {locale === "fa" ? "در حال محاسبه…" : "Calculating…"}
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-emerald-300" style={{ animation: `pvCalcProgress ${REVEAL_MS}ms linear both` }} />
    </div>
  );
}

export function Panel({ ctx, title, form, results, message, note, children }: {
  ctx: Ctx;
  title: Bi;
  form: ReactNode;
  results: Result[];
  message?: string;
  note: Bi;
  children?: ReactNode;
}) {
  const visible = results.filter((r) => !r.hidden);
  const signature = JSON.stringify(visible.map((r) => [r.label.en, r.value]));
  const [beforeEdit, setBeforeEdit] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Capture before each input handler updates the live results. A new edit cancels
  // the previous reveal. Never queue numeric snapshots to display later.
  function beginEdit() {
    window.clearTimeout(timer.current);
    if (ctx.demo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBeforeEdit(null);
      return;
    }
    setBeforeEdit(signature);
    timer.current = window.setTimeout(() => setBeforeEdit(null), REVEAL_MS);
  }
  const revealing = beforeEdit !== null && beforeEdit !== signature && !ctx.demo && !message
    && visible.some((r) => r.value !== DASH && /[0-9]/.test(r.value));
  const calc = calculations.find((c) => c.title === title);
  const panelId = `calc-panel-${calc?.key ?? "tool"}`;
  const equation = calc?.equation ?? "";

  return (
    <div
      id={panelId}
      className="pv-calc-panel flex flex-col gap-5 rounded-card border border-line bg-white p-6"
      onChangeCapture={beginEdit}
      onClickCapture={(event) => {
        // Presets and add/remove row buttons can also change a result.
        if (event.target instanceof Element && event.target.closest("button")) beginEdit();
      }}
    >
      <div className="pv-print-only hidden border-b border-line pb-3">
        <p className="text-sm font-bold text-vault-900">PharmaVault · pharmavault.ir</p>
        <p className="text-lg font-extrabold text-vault-900">{title[ctx.locale]}</p>
        <p className="text-xs text-muted">
          {bi("Printed", "زمان چاپ")[ctx.locale]}: <span data-print-stamp />
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BiTitle as="h2" text={title} locale={ctx.locale} className="text-xl font-bold text-vault-900" />
        <div className="flex flex-wrap items-center gap-2">
          {ctx.demo && (
            <span className="rounded-full border border-capsule-400/60 bg-capsule-50 px-3 py-1 text-xs font-semibold text-capsule-700">{exampleBadge[ctx.locale]}</span>
          )}
        </div>
      </div>
      {equation && (
        <p className="rounded-lg bg-vault-50 px-3 py-2 font-mono text-xs text-molecule-700" dir="ltr">
          {equation}
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">{form}</div>
        <div className="relative h-fit min-w-0 rounded-xl bg-vault-50 p-5" aria-live="polite" aria-atomic="true" aria-busy={revealing}>
          {revealing && <DigitRain key={signature} locale={ctx.locale} />}
          <div className={revealing ? "invisible flex flex-col gap-3 motion-reduce:visible print:visible" : "flex flex-col gap-3"}>
            {visible.map((r) => (
              <div key={r.label.en} className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-2.5 text-sm text-muted">
                <span>{r.label[ctx.locale]}</span>
                {/[؀-ۿ]/.test(r.value) ? (
                  <b className="text-[1.05rem] font-bold text-vault-900">{isolateText(r.value)}</b>
                ) : (
                  <b className="font-mono text-[1.05rem] font-bold text-vault-900 tabular-nums" dir="ltr">
                    {r.value}
                  </b>
                )}
              </div>
            ))}
            <p className="min-h-5 text-sm text-warn">{message}</p>
          </div>
        </div>
      </div>
      {children}
      <p className="text-sm text-muted">{note[ctx.locale]}</p>
      <References refs={refsForTitle(title)} locale={ctx.locale} />
      <p className="pv-print-only hidden border-t border-line pt-3 text-xs text-muted">
        PharmaVault · {bi("Laboratory calculation report. Confirm every figure against the current pharmacopoeia and your SOP.", "گزارش محاسبه آزمایشگاهی. هر عدد را با فارماکوپه جاری و SOP سازمان تطبیق دهید.")[ctx.locale]}
      </p>
    </div>
  );
}

/** Current editions of the references, one isolated chip each so Latin text keeps its order. */
function References({ refs, locale }: { refs: string[]; locale: Locale }) {
  if (!refs.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-line pt-3 text-xs text-muted">
      <span className="font-bold text-vault-900">{bi("References (current editions):", "رفرنس‌ها (آخرین ویرایش):")[locale]}</span>
      {refs.map((r) => {
        const url = refUrl(r);
        const pill = "rounded-lg border border-line bg-white px-2 py-0.5";
        return url ? (
          <a
            key={r}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className={`${pill} text-molecule-700 underline-offset-2 hover:border-molecule-500 hover:underline`}
          >
            {r} ↗
          </a>
        ) : (
          <bdi key={r} dir="ltr" className={pill}>
            {r}
          </bdi>
        );
      })}
    </p>
  );
}

export const DASH = "–";
export const bad = (ctx: Ctx) => copy.common.badInput[ctx.locale];

/** Parse a list of numbers typed with spaces, commas or new lines; Persian and Arabic digits are accepted. */
export function parseList(s: string | undefined): number[] {
  const latin = (s ?? "")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".");
  return latin
    .split(/[\s,;،]+/)
    .filter(Boolean)
    .map(Number);
}

/** A text area for a list of numbers. */
export function ListInput({ ctx, id, label, rows = 2 }: { ctx: Ctx; id: string; label: Bi; rows?: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted">
        {label[ctx.locale]}
      </label>
      <textarea
        id={id}
        rows={rows}
        dir="ltr"
        className="field-input font-mono text-sm"
        value={ctx.v[id] ?? ""}
        onChange={(e) => ctx.set(id, e.target.value)}
      />
    </div>
  );
}

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Sample standard deviation (n − 1). */
export function sd(xs: number[]) {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

export const listNote = bi(
  "Separate values with spaces, commas or new lines.",
  "مقادیر را با فاصله، ویرگول یا خط جدید از هم جدا کنید.",
);

/** Keep a Latin formula in left-to-right order inside Persian text. */
export const ltr = (s: string) => `⁦${s}⁩`;
