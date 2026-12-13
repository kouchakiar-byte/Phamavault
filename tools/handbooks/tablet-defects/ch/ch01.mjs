import { chapter, h2, p, box, table, flag, ltr } from "../lib.mjs";

export default () => `
${chapter(
  "فصل 1",
  `مکانیک تراکم و نقشه عیوب قرص: ${ltr("USP &lt;1062&gt;")} و ${ltr("ICH Q8(R2)")}`,
  "Compaction mechanics and the defect map",
  `فصل 1 — مکانیک تراکم و نقشه عیوب قرص: ${ltr("USP &lt;1062&gt;")} و ${ltr("ICH Q8(R2)")}`,
)}
${p(
  "طبق USP &lt;1062&gt; (Tablet Compression Characterization)، رفتار پودر در تراکم با چهار نمایه توصیف می‌شود: Manufacturability، Tabletability، Compressibility و Compactibility. این هندبوک همان چارچوب را برای خواندن شش عیب کلیدی به کار می‌برد و برای هیچ‌کدام از این چهار نمایه تعریف تازه‌ای نمی‌سازد.",
  "هنگام رفع فشار، ذرات Elastic recovery دارند. در زمان ejection، تنش برشی ناشی از فشار باقی‌مانده دیواره Die ایجاد می‌شود. این دو سازوکار، پایه Capping و Lamination هستند.",
)}
${box("ref", "USP &lt;1062&gt;", p("Elastic recovery هنگام decompression، و تنش برشی ejection که از فشار باقی‌مانده دیواره Die می‌آید، دو سازوکار پایه‌ای هستند که Capping و Lamination بر آن‌ها سوار می‌شوند."), "USP &lt;1062&gt; Tablet Compression Characterization")}
${h2("استحکام قرص و توسعه فرمول")}
${p(
  "برای اندازه‌گیری استحکام، دو آزمون فارماکوپه‌ای در این هندبوک ملاک مقایسه است: Friability طبق USP &lt;1216&gt; و Breaking force طبق USP &lt;1217&gt;. ICH Q8(R2) ایجاب می‌کند صفات حیاتی کیفیت (CQA) و پارامترهای حیاتی فرایند شناسایی و توجیه شوند. اثر هر تغییر فرمول در طراحی آزمایش (DoE) مطابق همین رهنمود ثبت می‌شود.",
)}
${box("ref", "ICH Q8(R2)", p("صفات حیاتی کیفیت و پارامترهای حیاتی فرایند باید شناسایی و توجیه شوند. گام اصلاح فرمول در فصل‌های بعد، ثبت اثر تغییر در DoE را از همین رهنمود می‌گیرد."), "ICH Q8(R2) Pharmaceutical Development")}
${h2("نقشه شش عیب")}
${p("جدول زیر فقط سازوکار اول و بازه Excipient هر عیب است. شرح هر عیب، نشانه‌های منبع، و موازنه در فصل همان عیب آمده است.")}
${table(
  ["عیب", "سازوکار اصلی", "بازه Excipient که در فصل آمده"],
  [
    ["Capping", "Elastic recovery ذرات هنگام رفع فشار، اگر پیوند بین‌ذره‌ای را تضعیف کند.", "MCC 20–90% · PVP K30 0.5–5%"],
    ["Lamination", "تنش برشی ejection از انبساط شعاعی و فشار باقی‌مانده دیواره Die.", "MCC 20–90% · PVP K30 0.5–5% · Magnesium stearate 0.25–5%"],
    ["Sticking", "ماده فعال با نقطه ذوب پایین یا ذاتاً چسبنده؛ گرمای تراکم آن را نرم می‌کند. " + flag("C"), "Magnesium stearate 0.25–5% · Talc 1–10%"],
    ["Chipping", "استحکام مکانیکی پایین و Friability بالا.", "MCC 20–90% · Pregelatinized starch 5–20% · PVP K30 0.5–5%"],
    ["Cracking", "انبساط ارتجاعی سریع پس از ejection و آزاد شدن تنش ذخیره‌شده.", "MCC 20–90% · PVP K30 0.5–5% · Pregelatinized starch 5–10% (Wet granulation)"],
    ["Picking", "چسبندگی ماده به نقش Punch و کنده شدن از سطح قرص.", "Magnesium stearate 0.25–5% · Talc 1–10% · Colloidal silicon dioxide 0.1–1.0%"],
  ],
  { cap: "<b>جدول 1-1.</b> نقشه شش عیب. سازوکار ردیف اول هر فصل است و بازه‌ها از فصل همان عیب تکرار شده‌اند." },
)}
${p(
  "Air entrapment در تراکم سریع، سازوکار جداگانه‌ای است که هم در Capping و هم در گونه‌ای از Lamination با شکستگی‌های چندگانه تصادفی مطرح می‌شود (Vreeman و Sun، 2022؛ برای Lamination همچنین Mazel و Tchoreloff، 2021). Pre-compression در همان مقاله‌ها راه کاهش این اثر معرفی شده است.",
)}
${box(
  "key",
  "قبل از تغییر فرمول، نوع جدایش را بنویسید",
  p("جدایش فقط در تاج (crown) یا لبه باند، Capping است. جدایش به چند لایه موازی با سطوح بالا و پایین، Lamination است. ترک فیلم پوشش‌دهی از Cracking هسته قرص جداست. " + flag("C") + " برای همین تمایز پوشش."),
)}
`;
