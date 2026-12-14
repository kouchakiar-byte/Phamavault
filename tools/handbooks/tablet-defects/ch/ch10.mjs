import { chapter, h2, h3, p, table } from "../lib.mjs";

const refs = (start, xs) => `<ol class="refs" start="${start}">${xs.map((x) => `<li>${x}</li>`).join("")}</ol>`;

export default () => `
${chapter("فصل 10", "پیوست‌ها", "Appendices", "فصل 10 — پیوست‌ها")}
${h2("جدول 10-1. بازه مصرف Excipientها")}
${table(
  ["ماده", "عملکرد", "بازه متداول"],
  [
    ["Magnesium stearate", "Lubricant قرص و کپسول", "0.25–5.0%"],
    ["Talc", "Glidant/Lubricant؛ Diluent", "1.0–10.0%؛ 5.0–30.0%"],
    ["MCC", "Diluent/Binder؛ Disintegrant؛ anti-adherent", "20–90%؛ 5–15%؛ 5–20%"],
    ["Povidone (PVP K30)", "Binder قرص", "0.5–5%"],
    ["Pregelatinized starch", "Binder در تراکم مستقیم؛ Binder در گرانولاسیون تر؛ Disintegrant", "5–20%؛ 5–10%؛ 5–10%"],
    ["Colloidal silicon dioxide", "Glidant", "0.1–1.0%"],
  ],
)}
${p("این بازه‌ها، بازه عملکردی متداول هستند و محدودیت قانونی یا مقدار بهینه فرمول محسوب نمی‌شوند. پیش از استفاده، با ویرایش جاری Handbook of Pharmaceutical Excipients تطبیق داده شوند.")}
${h2("واژه‌نامه")}
${table(
  ["اصطلاح", "تعریف"],
  [
    ["Capping", "جدا شدن افقی بخش بالایی یا پایینی قرص به شکل کلاهک، در تاج یا لبه باند"],
    ["Lamination", "جدایش قرص به دو یا چند لایه تقریباً موازی با سطوح بالا و پایین"],
    ["Sticking", "چسبیدن اجزای فرمول به سطح Punch یا دیواره Die"],
    ["Chipping", "شکستگی یا پریدگی لبه‌ها و گوشه‌های قرص"],
    ["Cracking", "ترک ریز یا عمیق روی سطح یا تاج قرص؛ متمایز از ترک فیلم پوشش"],
    ["Picking", "کنده شدن ماده سطح قرص در محل حک (حروف، لوگو) که به Punch چسبیده است"],
    ["Glidant", "Excipient بهبوددهنده جریان‌پذیری پودر"],
    ["Lubricant", "Excipient کاهش‌دهنده اصطکاک دیواره Die و چسبندگی به سطوح فلزی"],
    ["anti-adherent", "Excipient کاهش‌دهنده چسبندگی فرمول به سطح Punch"],
    ["Binder", "Excipient افزایش‌دهنده پیوند بین‌ذره‌ای و استحکام گرانول یا قرص"],
    ["MCC", "Microcrystalline cellulose؛ Diluent/Binder با تغییر شکل پلاستیک"],
    ["Elastic recovery", "بازگشت ارتجاعی ذرات یا قرص پس از رفع فشار"],
    ["plastic deformation", "تغییر شکل ماندگار ذره تحت فشار که سطح تماس و پیوند را افزایش می‌دهد"],
    ["tensile strength", "استحکام کششی قرص"],
    ["ejection force", "نیروی لازم برای خروج قرص از Die"],
    ["Air entrapment", "به‌دام افتادن هوا در بستر پودر طی تراکم سریع"],
    ["Die-wall friction", "اصطکاک میان قرص و دیواره Die"],
    ["Pre-compression", "تراکم اولیه با فشار کمتر، پیش از تراکم اصلی، برای خروج هوا"],
    ["Dwell time", "مدت زمان اعمال فشار بیشینه؛ با کاهش سرعت Turret افزایش می‌یابد"],
    ["Friability", "آزمون سایش‌پذیری قرص (USP ⟨1216⟩؛ Ph. Eur. 2.9.7)"],
    ["Breaking force", "نیروی لازم برای شکستن قرص (USP ⟨1217⟩؛ Ph. Eur. 2.9.8)، بر حسب N"],
    ["Over-lubrication", "تشکیل لایه آب‌گریز در اثر مقدار زیاد Magnesium stearate یا اختلاط طولانی"],
    ["Over-compression", "اعمال فشار تراکم بیش از حد"],
    ["CQA", "صفت حیاتی کیفیت مطابق ICH Q8(R2)"],
    ["Belly band", "باند جانبی قرص"],
    ["stroke angle", "زاویه دیواره حک روی Punch"],
    ["punch tip geometry", "هندسه نوک Punch، شامل عمق کاسه و شکل لبه"],
    ["Coating pan", "دیگ پوشش‌دهی"],
  ],
  { ltr: [0] },
)}
${chapter("منابع", "فهرست منابع", "References", "منابع")}
${h3("فارماکوپه‌ها و رهنمودها")}
${refs(1, [
  "United States Pharmacopeial Convention. USP–NF General Chapter ⟨1062⟩ Tablet Compression Characterization. USP–NF 2026, Issue 6.",
  "United States Pharmacopeial Convention. USP–NF General Chapter ⟨1216⟩ Tablet Friability. USP–NF 2026, Issue 6.",
  "United States Pharmacopeial Convention. USP–NF General Chapter ⟨1217⟩ Tablet Breaking Force. USP–NF 2026, Issue 6.",
  "European Directorate for the Quality of Medicines &amp; HealthCare (EDQM). European Pharmacopoeia, 12th Edition. 2.9.7 Friability of uncoated tablets. Strasbourg: Council of Europe; 2025.",
  "European Directorate for the Quality of Medicines &amp; HealthCare (EDQM). European Pharmacopoeia, 12th Edition. 2.9.8 Resistance to crushing of tablets. Strasbourg: Council of Europe; 2025.",
  "International Council for Harmonisation (ICH). ICH Harmonised Tripartite Guideline Q8(R2): Pharmaceutical Development. 2009.",
])}
${h3("کتاب‌ها")}
${refs(7, [
  "Sheskey PJ, Hancock BC, Goldfarb DJ, Moss GP, eds. Handbook of Pharmaceutical Excipients. 9th ed. London: Pharmaceutical Press; 2020.",
  "Taylor KMG, Aulton ME, eds. Aulton's Pharmaceutics: The Design and Manufacture of Medicines. 6th ed. Elsevier; 2021.",
  "Khar RK, Ahmad FJ, Vyas SP, Jain GK. Lachman/Lieberman's: The Theory and Practice of Industrial Pharmacy. 4th ed. New Delhi: CBS Publishers &amp; Distributors; 2020.",
  "Augsburger LL, Hoag SW, eds. Pharmaceutical Dosage Forms: Tablets. 3rd ed. New York: Informa Healthcare (CRC Press); 2008.",
])}
${h3("مقالات داوری‌شده")}
${refs(11, [
  "Li Z, Ye G, Wang Q, Sun CC, Fu Q. Advancing the understanding of tablet capping and lamination: a systematical review. Int J Pharm. 2026;696:126827. doi:10.1016/j.ijpharm.2026.126827",
  "Wale I, Robertson J, Singaraju AB, Markl D. Revisiting punch sticking in tablet compression: what do we really know? Int J Pharm. 2026;705:127459. doi:10.1016/j.ijpharm.2026.127459",
  "Chattoraj S, Daugherity P, McDermott T, Olsofsky A, Roth WJ, Tobyn M. Sticking and picking in pharmaceutical tablet compression: an IQ Consortium review. J Pharm Sci. 2018;107(9):2267-2282. doi:10.1016/j.xphs.2018.04.029",
  "Vreeman GW, Sun CC. Air entrapment during tablet compression: diagnosis, impact on tableting performance, and mitigation strategies. Int J Pharm. 2022;615:121514. doi:10.1016/j.ijpharm.2022.121514",
  "Mazel V, Tchoreloff P. Lamination of pharmaceutical tablets: classification and influence of process parameters. J Pharm Sci. 2022;111(5):1480-1485. doi:10.1016/j.xphs.2021.10.025",
  "Mazel V, Desbois L, Tchoreloff P. Influence of the unloading conditions on capping and lamination: study on a compaction simulator. Int J Pharm. 2019;567:118468. doi:10.1016/j.ijpharm.2019.118468",
  "Madi C, Bertels J, Mazel V. Tablet lamination due to air entrapment: new results on the impact of compression cycle. Int J Pharm X. 2026;12:100730. doi:10.1016/j.ijpx.2026.100730",
  "Paul S, Sun CC. Gaining insight into tablet capping tendency from compaction simulation. Int J Pharm. 2017;524(1-2):111-120. doi:10.1016/j.ijpharm.2017.03.073",
  "Meynard J, Amado-Becker F, Tchoreloff P, Mazel V. On the complexity of predicting tablet capping. Int J Pharm. 2022;623:121949. doi:10.1016/j.ijpharm.2022.121949",
  "Patel VD, Patel DB, Sturgis JC, Queensen K, Sedlock R, Haware RV. Assessing the impact of punch geometries on tablet capping using a newly proposed capping index. Pharm Res. 2023;40(12):2935-2945. doi:10.1007/s11095-023-03555-4",
  "Paul S, Sun CC. Modulating sticking propensity of pharmaceuticals through excipient selection in a direct compression tablet formulation. Pharm Res. 2018;35(6):113. doi:10.1007/s11095-018-2396-3",
  "Parekh BV, Saddik JS, Patel DB, Dave RH. Evaluating the effect of glidants on tablet sticking propensity of ketoprofen using powder rheology. Int J Pharm. 2023;635:122710. doi:10.1016/j.ijpharm.2023.122710",
  "Xiang T, Sun CC. Worsened punch sticking by external lubrication with magnesium stearate. Int J Pharm. 2024;649:123636. doi:10.1016/j.ijpharm.2023.123636",
  "Sabir A, Evans B, Jain S. Formulation and process optimization to eliminate picking from market image tablets. Int J Pharm. 2001;215(1-2):123-135. doi:10.1016/S0378-5173(00)00684-0",
  "Zuurman K, Van der Voort Maarschalk K, Bolhuis GK. Effect of magnesium stearate on bonding and porosity expansion of tablets produced from materials with different consolidation properties. Int J Pharm. 1999;179(1):107-115. doi:10.1016/S0378-5173(98)00389-5",
  "Badal Tejedor M, Nordgren N, Schuleit M, Rutland MW, Millqvist-Fureby A. Tablet mechanics depend on nano and micro scale adhesion, lubrication and structure. Int J Pharm. 2015;486(1-2):315-323. doi:10.1016/j.ijpharm.2015.03.049",
  "Paul S, Sun CC. Lubrication with magnesium stearate increases tablet brittleness. Powder Technol. 2017;309:126-132. doi:10.1016/j.powtec.2016.12.012",
  "Sheskey PJ, Robb RT, Moore RD, Boyce BM. Effects of lubricant level, method of mixing, and duration of mixing on a controlled-release matrix tablet containing hydroxypropyl methylcellulose. Drug Dev Ind Pharm. 1995;21(19):2151-2165. doi:10.3109/03639049509065898",
  "Moreton RC. Magnesium stearate: its importance and potential impact on dissolution of oral solid dosage forms. Dissolut Technol. 2024;31(3):122-125. doi:10.14227/DT310324P122",
])}
${h3("منبع فنی صنعتی")}
${refs(30, [
  "Norman J, Martin T, Queensen K. How to avoid sticking and picking in the tableting industry. Natoli Engineering Company, White Paper; 2024.",
])}
`;
