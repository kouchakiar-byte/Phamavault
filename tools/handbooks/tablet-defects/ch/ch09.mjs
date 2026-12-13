import { chapter, h2, p, table, box, flag } from "../lib.mjs";

const row = (lb, t) => `<div class="row"><span class="lb">${lb}</span>${t}</div>`;
const block = (name, mech, exc, proc, trade) =>
  `<div class="case"><div class="hd"><span class="tt">${name}</span></div><div class="bd">${row("سازوکار", mech)}${row("Excipient", exc)}${row("فرایند و ابزار", proc)}${row("موازنه", trade)}</div></div>`;
const full = [
  block("Capping", "Elastic recovery؛ انبساط شعاعی و تنش ejection؛ Air entrapment؛ Fines، گرانول خشک، کمبود Binder، Over-compression.", "MCC 20–90%. PVP K30 0.5–5% " + flag("S") + ". رطوبت بهینه عدد کلی ندارد " + flag("U") + ".", "Pre-compression؛ کاهش سرعت Turret و افزایش Dwell time؛ Tapered die و کاسه Punch؛ کنترل Fines.", "MCC و رطوبت استحکام را بالا می‌برد و تمایل به Sticking را زیاد می‌کند."),
  block("Lamination", "تنش برشی ejection؛ Air entrapment با شکستگی چندگانه؛ Die-wall friction. استحکام کششی کم و Poisson's ratio بالا با Capping همبستگی دارند (Paul و Sun، 2017).", "MCC 20–90%. PVP K30 0.5–5% " + flag("S") + ". دامنه فهرست‌شده HPE برای Magnesium stearate برابر 0.25–5% است، بدون افراط.", "Pre-compression و کاهش سرعت؛ Tapered die؛ کاهش فشار اصلی و نیروی ejection.", "Lubricant بیشتر، اصطکاک را کم و استحکام پیوند و انحلال را هم کم می‌کند."),
  block("Sticking", "چسبیدن ماده فرمولاسیون به punch face یا دیواره Die. نقطه ذوب پایین یا چسبندگی ذاتی " + flag("C") + "؛ رطوبت گرانول و اتاق " + flag("N") + "؛ کمبود یا توزیع نامناسب Lubricant.", "دامنه فهرست‌شده HPE برای Magnesium stearate برابر 0.25–5% است و پایین‌ترین مقدار مؤثر انتخاب شود. Talc 1–10%. Sodium stearyl fumarate " + flag("C") + ".", "Polish یا پوشش Punch؛ کنترل رطوبت نسبی و دما " + flag("N") + "؛ کاهش سرعت یا فشار.", "افزایش Magnesium stearate یا زمان اختلاط، لایه آب‌گریز، Breaking force کم، Friability زیاد و انحلال دیرتر می‌سازد."),
  block("Chipping", "Friability بالا (افت وزن تا 1.0% عموماً قابل قبول)؛ گرانول خشک؛ لبه تیز یا Belly band باریک؛ Deduster و دیگ پوشش‌دهی (Coating pan).", "MCC 20–90%. Pregelatinized starch 5–20% " + flag("S") + ". PVP K30 0.5–5% " + flag("S") + ".", "Friability با حدود 6.5 g، 100 دور، 24–26 rpm. Breaking force طبق USP &lt;1217&gt; و گزارش به N. تعداد نمونه طبق متن جاری فارماکوپه یا روش داخلی است. " + flag("U") + " بازبینی لبه و ابزار.", "Pregelatinized starch به رطوبت حساس است و Binder بیشتر می‌تواند Disintegration را طولانی کند."),
  block("Cracking", "انبساط ارتجاعی پس از ejection؛ Deep concave؛ پلاستیسیته یا Binder کم؛ تغییر رطوبت یا دما در نگهداری.", "MCC 20–90%. PVP K30 0.5–5% " + flag("S") + ". Pregelatinized starch 5–10% در Wet granulation " + flag("S") + ".", "کاهش فشار؛ Punch کم‌عمق‌تر؛ Pre-compression و کاهش سرعت؛ کنترل رطوبت و نگهداری.", "کاهش فشار ممکن است Breaking force و Friability را بدتر کند و باید با USP &lt;1216&gt; و USP &lt;1217&gt; متعادل شود."),
  block("Picking", "برداشته شدن ماده سطح قرص در محل حک که به Punch می‌چسبد. رطوبت " + flag("N") + "؛ عمق حک زیاد و stroke angle کم؛ کمبود Lubricant.", "دامنه HPE برای Magnesium stearate برابر 0.25–5% است؛ Sabir و همکاران در یک فرمول 1–1.25% را گزارش کردند و قابل تعمیم نیست. Talc 1–10%. Colloidal silicon dioxide 0.1–1.0% به‌عنوان Glidant؛ اثر ضد Picking " + flag("U") + ".", "برای محصول چسبنده حداقل stroke angle برابر 35° و ترجیح 37.5° یا 40°؛ عمق 0.007–0.010 in (0.18–0.25 mm). " + flag("N") + " فونت با شعاع نرم. کنترل رطوبت.", "Lubricant و Talc بیشتر ممکن است Picking را کم کند و استحکام و انحلال را به خطر اندازد. تغییر فونت اغلب بی‌خطرتر است."),
].join("");

export default () => `
${chapter("فصل 9", "ماتریس عیب‌یابی و درخت تصمیم", "Troubleshooting matrix and decision tree", "فصل 9 — ماتریس عیب‌یابی سیستماتیک و درخت تصمیم")}
${p(
  "این فصل همان داده‌های فصل‌های 2 تا 7 را در یک ماتریس و یک مسیر تصمیم جمع می‌کند. عدد تازه‌ای در آن نیست. هر خانه که به منبع ثانویه، چکیده، کتاب درسی، تجربه تأییدنشده، یا white paper سازنده ابزار تکیه دارد، همان نشانه را نگه داشته است.",
)}
${h2("ماتریس شش عیب")}
${p("هر عیب چهار خانه دارد: سازوکار، Excipient، فرایند و ابزار، موازنه. بازه‌ها بازه متداول HPE ویرایش ششم‌اند، مگر جایی که نشانه دیگری کنار عدد است.")}
${full}
${h2("اولین اقدام")}
${table(
  ["علامت", "اولین اقدام فرایند", "اولین اقدام فرمول"],
  [
    ["Capping", "Pre-compression؛ کاهش سرعت", "بازبینی MCC، Binder و رطوبت"],
    ["Lamination", "رد یا تأیید هوا؛ Tapered die", "Lubricant کافی، ولی نه زیاد"],
    ["Sticking", "Polish سطح Punch؛ کنترل رطوبت نسبی", "کمترین Magnesium stearate مؤثر؛ Talc"],
    ["Chipping", "بازرسی هندسه لبه و Deduster", "MCC و Pregelatinized starch؛ رطوبت گرانول"],
    ["Cracking", "Punch کم‌عمق؛ کاهش فشار", "افزایش پلاستیسیته"],
    ["Picking", "عمق و زاویه حک؛ فونت", "Lubricant حداقلی؛ Colloidal silicon dioxide " + flag("U")],
  ],
  { cap: "<b>جدول 9-1.</b> اولین اقدام. اگر علامت فقط روی یک حرف حک است، پیش از فرمول هندسه فونت بررسی شود." },
)}
${h2("درخت تصمیم")}
${p("از ظاهر شروع کنید و فقط یک شاخه را در هر نوبت جلو ببرید.")}
${box("lab", "1. نوع ظاهر را نام بگذارید", p("جدایش فقط در تاج یا لبه باند: شاخه Capping. جدایش به چند لایه موازی: شاخه Lamination. چسبیدن به punch face یا دیواره Die: شاخه Sticking. پریدگی لبه و گوشه: شاخه Chipping. ترک سطح یا تاج، جدا از ترک فیلم پوشش: شاخه Cracking. کنده شدن داخل حک، لوگو یا خط شکست: شاخه Picking."))}
${box("lab", "2. ابتدا فرایند، مگر آنکه علامت به یک حرف محدود باشد", p("در Lamination ابتدا سرعت و Pre-compression، سپس Binder و MCC. در Picking اگر فقط یک حرف درگیر است، ابتدا فونت، عمق و stroke angle. حداقل 35° برای محصول چسبنده، و 37.5° یا 40° وقتی عمق خوانا بماند، از Natoli است؛ عمق 0.007–0.010 in (0.18–0.25 mm) هم از همان white paper است. " + flag("N")))}
${box("lab", "3. فرمول را با آزمون ببندید", p("یک تغییر در هر نوبت. Friability و Breaking force را با هم بخوانید. اگر Lubricant را زیاد می‌کنید، انحلال را هم ببینید. رطوبت هدف گرانول، بازه 24–72 ساعت برای پایش ترک، اثر ضد Picking برای Colloidal silicon dioxide، و عدد رطوبت هدف Pregelatinized starch هنوز به منبع مشخصی گره نخورده‌اند. " + flag("U")))}
${box("key", "آنچه این درخت انجام نمی‌دهد", p("درخت، حد بهینه فرمول شما را تعیین نمی‌کند و عدد Natoli را به حد فارماکوپه تبدیل نمی‌کند. SOP سازمان و متن نسخه جاری USP ملاک تصمیم رسمی است."))}
`;
