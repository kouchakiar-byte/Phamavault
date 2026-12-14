import { chapter, h2, p, table, box, flag } from "../lib.mjs";

const refs = (xs) => `<ol class="refs">${xs.map((x) => `<li>${x}</li>`).join("")}</ol>`;

export default () => `
${chapter("فصل 10", "پیوست‌ها", "Appendices", "فصل 10 — پیوست‌ها: جدول سریع، بازه مصرف مواد جانبی، واژه‌نامه و رفرنس‌ها")}
${h2("جدول سریع")}
${table(
  ["علامت", "اولین اقدام فرایند", "اولین اقدام فرمول"],
  [
    ["Capping", "Pre-compression؛ کاهش سرعت", "MCC، Binder، رطوبت"],
    ["Lamination", "هوا؛ Tapered die", "Lubricant کافی، نه زیاد"],
    ["Sticking", "Polish؛ رطوبت نسبی", "حداقل Magnesium stearate؛ Talc"],
    ["Chipping", "لبه و Deduster", "MCC، Pregelatinized starch، رطوبت گرانول"],
    ["Cracking", "Punch کم‌عمق؛ فشار کمتر", "پلاستیسیته بیشتر"],
    ["Picking", "عمق، زاویه، فونت", "Lubricant حداقلی؛ Colloidal silicon dioxide " + flag("U")],
  ],
  { cap: "<b>جدول 10-1.</b> تکرار جدول 9-1 برای مراجعه سریع کنار دستگاه." },
)}
${h2("بازه مصرف Excipientها")}
${p("اعداد از ویرایش ششم Handbook of Pharmaceutical Excipients (2009) یا خلاصه‌های آن است. دامنه، بازه عملکردی متداول است.")}
${table(
  ["ماده", "عملکرد", "بازه", "وضعیت"],
  [
    ["Magnesium stearate", "Lubricant قرص و کپسول", "0.25–5.0%", "دامنه فهرست‌شده HPE. مقدار بهینه جدا داده نشده. Moreton (2024): حدود 0.5–1.0% برای اثر معمول"],
    ["Talc", "Glidant/Lubricant؛ Diluent", "1.0–10.0%؛ 5.0–30.0%", "ویرایش ششم"],
    ["MCC", "Diluent/Binder؛ Disintegrant؛ anti-adherent", "20–90%؛ 5–15%؛ 5–20%", "ویرایش ششم"],
    ["Povidone (PVP K30)", "Binder قرص", "0.5–5%", flag("S")],
    ["Pregelatinized starch", "Binder در Direct compression؛ Wet granulation؛ Disintegrant", "5–20%؛ 5–10%؛ 5–10%", flag("S")],
    ["Colloidal silicon dioxide", "Glidant", "0.1–1.0%", "ویرایش ششم. اثر ضد Picking: " + flag("U")],
  ],
  { cap: "<b>جدول 10-2.</b> پیش از استفاده با نسخه‌ای که در اختیار شماست تطبیق داده شود. این اعداد محدودیت قانونی یا مقدار بهینه فرمول نیستند." },
)}
${h2("مواردی که به منبع مشخص گره نخورده‌اند")}
${box(
  "warn",
  "نیاز به تطبیق با منبع اصلی",
  p("بازه LOD هدف گرانول، زمان پایش ترک پس از نگهداری (24–72 ساعت)، اثر ضد Picking برای Colloidal silicon dioxide، عدد رطوبت هدف Pregelatinized starch، و قاعده ثابت ماندن زمان اختلاط Lubricant در این نسخه به منبع مشخصی ارجاع نشدند. " + flag("U")),
)}
${h2("واژه‌نامه")}
${table(
  ["اصطلاح", "معنی در این هندبوک"],
  [
    ["Capping", "جدایش افقی بخش بالایی یا پایینی به شکل کلاهک، در تاج یا لبه باند."],
    ["Lamination", "جدایش به دو یا چند لایه تقریباً موازی با سطوح بالا و پایین."],
    ["Sticking", "چسبیدن ماده فرمولاسیون به punch face یا دیواره Die."],
    ["Chipping", "شکستگی یا پریدگی لبه‌ها و گوشه‌ها."],
    ["Cracking", "ترک ریز یا عمیق روی سطح یا تاج؛ جدا از ترک فیلم پوشش."],
    ["Picking", "برداشته شدن ماده سطح قرص در محل حک (حروف، لوگو) که به Punch می‌چسبد."],
    ["Glidant", "Excipient که جریان پودر را بهتر می‌کند. در این متن Talc و Colloidal silicon dioxide این نقش را دارند."],
    ["Lubricant", "Excipient که اصطکاک دیواره Die و چسبیدن به سطح فلز را کم می‌کند."],
    ["anti-adherent", "Excipient که چسبیدن فرمولاسیون به سطح Punch را کم می‌کند."],
    ["Binder", "Excipient که پیوند بین ذرات و استحکام گرانول یا قرص را زیاد می‌کند."],
    ["MCC", "Microcrystalline cellulose. در این متن Diluent/Binder با تغییر شکل پلاستیک."],
    ["Elastic recovery", "بازگشت ارتجاعی ذرات هنگام رفع فشار."],
    ["plastic deformation", "تغییر شکل ماندگار ذره زیر فشار، که سطح تماس و پیوند را زیاد می‌کند."],
    ["tensile strength", "استحکام کششی قرص. Paul و Sun (2017) استحکام کششی کم را با Capping همراه می‌دانند."],
    ["ejection force", "نیروی خروج قرص از Die."],
    ["Air entrapment", "به‌دام افتادن هوا در توده پودر هنگام تراکم سریع."],
    ["Die-wall friction", "اصطکاک دیواره Die."],
    ["Pre-compression", "تراکم اولیه برای خروج هوا، پیش از فشار اصلی."],
    ["Dwell time", "زمان ماندن تحت فشار؛ با کاهش سرعت Turret زیاد می‌شود."],
    ["Friability", "آزمون سایش USP &lt;1216&gt;."],
    ["Breaking force", "نیروی شکستن قرص طبق USP &lt;1217&gt;، گزارش به N. تعداد نمونه در این هندبوک ثابت نشده است. " + flag("U")],
    ["Over-lubrication", "لایه آب‌گریز ناشی از Magnesium stearate زیاد یا اختلاط طولانی."],
    ["Over-compression", "فشار تراکم بیش از حد، که Capping را معمولاً بدتر می‌کند."],
    ["CQA", "صفت حیاتی کیفیت، طبق ICH Q8(R2)."],
    ["Belly band", "نوار جانبی قرص؛ باند بیش از حد باریک با Chipping همراه شده است."],
    ["stroke angle", "زاویه دیواره حک. برای محصول چسبنده حداقل 35°، و 37.5° یا 40° وقتی عمق خوانا بماند. از Natoli است، نه از فارماکوپه."],
    ["Coating pan", "دیگ پوشش‌دهی. تنش مکانیکی آن می‌تواند با Chipping همراه شود. " + flag("C")],
  ],
  { ltr: [0] },
)}
${h2("فصل‌های فارماکوپه و رهنمود")}
${refs([
  "USP–NF. General Chapter &lt;1062&gt; Tablet Compression Characterization. https://doi.usp.org/USPNF/USPNF_M99395_03_01.html",
  "USP–NF. General Chapter &lt;1216&gt; Tablet Friability. https://doi.usp.org/USPNF/USPNF_M99935_02_01.html",
  "USP–NF. General Chapter &lt;1217&gt; Tablet Breaking Force. https://doi.usp.org/USPNF/USPNF_M99937_02_01.html",
  "ICH. Q8(R2) Pharmaceutical Development. https://database.ich.org/sites/default/files/Q8(R2)%20Guideline.pdf",
])}
${h2("مقالات")}
${refs([
  "Chattoraj S., Daugherity P., McDermott T., Olsofsky A., Roth W.J., Tobyn M. Sticking and Picking in Pharmaceutical Tablet Compression: An IQ Consortium Review. <i>J. Pharm. Sci.</i> 2018;107(9):2267–2282. DOI 10.1016/j.xphs.2018.04.029",
  "Mazel V., Tchoreloff P. Lamination of Pharmaceutical Tablets: Classification and Influence of Process Parameters. <i>J. Pharm. Sci.</i> 2022;111(5):1480–1485. DOI 10.1016/j.xphs.2021.10.025",
  "Vreeman G.W., Sun C.C. Air entrapment during tablet compression: diagnosis, impact on tableting performance, and mitigation strategies. <i>Int. J. Pharm.</i> 2022;615:121514. DOI 10.1016/j.ijpharm.2022.121514",
  "Paul S., Sun C.C. Gaining insight into tablet capping tendency from compaction simulation. <i>Int. J. Pharm.</i> 2017;524(1–2):111–120. DOI 10.1016/j.ijpharm.2017.03.073",
  "Zuurman K., Van der Voort Maarschalk K., Bolhuis G.K. Effect of magnesium stearate on bonding and porosity expansion of tablets produced from materials with different consolidation properties. <i>Int. J. Pharm.</i> 1999;179(1):107–115. DOI 10.1016/S0378-5173(98)00389-5",
  "Badal Tejedor M., Nordgren N., Schuleit M., Rutland M.W., Millqvist-Fureby A. Tablet mechanics depend on nano and micro scale adhesion, lubrication and structure. <i>Int. J. Pharm.</i> 2015;486(1–2):315–323. DOI 10.1016/j.ijpharm.2015.03.049",
  "Sabir A., Evans B., Jain S. Formulation and process optimization to eliminate picking from market image tablets. <i>Int. J. Pharm.</i> 2001;215(1–2):123–135. DOI 10.1016/S0378-5173(00)00684-0. فقط یک فرمول؛ قابل تعمیم نیست.",
  "Sheskey P.J., Robb R.T., Moore R.D., Boyce B.M. Effects of lubricant level, method of mixing, and duration of mixing on a controlled-release matrix tablet containing hydroxypropyl methylcellulose. <i>Drug Dev. Ind. Pharm.</i> 1995;21(19):2151–2165. DOI 10.3109/03639049509065898",
  "Moreton R.C. Magnesium stearate: its importance and potential impact on dissolution of oral solid dosage forms. <i>Dissolution Technol.</i> 2024;31(3):122. DOI 10.14227/DT310324P122",
  "Li Z., Ye G., Wang Q., Sun C.C., Fu Q. Advancing the understanding of tablet capping and lamination: a systematical review. <i>Int. J. Pharm.</i> 2026;696:126827. DOI 10.1016/j.ijpharm.2026.126827",
])}
${h2("کتاب‌ها و منبع صنعتی")}
${table(
  ["منبع", "کاربرد در هندبوک", "وضعیت"],
  [
    ["Rowe R.C., Sheskey P.J., Quinn M.E. (eds.). Handbook of Pharmaceutical Excipients, 6th ed. Pharmaceutical Press, 2009.", "بازه‌های مصرف", "اعداد از متن ویرایش ششم و خلاصه‌های آن. تطبیق با نسخه در اختیار شما لازم است. PVP K30 و Pregelatinized starch: " + flag("S")],
    ["Aulton M.E., Taylor K.M.G. Aulton's Pharmaceutics.", "مبانی تراکم و عیوب قرص", flag("C")],
    ["Lachman/Lieberman. The Theory and Practice of Industrial Pharmacy.", "مبانی فرمولاسیون و عیب‌یابی قرص", flag("C")],
    ["Norman J., Martin T., Queensen K. How to avoid sticking and picking in the tableting industry. Natoli Engineering white paper, 2024.", "عمق حک، stroke angle، رطوبت، جزایر بسته حروف. راهنمای سازنده ابزار، نه فارماکوپه.", flag("N")],
  ],
)}
${p('<span style="font-size:8.6pt;color:#5b6b7f">کادرهای «از منابع مرجع» خلاصه و بازنویسی مفاهیم‌اند و نقل‌قول مستقیم نیستند. شکل‌ها برای این هندبوک رسم شده‌اند. در تصمیم رسمی، متن نسخه جاری فارماکوپه و SOP مصوب سازمان ملاک است.</span>')}
<div style="margin-top:18pt;padding:12pt 14pt;border-radius:6pt;background:linear-gradient(120deg,#0b1f3a,#12305a);color:#fff;text-align:center;break-inside:avoid">
<div style="font-weight:800;font-size:12pt;color:#ecd27f">PharmaVault — گنجینه اطلاعات داروسازی</div>
<div style="font-size:9.4pt;color:#cfe9e7;margin-top:3pt">هندبوک تخصصی · <span style="direction:ltr;unicode-bidi:isolate;color:#ecd27f">pharmavault.ir</span></div>
</div>
`;
