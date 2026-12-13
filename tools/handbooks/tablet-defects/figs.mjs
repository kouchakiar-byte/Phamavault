import { C, svg, T, fig, flag } from "./lib.mjs";

/** Original schematic of the USP &lt;1062&gt; appearance split. English labels only. */
export function splitFig() {
  const band = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.tealL}" stroke="${C.navy}" stroke-width="1.6"/>`;
  const cap = `
    ${band(36, 86, 150, 72)}
    <path d="M48 70 Q111 34 174 70 Q111 96 48 70Z" fill="${C.goldL}" stroke="${C.goldD}" stroke-width="1.5"/>
    <line x1="52" y1="80" x2="170" y2="80" stroke="${C.red}" stroke-width="1.3" stroke-dasharray="3 2"/>
    ${T(111, 28, "crown / band edge", { size: 9, fill: C.muted })}
    ${T(111, 186, "Capping", { size: 12, fill: C.navy, weight: 700 })}
  `;
  const lam = `
    ${band(250, 86, 150, 72)}
    <line x1="272" y1="110" x2="378" y2="110" stroke="${C.red}" stroke-width="1.5"/>
    <line x1="272" y1="132" x2="378" y2="132" stroke="${C.red}" stroke-width="1.5"/>
    ${T(325, 28, "parallel layers", { size: 9, fill: C.muted })}
    ${T(325, 186, "Lamination", { size: 12, fill: C.navy, weight: 700 })}
  `;
  return fig(
    svg(440, 200, cap + lam),
    "1",
    "تمایز ظاهری طبق USP &lt;1062&gt;: Capping جدایش در تاج یا لبه باند است و Lamination جدایش به لایه‌های موازی با سطوح بالا و پایین. شکل برای این هندبوک رسم شده است.",
  );
}

/** Engraving cross-section. Depth is drawn larger than scale so the wall angle can be seen. */
export function engravingFig() {
  const label = (x, y, w, color, text) =>
    `<foreignObject x="${x}" y="${y}" width="${w}" height="20"><div xmlns="http://www.w3.org/1999/xhtml" dir="ltr" style="font-family:Plex,sans-serif;font-size:12px;font-weight:700;color:${color};white-space:nowrap">\u2066${text}\u2069</div></foreignObject>`;
  // Broad crown, engraving large enough to read the wall angle. Labels sit in clear space above the outline.
  const tablet = `<path d="M24 150 C 24 108, 130 96, 260 96 C 390 96, 496 108, 496 150 L 496 206 Q 496 232 462 232 L 58 232 Q 24 232 24 206 Z" fill="${C.tealL}" stroke="${C.navy}" stroke-width="1.8"/>`;
  const notch = `<path d="M185 100 L 220 142 H 300 L 335 100 Z" fill="#fff" stroke="${C.goldD}" stroke-width="1.7"/>`;
  const depth = `<line x1="358" y1="100" x2="358" y2="142" stroke="${C.navy}" stroke-width="1.15"/>
    <line x1="350" y1="100" x2="366" y2="100" stroke="${C.navy}" stroke-width="1.15"/>
    <line x1="350" y1="142" x2="366" y2="142" stroke="${C.navy}" stroke-width="1.15"/>
    <line x1="358" y1="121" x2="404" y2="46" stroke="${C.navy}" stroke-width="0.9"/>
    ${label(408, 28, 108, C.navy, "0.18–0.25 mm")}`;
  const angle = `<path d="M185 100 A 28 28 0 0 1 206 118" fill="none" stroke="${C.tealD}" stroke-width="1.5"/>
    <line x1="196" y1="112" x2="148" y2="64" stroke="${C.tealD}" stroke-width="0.9"/>
    ${label(4, 42, 148, C.tealD, "stroke angle ≥ 35°")}`;
  return fig(
    svg(520, 250, tablet + notch + depth + angle),
    "2",
    `مقطع حک. عمق در شکل، برای دیده شدن زاویه دیواره، بزرگ‌تر از نسبت واقعی رسم شده است. عدد عمق ${ltrSafe("0.18–0.25 mm")} و حداقل ${ltrSafe("stroke angle ≥ 35°")} از ${ltrSafe("Natoli white paper")} است، نه از فارماکوپه. ` + flag("N"),
  );
}

function ltrSafe(t) {
  return `<bdi dir="ltr" class="ltr">\u2066${t}\u2069</bdi>`;
}
