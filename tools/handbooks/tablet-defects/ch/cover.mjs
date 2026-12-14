import { C } from "../lib.mjs";
// Cover: navy field, a die cross-section with a separated cap, PharmaVault mark.
export default () => {
  const W = 794, H = 1123;
  const hexes = Array.from({ length: 7 }, (_, i) => {
    const x = 590 + (i % 3) * 52 + (Math.floor(i / 3) % 2) * 26, y = 90 + Math.floor(i / 3) * 45;
    return `<path d="M${x} ${y - 30} ${x + 26} ${y - 15}v30L${x} ${y + 30} ${x - 26} ${y + 15}v-30Z" fill="none" stroke="${C.teal}" stroke-opacity=".35" stroke-width="1.2"/>`;
  }).join("");
  // Die, punch and a tablet whose cap has separated — an original schematic, not a copied figure.
  const press = `
  <rect x="248" y="690" width="36" height="250" rx="6" fill="${C.navy2}" stroke="${C.gold}" stroke-width="1.6"/>
  <rect x="510" y="690" width="36" height="250" rx="6" fill="${C.navy2}" stroke="${C.gold}" stroke-width="1.6"/>
  <rect x="300" y="820" width="194" height="96" rx="42" fill="${C.teal}" fill-opacity=".9" stroke="#ecd27f" stroke-width="2"/>
  <path d="M312 748 Q397 700 482 748 Q397 786 312 748Z" fill="#ecd27f" stroke="#fff" stroke-width="1.6"/>
  <line x1="318" y1="792" x2="476" y2="792" stroke="#f2b8ab" stroke-width="2" stroke-dasharray="5 4"/>
  <path d="M330 640 h134 v46 h-16 l-18 52 h-66 l-18 -52 h-16z" fill="${C.navy3}" stroke="${C.gold}" stroke-width="1.6"/>
  <text x="397" y="668" text-anchor="middle" font-size="11" fill="#ecd27f" font-family="Plex" font-weight="700" direction="ltr" unicode-bidi="isolate">Punch</text>
  <text x="470" y="720" text-anchor="start" font-size="12" fill="#f2b8ab" font-family="Plex" font-weight="700" direction="ltr" unicode-bidi="isolate">Capping</text>
  <text x="560" y="868" font-size="12" fill="#b9e9e5" font-family="Plex" font-weight="700" direction="ltr" unicode-bidi="isolate">Die</text>
  <text x="397" y="978" text-anchor="middle" font-size="11" fill="#9fb3c8" font-family="Plex" direction="ltr" unicode-bidi="isolate">ejection</text>
  <line x1="397" y1="930" x2="397" y2="968" stroke="${C.gold}" stroke-width="1.4" marker-end="url(#up)"/>
  `;
  return `<div style="position:relative;width:210mm;height:296.5mm;overflow:hidden;background:radial-gradient(circle at 15% 20%,${C.navy3} 0%,${C.navy} 45%,#06111f 100%);color:#fff">
<div style="position:absolute;top:0;bottom:0;right:0;width:16mm;background:linear-gradient(${C.gold},${C.goldD})"></div>
<div style="position:absolute;top:0;bottom:0;right:16mm;width:2.2mm;background:${C.teal}"></div>
<svg style="position:absolute;inset:0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><marker id="up" viewBox="0 0 10 10" refX="5" refY="8" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 10 5 0 10 10z" fill="${C.gold}"/></marker></defs>
${hexes}
${press}
</svg>
<div style="position:absolute;right:30mm;left:22mm;top:36mm;text-align:right">
 <div style="color:${C.gold};font-weight:700;font-size:11.5pt">هندبوک رایگان هفته — شماره 6 · ویرایش 1.0</div>
 <div style="margin-top:7mm;font-size:22pt;font-weight:800;line-height:1.45">راهنمای کاربردی فرمولاسیون و کنترل 6 عیب کلیدی قرص</div>
 <div style="margin-top:3mm;font-size:11pt;font-weight:600;line-height:1.45;direction:ltr;text-align:right;font-family:Plex;color:#cfe9e7">Applied Handbook: Formulation and Control of 6 Key Tablet Defects</div>
 <div style="font-size:12.5pt;font-weight:500;color:#cfe9e7;margin-top:3mm;line-height:1.85">نقش Excipientها و پارامترهای Compression در Capping، Lamination، Sticking، Chipping، Cracking و Picking</div>
 <div style="width:62mm;height:1.2pt;background:${C.gold};margin:7mm 0 6mm auto"></div>
 <div style="font-size:11pt;line-height:2.15;color:#e6eef6">
  ${[["Capping — جدا شدن کلاهک", "Lamination — لایه‌لایه شدن"], ["Sticking — چسبیدن به Punch", "Chipping — پریدگی لبه"], ["Cracking — ترک تاج", "Picking — کنده شدن حک"]]
    .map((r) => `<div>${r.map((x) => `<span style="color:${C.gold}">◆</span> ${x}`).join("&emsp;&ensp;")}</div>`).join("")}
 </div>
</div>
<div style="position:absolute;right:30mm;bottom:16mm;display:flex;align-items:center;gap:10pt">
 <svg width="40" height="40" viewBox="0 0 40 40"><path d="M20 2.5 35.2 11.25v17.5L20 37.5 4.8 28.75v-17.5Z" fill="${C.navy}" stroke="#2cc4bc" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="9" fill="none" stroke="#2cc4bc" stroke-width="1.6"/><circle cx="20" cy="18" r="2.6" fill="#dcbd6d"/><path d="M18.6 19.5h2.8l.8 5.2h-4.4Z" fill="#dcbd6d"/></svg>
 <div style="line-height:1.6"><div style="font-weight:800;font-size:12pt;direction:ltr;text-align:right;font-family:Plex">Pharma<span style="color:${C.gold}">Vault</span></div><div style="font-size:9pt;color:#b9c9da">گنجینه اطلاعات داروسازی · <span style="direction:ltr;unicode-bidi:isolate;color:${C.gold}">pharmavault.ir</span> · آذر 1405</div><div style="font-size:7.6pt;color:#8fa3b8;margin-top:1pt">دانلود رایگان · هرگونه کپی‌برداری و بازنشر بدون مجوز ممنوع است</div></div>
</div>
</div>`;
};
