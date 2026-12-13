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
  const tablet = `<path d="M36 108 H444 V156 Q444 184 410 184 H70 Q36 184 36 156 Z" fill="${C.tealL}" stroke="${C.navy}" stroke-width="1.6"/>
    <path d="M36 108 Q240 62 444 108" fill="${C.tealL}" stroke="${C.navy}" stroke-width="1.6"/>`;
  // Shallow trapezoid on the crown: ~12 px deep on an ~90 px tablet, walls near 40° from the face.
  const notch = `<path d="M196 96 L214 110 H266 L284 96 Z" fill="#fff" stroke="${C.goldD}" stroke-width="1.5"/>`;
  const depth = `<line x1="300" y1="96" x2="300" y2="110" stroke="${C.navy}" stroke-width="1"/>
    <line x1="296" y1="96" x2="304" y2="96" stroke="${C.navy}" stroke-width="1"/>
    <line x1="296" y1="110" x2="304" y2="110" stroke="${C.navy}" stroke-width="1"/>
    <foreignObject x="308" y="92" width="160" height="22"><div xmlns="http://www.w3.org/1999/xhtml" dir="ltr" style="font-family:Plex,sans-serif;font-size:11px;font-weight:700;color:${C.navy};white-space:nowrap">0.18–0.25 mm</div></foreignObject>`;
  const angle = `<path d="M196 96 A 16 16 0 0 1 208 104" fill="none" stroke="${C.tealD}" stroke-width="1.2"/>
    <foreignObject x="8" y="70" width="180" height="22"><div xmlns="http://www.w3.org/1999/xhtml" dir="ltr" style="font-family:Plex,sans-serif;font-size:11px;font-weight:700;color:${C.tealD};white-space:nowrap;text-align:right">stroke angle ≥ 35°</div></foreignObject>`;
  return fig(
    svg(480, 210, tablet + notch + depth + angle),
    "2",
    "مقطع حک. عمق در شکل، برای دیده شدن زاویه دیواره، بزرگ‌تر از نسبت واقعی رسم شده است. عدد عمق <span class=\"en\">0.18–0.25 mm</span> و حداقل <span class=\"en\">stroke angle ≥ 35°</span> از <span class=\"en\">Natoli white paper</span> است، نه از فارماکوپه. " + flag("N"),
  );
}
