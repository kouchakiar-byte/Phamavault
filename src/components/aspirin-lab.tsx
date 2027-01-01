"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";

const groups = [
  {
    fa: "حلقهٔ آروماتیک", en: "Aromatic ring", formula: "C₆",
    detail: {
      fa: "شش کربن حلقه را می‌سازند. پیوندهای دوگانهٔ متناوب یکی از روش‌های نمایش آروماتیسیته‌اند.",
      en: "Six carbon atoms form the ring. Alternating double bonds are one way to represent aromaticity.",
    },
  },
  {
    fa: "گروه کربوکسیل", en: "Carboxyl group", formula: "–COOH",
    detail: {
      fa: "کربن این گروه با پیوند دوگانه به یک اکسیژن و با پیوند یگانه به گروه هیدروکسیل متصل است.",
      en: "The carboxyl carbon is double-bonded to one oxygen and single-bonded to a hydroxyl group.",
    },
  },
  {
    fa: "گروه استری", en: "Ester group", formula: "–O–C(=O)–CH₃",
    detail: {
      fa: "از حلقه به سمت بیرون حرکت کن. ابتدا یک اکسیژن و سپس کربن کربونیل را می‌بینی.",
      en: "Follow the bond out of the ring. It reaches oxygen first, then the carbonyl carbon.",
    },
  },
];

// Heavy atoms only. Coordinates are illustrative, not a minimized conformer.
const positions = [
  ...Array.from({ length: 6 }, (_, i) => {
    const angle = (i + 0.5) * Math.PI / 3;
    return [1.4 * Math.cos(angle), 1.4 * Math.sin(angle), 0];
  }),
  [2.52, 1.45, 0], [2.56, 2.66, 0.15], [3.66, 0.78, -0.12],
  [2.4, -1.39, 0], [2.47, -2.56, 0.67], [1.56, -2.97, 1.35], [3.78, -3.22, 0.53],
];
const bonds = [
  [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
  [0, 6, 1], [6, 7, 2], [6, 8, 1], [5, 9, 1], [9, 10, 1], [10, 11, 2], [10, 12, 1],
];
const initial = { pitch: 0.32, yaw: -0.31, zoom: 1 };
const groupOf = (index: number) => index < 6 ? 0 : index < 9 ? 1 : 2;

function renderModel(canvas: HTMLCanvasElement, view: typeof initial, selected: number) {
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
  const scale = Math.min(w, h) * view.zoom / 8.4;
  const s = Math.sin(view.yaw), t = Math.cos(view.yaw);
  const u = Math.sin(view.pitch), v = Math.cos(view.pitch);
  const atoms = positions.map(([x0, y0, z0]) => {
    const x = x0 - 1.2, y = y0 + 0.25, z = z0 - 0.2;
    const depth = z * t - x * s;
    const d = depth * v + y * u;
    const k = scale * 22 / (22 - d);
    return { x: w / 2 + (x * t + z * s) * k, y: h / 2 + (y * v - depth * u) * k, d, r: k * 0.395 };
  });
  const layers: { depth: number; group: number; paint: () => void }[] = [];
  atoms.forEach(({ x, y, d, r }, index) => {
    layers.push({ depth: d + 0.34, group: groupOf(index), paint() {
      const color = [7, 8, 9, 11].includes(index) ? "#ff665d" : "#32c8c6";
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
    } });
  });
  for (const [from, to, order] of bonds) {
    const a = atoms[from], b = atoms[to];
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const offset = order === 2 ? scale * 0.115 / length : 0;
    // Split bonds so rotating past another atom preserves depth ordering.
    for (let i = 0; i < 8; i++) {
      layers.push({ depth: a.d + (b.d - a.d) * (i + 0.5) / 8, group: groupOf(to), paint() {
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

export function AspirinLab({ locale }: { locale: Locale }) {
  const fa = locale === "fa";
  const [selected, select] = useState(-1);
  const [answer, respond] = useState<number | null>(null);
  const [spin, setSpin] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ...initial });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const draw = () => renderModel(el, view.current, selected);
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
  }, [selected, spin]);

  function change(patch: Partial<typeof initial>) {
    Object.assign(view.current, patch);
    if (canvas.current) renderModel(canvas.current, view.current, selected);
  }

  const control = "min-h-11 min-w-11 rounded-xl border border-white/25 px-3 hover:bg-white/15";
  return (
    <>
      <div className="grid overflow-hidden rounded-3xl bg-[#071d33] text-white lg:grid-cols-[2fr_3fr]">
        <div className="p-5 sm:p-8">
          <h2 className="text-3xl font-bold text-[#f3ce81]">{fa ? "آسپرین" : "Aspirin"}</h2>
          <p dir="ltr" className="mt-2 text-[#76dbd7] rtl:text-right">Acetylsalicylic acid · C₉H₈O₄</p>
          <p aria-live="polite" className="my-5 min-h-24 leading-8">
            {selected >= 0 ? groups[selected].detail[locale] : fa
              ? "حلقهٔ شش‌کربنی را پیدا کن. برای دیدن هر گروه، نامش را انتخاب کن و برای بازگشت به مدل کامل دوباره روی همان نام بزن."
              : "Find the six-carbon ring. Select a group to highlight it, then select it again to see the whole model."}
          </p>
          {groups.map((group, i) => (
            <button key={group.formula} type="button" aria-pressed={selected === i}
              className="mb-2 flex w-full items-center justify-between gap-2 rounded-xl border border-white/25 px-3 py-3 text-start hover:bg-white/10 aria-pressed:border-teal-300 aria-pressed:bg-teal-800"
              onClick={() => select(selected === i ? -1 : i)}>
              {group[locale]} <span dir="ltr" className="text-sm text-slate-200">{group.formula}</span>
            </button>
          ))}
        </div>
        <div className="row-start-1 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse,#125465,#071d33_76%)] py-5 lg:row-start-auto">
          <div className="flex gap-5 text-sm">
            <span><b className="text-[#32c8c6]">●</b> {fa ? "کربن" : "Carbon"}</span>
            <span><b className="text-[#ff665d]">●</b> {fa ? "اکسیژن" : "Oxygen"}</span>
          </div>
          <canvas ref={canvas} tabIndex={0} className="h-[clamp(16rem,75vw,24rem)] w-full touch-none cursor-grab active:cursor-grabbing"
            aria-label={fa ? "مدل آسپرین، چرخش با کشیدن یا کلیدهای جهت‌نما" : "Aspirin model. Drag or use the arrow keys to rotate."}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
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
            onLostPointerCapture={() => { drag.current = null; }}
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
              e.preventDefault();
              setSpin(false);
              change({
                yaw: view.current.yaw + (e.key === "ArrowLeft" ? -0.15 : e.key === "ArrowRight" ? 0.15 : 0),
                pitch: view.current.pitch + (e.key === "ArrowUp" ? 0.15 : e.key === "ArrowDown" ? -0.15 : 0),
              });
            }} />
          <p className="text-sm text-slate-200">{fa ? "برای چرخش، مدل را با انگشت یا ماوس بکش" : "Drag to rotate the model"}</p>
          <div dir="ltr" className="flex flex-wrap justify-center gap-2 text-sm">
            <button className={control} aria-label={fa ? "کوچک‌نمایی" : "Zoom out"} onClick={() => change({ zoom: Math.max(0.55, view.current.zoom / 1.16) })}>−</button>
            <button className={control} aria-label={fa ? "بزرگ‌نمایی" : "Zoom in"} onClick={() => change({ zoom: Math.min(2.25, view.current.zoom * 1.16) })}>+</button>
            <button className={control} aria-label={fa ? "نمای اولیه" : "Reset view"} onClick={() => { setSpin(false); select(-1); change(initial); }}>↺</button>
            <button className={control} aria-pressed={spin} onClick={() => setSpin(!spin)}>
              {spin ? (fa ? "توقف چرخش" : "Pause") : (fa ? "چرخش خودکار" : "Auto-rotate")}
            </button>
          </div>
        </div>
      </div>
      <section className="mt-5 rounded-2xl border border-line bg-white p-5">
        <h2 className="font-bold text-molecule-700">{fa ? "خودت را بسنج" : "Check your understanding"}</h2>
        <p className="my-3">{fa ? "کدام گروه از طریق اکسیژن به حلقه متصل است؟" : "Which group connects to the ring through oxygen?"}</p>
        {[1, 2].map(i => (
          <button key={i} aria-pressed={answer === i} onClick={() => { respond(i); select(i); }}
            className="me-2 mb-2 rounded-xl border border-line px-4 py-2 hover:bg-slate-100 aria-pressed:bg-teal-800 aria-pressed:text-white">
            {groups[i][locale]}
          </button>
        ))}
        <p aria-live="polite">
          {answer === 2 && (fa ? "درست است. اکسیژن بین حلقه و کربن کربونیل گروه استری قرار دارد." : "Correct. Oxygen sits between the ring and the ester carbonyl carbon.")}
          {answer === 1 && (fa ? "دوباره امتحان کن. گروه کربوکسیل از طریق کربن به حلقه متصل است." : "Try again. The carboxyl group connects to the ring through carbon.")}
        </p>
      </section>
    </>
  );
}
