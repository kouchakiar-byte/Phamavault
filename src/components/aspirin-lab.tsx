"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";

import { lessons } from "./chemistry-models";
import { chemistryFormula as formula, matchingChemistryLessons } from "./chemistry-search";
type Model = (typeof lessons)[number];
const colors = { C: "#32c8c6", O: "#ff665d", N: "#899cff" };
const initial = { pitch: 0.32, yaw: -0.31, zoom: 1 };
function renderModel(canvas: HTMLCanvasElement, view: typeof initial, selected: number, model: Model, labels: boolean) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w, h) * view.zoom / (2.35 * (model.radius + 0.45));
  const s = Math.sin(view.yaw), t = Math.cos(view.yaw);
  const u = Math.sin(view.pitch), v = Math.cos(view.pitch);
  const atoms = model.atoms.map(({ x, y, z }) => {
    const depth = z * t - x * s;
    const d = depth * v + y * u;
    const k = scale * 45 / (45 - d);
    return { x: w / 2 + (x * t + z * s) * k, y: h / 2 + (y * v - depth * u) * k, d, r: k * 0.395 };
  });
  const layers: { depth: number; group: number; paint: () => void }[] = [];
  atoms.forEach(({ x, y, d, r }, index) => {
    layers.push({ depth: d + 0.34, group: model.atoms[index].group, paint() {
      const color = colors[model.atoms[index].element];
      const fill = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, 0, x, y, r);
      fill.addColorStop(0, "white");
      fill.addColorStop(0.2, color);
      fill.addColorStop(0.55, color);
      fill.addColorStop(0.94, "#082637");
      fill.addColorStop(1, color);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (labels) {
        ctx.font = "bold " + Math.max(10, r * 0.88) + "px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#071d33";
        ctx.fillText(model.atoms[index].element, x, y);
      }
    } });
  });
  for (const [from, to, order] of model.bonds) {
    const a = atoms[from], b = atoms[to];
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const offset = order === 2 ? scale * 0.115 / length : 0;
    // Split bonds so rotating past another atom preserves depth ordering.
    for (let i = 0; i < 8; i++) {
      layers.push({ depth: a.d + (b.d - a.d) * (i + 0.5) / 8, group: model.atoms[to].group, paint() {
        ctx.lineWidth = scale * (order === 2 ? 0.13 : 0.19);
        ctx.lineCap = "round";
        ctx.strokeStyle = "#d3eaf3";
        for (const side of order === 2 ? [-1, 1] : [0]) {
          const x = a.x + dx * i / 8 + dy * offset * side;
          const y = a.y + dy * i / 8 - dx * offset * side;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + dx / 8, y + dy / 8);
          ctx.stroke();
        }
      } });
    }
  }
  for (const layer of layers.sort((a, b) => a.depth - b.depth)) {
    ctx.globalAlpha = selected < 0 || selected === layer.group ? 1 : 0.14;
    layer.paint();
  }
  ctx.globalAlpha = 1;
}

function Viewer({ locale, model, selected, clear }: {
  locale: Locale; model: Model; selected: number; clear: () => void;
}) {
  const fa = locale === "fa";
  const [labels, setLabels] = useState(true);
  const [spin, setSpin] = useState(false);
  const [touchRotation, setTouchRotation] = useState(false);
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ...initial });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const draw = () => renderModel(el, view.current, selected, model, labels);
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    let frame = 0, last = performance.now();
    function animate(time: number) {
      if (time - last >= 32) {
        view.current.yaw += Math.min(time - last, 60) * 0.00052;
        last = time;
        draw();
      }
      frame = requestAnimationFrame(animate);
    }
    if (spin) frame = requestAnimationFrame(animate);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [selected, spin, model, labels]);

  function change(patch: Partial<typeof initial>) {
    Object.assign(view.current, patch);
    if (canvas.current) renderModel(canvas.current, view.current, selected, model, labels);
  }

  function stopDragging() {
    const active = drag.current;
    drag.current = null;
    if (active && canvas.current?.hasPointerCapture(active.id)) canvas.current.releasePointerCapture(active.id);
  }

  const control = "min-h-11 min-w-11 rounded-xl border border-white/25 aria-pressed:bg-teal-700 px-3 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";
  return (
    <div className="flex min-w-0 flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse,#125465,#071d33_76%)] py-4">
      <div className="flex gap-5 text-sm" dir="ltr">
        {(["C", "O", "N"] as const).filter(key => model.atoms.some(a => a.element === key)).map(key =>
          <span key={key}><b style={{color: colors[key]}}>● {key}</b> {fa ? {C:"کربن",O:"اکسیژن",N:"نیتروژن"}[key] : {C:"Carbon",O:"Oxygen",N:"Nitrogen"}[key]}</span>
        )}
      </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-4 text-sm">
            <button type="button" className={control} aria-pressed={touchRotation} aria-controls={id}
              onClick={() => { stopDragging(); setTouchRotation(!touchRotation); }}>
              {fa ? "چرخش با لمس" : "Touch rotation"}
            </button>
            <p id={id + "-help"} className="text-center text-slate-200">
              {touchRotation
                ? (fa ? "با انگشت بچرخان؛ برای پیمایش صفحه، چرخش با لمس را خاموش کن." : "Drag with your finger. Turn off touch rotation to scroll the page.")
                : (fa ? "پیمایش آزاد است؛ برای چرخش با انگشت، دکمه را فعال کن." : "Scroll freely. Enable touch rotation to drag with your finger.")}
            </p>
          </div>
          <canvas id={id} ref={canvas} tabIndex={0} className="h-[clamp(16rem,75vw,24rem)] w-full cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-teal-300"
            style={{ touchAction: touchRotation ? "none" : "auto" }}
            aria-label={fa ? "مدل مولکولی، چرخش با ماوس یا کلیدهای جهت‌نما؛ لمس با دکمهٔ چرخش فعال می‌شود." : "Molecular model. Drag with a mouse or use arrow keys. Enable touch rotation to drag with a finger."}
            aria-describedby={id + "-help " + id + "-caveat"}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0 || (e.pointerType !== "mouse" && !touchRotation)) return;
              setSpin(false);
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              change({ yaw: view.current.yaw + (e.clientX - d.x) * 0.012, pitch: view.current.pitch - (e.clientY - d.y) * 0.012 });
              d.x = e.clientX;
              d.y = e.clientY;
            }}
            onPointerUp={(e) => { if (drag.current?.id === e.pointerId) stopDragging(); }}
            onPointerCancel={(e) => { if (drag.current?.id === e.pointerId) stopDragging(); }}
            onLostPointerCapture={(e) => { if (drag.current?.id === e.pointerId) drag.current = null; }}
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
              e.preventDefault();
              setSpin(false);
              change({
                yaw: view.current.yaw + (e.key === "ArrowLeft" ? -0.15 : e.key === "ArrowRight" ? 0.15 : 0),
                pitch: view.current.pitch + (e.key === "ArrowUp" ? 0.15 : e.key === "ArrowDown" ? -0.15 : 0),
              });
            }} />
          <p id={id + "-caveat"} className="max-w-prose px-4 text-center text-sm leading-relaxed text-slate-300">
            {fa
              ? "مدل شماتیک آموزشی است؛ هیدروژن‌ها نمایش داده نشده‌اند و مختصات برای اندازه‌گیری طول و زاویهٔ پیوندها مناسب نیستند."
              : "Schematic educational model. Hydrogens are omitted; coordinates are not suitable for bond length or angle measurements."}
          </p>
          <div dir="ltr" className="flex flex-wrap justify-center gap-2 text-sm">
            <button className={control} aria-label={fa ? "کوچک‌نمایی" : "Zoom out"} onClick={() => change({ zoom: Math.max(0.55, view.current.zoom / 1.16) })}>−</button>
            <button className={control} aria-label={fa ? "بزرگ‌نمایی" : "Zoom in"} onClick={() => change({ zoom: Math.min(2.25, view.current.zoom * 1.16) })}>+</button>
            <button className={control} aria-label={fa ? "نمای اولیه" : "Reset view"} onClick={() => { setSpin(false); clear(); change(initial); }}>↺</button>
            <button className={control} aria-pressed={labels} onClick={() => setLabels(!labels)}>{fa ? "نماد اتم‌ها" : "Labels"}</button>
            <button className={control} aria-pressed={spin} onClick={() => setSpin(!spin)}>
              {spin ? (fa ? "توقف چرخش" : "Pause") : (fa ? "چرخش خودکار" : "Auto-rotate")}
            </button>
          </div>
        </div>
  );
}

const chip = "rounded-xl border border-white/25 px-3 py-2 hover:bg-white/10 aria-pressed:border-teal-300 aria-pressed:bg-teal-800";

function Study({ model, locale, comparing }: { model: Model; locale: Locale; comparing: boolean }) {
  const fa = locale === "fa";
  const [selected, select] = useState(-1);
  const [answer, respond] = useState<number | null>(null);
  return (
    <article className="min-w-0 overflow-hidden rounded-3xl border border-line bg-white">
      <div className="bg-[#071d33] text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
          <h2 className="text-2xl font-bold text-[#f3ce81]">{model.name[locale]}</h2>
          <div dir="ltr" className="text-[#76dbd7]">{fa && model.name.en + " · "}{formula(model)}</div>
        </div>
        <div className={comparing ? "" : "lg:grid lg:grid-cols-[3fr_2fr] lg:items-center"}>
          <Viewer model={model} selected={selected} clear={() => select(-1)} locale={locale} />
          <div className="p-5">
            <p className="mb-4 leading-8">{model.insight[locale]}</p>
            <p className="mb-2 text-sm text-teal-200">
              {fa ? "برای برجسته‌سازی، یک بخش را انتخاب کن" : "Select a part to highlight it"}
            </p>
            <div className="flex flex-wrap gap-2">
              <button className={chip} aria-pressed={selected < 0} onClick={() => select(-1)}>{fa ? "همه" : "All"}</button>
              {model.groups.map((g, i) => (
                <button key={g.en} className={chip} aria-pressed={selected === i}
                  onClick={() => select(selected === i ? -1 : i)}>{g[locale]}</button>
              ))}
            </div>
            <a href={"https://webbook.nist.gov/cgi/cbook.cgi?ID=C" + model.cas.replaceAll("-", "")}
              target="_blank" rel="noopener noreferrer" dir="ltr"
              className="mt-5 inline-block text-sm text-teal-200 underline underline-offset-4">
              NIST · CAS {model.cas}
            </a>
          </div>
        </div>
      </div>
      <section className="p-5">
        <h3 className="font-bold text-molecule-700">{fa ? "خودت را بسنج" : "Check your understanding"}</h3>
        <p className="my-3">{model.question[locale]}</p>
        {model.groups.map((g, i) => (
          <button key={g.en} aria-pressed={answer === i} onClick={() => { respond(i); select(i); }}
            className="me-2 mb-2 rounded-xl border border-line px-4 py-2 hover:bg-slate-100 aria-pressed:bg-teal-800 aria-pressed:text-white">
            {g[locale]}
          </button>
        ))}
        <p aria-live="polite">
          {answer !== null && (answer === model.answer
            ? (fa ? "درست است. " : "Correct. ") + model.explanation[locale]
            : fa ? "بخش انتخابی را روی مدل ببین و دوباره امتحان کن." : "Inspect the highlighted part and try again.")}
        </p>
      </section>
    </article>
  );
}

export function ChemistryLab({ locale }: { locale: Locale }) {
  const fa = locale === "fa";
  const [index, setIndex] = useState(0);
  const [other, compare] = useState<number | null>(null);
  const [query, search] = useState("");
  const model = lessons[index];
  const matches = matchingChemistryLessons(query);
  const label = fa ? "جست‌وجوی نام، فرمول، گروه عاملی یا CAS" : "Search by name, formula, group or CAS";
  return (
    <>
      <div className="mb-5 rounded-2xl border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input type="search" value={query} onChange={e => search(e.target.value)} aria-label={label}
            placeholder={label} className="min-w-0 grow basis-72 rounded-xl border border-line p-3" />
          <button className="rounded-xl bg-teal-800 px-4 py-3 font-bold text-white hover:bg-teal-900"
            aria-pressed={other !== null} onClick={() => compare(other === null ? model.pair : null)}>
            {other !== null ? (fa ? "پایان مقایسه" : "End comparison") : fa ? "مقایسهٔ ساختارها" : "Compare structures"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {matches.map(i => (
            <button key={i} aria-pressed={index === i}
              className="rounded-xl border border-line px-3 py-2 text-sm hover:bg-teal-50 aria-pressed:border-teal-700 aria-pressed:bg-teal-100 aria-pressed:font-bold aria-pressed:text-teal-900"
              onClick={() => {
                if (other === i) compare(index);
                setIndex(i);
                search("");
              }}>{lessons[i].name[locale]}</button>
          ))}
          {!matches.length && <p role="status">{fa ? "موردی پیدا نشد. نام دیگری امتحان کن." : "No matches. Try another term."}</p>}
        </div>
        {other !== null && (
          <label className="mt-4 flex flex-wrap items-center gap-3 font-bold">
            {fa ? "مقایسهٔ " + model.name.fa + " با" : "Compare " + model.name.en + " with"}
            <select value={other} onChange={e => compare(Number(e.target.value))}
              className="max-w-full rounded-xl border border-line bg-white p-2">
              {lessons.map((m,i) => i === index ? null : <option key={m.cas} value={i}>{m.name[locale]}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className={other === null ? "" : "grid items-start gap-4 md:grid-cols-2"}>
        <Study key={model.cas} model={model} locale={locale} comparing={other !== null} />
        {other !== null && <Study key={lessons[other].cas} model={lessons[other]} locale={locale} comparing />}
      </div>
    </>
  );
}
