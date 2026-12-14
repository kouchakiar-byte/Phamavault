import { chapter, h2, p, ol, table } from "../lib.mjs";

export default () => `
${chapter("فصل 9", "ماتریس عیب‌یابی و درخت تصمیم", "Troubleshooting matrix and decision tree", "فصل 9 — ماتریس عیب‌یابی و درخت تصمیم")}
${h2("جدول 9-1. ماتریس شش عیب")}
${table(
  ["عیب", "سازوکار", "Excipient", "فرایند و ابزار", "موازنه"],
  [
    [
      "Capping",
      "Elastic recovery؛ انبساط شعاعی و تنش ejection؛ Air entrapment؛ Fines، گرانول خشک، کمبود Binder، Over-compression",
      "MCC 20–90%؛ PVP K30 0.5–5%",
      "Pre-compression؛ کاهش سرعت Turret و افزایش Dwell time؛ Tapered die و کاسه Punch؛ کنترل Fines",
      "افزایش MCC و رطوبت استحکام را بالا می‌برد و تمایل به Sticking را افزایش می‌دهد",
    ],
    [
      "Lamination",
      "تنش برشی ejection؛ Air entrapment؛ Die-wall friction",
      "MCC 20–90%؛ PVP K30 0.5–5%؛ Magnesium stearate 0.25–5%",
      "Pre-compression و کاهش سرعت؛ Tapered die؛ کاهش فشار اصلی و پایش نیروی ejection",
      "Lubricant بیشتر اصطکاک را کاهش می‌دهد اما استحکام پیوند و انحلال را نیز کاهش می‌دهد",
    ],
    [
      "Sticking",
      "چسبندگی ماده کم‌ذوب؛ رطوبت گرانول و محیط؛ کمبود یا توزیع نامناسب Lubricant؛ وضعیت سطح Punch",
      "Magnesium stearate 0.25–5% (حداقل مقدار مؤثر)؛ Talc 1–10%؛ Sodium stearyl fumarate",
      "پولیش یا پوشش Punch؛ کنترل رطوبت نسبی و دما؛ کاهش سرعت یا فشار",
      "Over-lubrication موجب کاهش Breaking force، افزایش Friability و تأخیر انحلال می‌شود",
    ],
    [
      "Chipping",
      "استحکام پایین و Friability بالا؛ گرانول خشک؛ لبه تیز یا Belly band باریک؛ تنش در Deduster و Coating pan",
      "MCC 20–90%؛ Pregelatinized starch 5–20%؛ PVP K30 0.5–5%",
      "آزمون Friability و Breaking force؛ بازبینی لبه و ابزار؛ کاهش تنش‌های پس از تراکم",
      "Pregelatinized starch به رطوبت حساس است و Binder بیشتر ممکن است Disintegration را طولانی کند",
    ],
    [
      "Cracking",
      "انبساط ارتجاعی پس از ejection؛ deep concave؛ پلاستیسیته یا Binder کم؛ تغییر رطوبت یا دما",
      "MCC 20–90%؛ PVP K30 0.5–5%؛ Pregelatinized starch 5–10%",
      "کاهش فشار؛ Punch کم‌عمق‌تر؛ Pre-compression و کاهش سرعت؛ کنترل رطوبت و نگهداری",
      "کاهش فشار ممکن است Breaking force و Friability را نامطلوب کند",
    ],
    [
      "Picking",
      "چسبندگی ماده به نقش Punch؛ رطوبت؛ عمق زیاد حک و stroke angle کم؛ کمبود Lubricant",
      "Magnesium stearate 0.25–5%؛ Talc 1–10%؛ Colloidal silicon dioxide 0.1–1.0%",
      "stroke angle حداقل 35° برای محصولات چسبنده؛ عمق حک 0.18–0.25 mm؛ فونت با شعاع ملایم؛ کنترل رطوبت",
      "Lubricant بیشتر ممکن است استحکام و انحلال را کاهش دهد؛ اصلاح فونت اغلب کم‌ریسک‌تر است",
    ],
  ],
)}
${h2("جدول 9-2. نخستین اقدام اصلاحی")}
${table(
  ["عیب", "نخستین اقدام فرایندی", "نخستین اقدام فرمولاسیونی"],
  [
    ["Capping", "Pre-compression؛ کاهش سرعت", "بازبینی MCC، Binder و رطوبت"],
    ["Lamination", "ارزیابی نقش هوا؛ Tapered die", "Lubricant کافی، بدون مصرف بیش از حد"],
    ["Sticking", "پولیش سطح Punch؛ کنترل رطوبت نسبی", "حداقل Magnesium stearate مؤثر؛ Talc"],
    ["Chipping", "بازرسی هندسه لبه و Deduster", "MCC و Pregelatinized starch؛ رطوبت گرانول"],
    ["Cracking", "Punch کم‌عمق‌تر؛ کاهش فشار", "افزایش پلاستیسیته"],
    ["Picking", "عمق و زاویه حک؛ فونت", "حداقل Lubricant مؤثر؛ Colloidal silicon dioxide"],
  ],
)}
${h2("درخت تصمیم")}
${ol([
  "<b>شناسایی نوع عیب بر اساس ظاهر:</b> جدایش محدود به تاج یا لبه باند ← Capping؛ جدایش به چند لایه موازی ← Lamination؛ چسبیدن ماده به سطح Punch یا دیواره Die ← Sticking؛ پریدگی لبه و گوشه ← Chipping؛ ترک سطح یا تاج (متمایز از ترک فیلم پوشش) ← Cracking؛ حفره در محل حک، لوگو یا خط شکست ← Picking.",
  "<b>اصلاح فرایند پیش از فرمول:</b> در Lamination ابتدا سرعت و Pre-compression و سپس Binder و MCC بررسی می‌شود. در Picking، اگر عیب به یک حرف محدود باشد، ابتدا فونت، عمق و stroke angle بررسی می‌شود.",
  "<b>ارزیابی فرمول با آزمون:</b> در هر نوبت تنها یک متغیر تغییر می‌کند. Friability و Breaking force هم‌زمان ارزیابی می‌شوند و در صورت تغییر Lubricant، انحلال نیز پایش می‌گردد.",
])}
${p("درخت تصمیم، مقدار بهینه فرمول را تعیین نمی‌کند و توصیه‌های سازنده ابزار را جایگزین حدود فارماکوپه‌ای نمی‌سازد. در تصمیم‌گیری رسمی، متن نسخه جاری فارماکوپه و SOP مصوب سازمان ملاک است.")}
`;
