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

/** Engraving geometry cited from the Natoli tooling white paper, not a pharmacopoeia. */
export function engravingFig() {
  const face = `<path d="M30 70 Q240 150 450 70" fill="none" stroke="${C.navy}" stroke-width="2.2"/>`;
  const notch = `<path d="M210 108 L240 158 L270 108 Z" fill="${C.goldL}" stroke="${C.goldD}" stroke-width="1.5"/>`;
  const depth = `<line x1="240" y1="158" x2="240" y2="184" stroke="${C.muted}" stroke-width="1"/>${T(248, 176, "0.18–0.25 mm", { size: 11, fill: C.navy, weight: 700, anchor: "start" })}`;
  const angle = `${T(330, 128, "stroke angle ≥ 35°", { size: 11, fill: C.tealD, weight: 700 })}`;
  return fig(
    svg(480, 200, face + notch + depth + angle),
    "2",
    "عمق حک و زاویه ضلع که در متن Picking آمده است. اعداد از white paper سازنده ابزار Natoli است، نه از فارماکوپه. " + flag("N"),
  );
}
