import { flag } from "../lib.mjs";
import { defectChapter } from "./defect.mjs";
import { splitFig } from "../figs.mjs";

export default () => defectChapter({
  eyebrow: "فصل 2",
  title: "Capping — جدا شدن کلاهک قرص",
  en: "Capping",
  toc: "فصل 2 — Capping — جدا شدن کلاهک قرص",
  lead: [
    "Capping جدا شدن افقی بخش بالایی یا پایینی قرص به شکل کلاهک است. محل آن معمولاً تاج (crown) یا لبه باند است و بیشتر هنگام ejection یا حین آزمون Friability دیده می‌شود.",
    "طبق USP &lt;1062&gt;، Capping جدایش لایه‌ای در تاج یا لبه باند است. اگر جدایش به چند لایه موازی با سطوح بالا و پایین باشد، عیب Lamination است و در فصل 3 بررسی می‌شود.",
  ],
  mechanisms: [
    "Elastic recovery ذرات هنگام رفع فشار. اگر این بازگشت بیش از حد باشد، پیوندهای بین‌ذره‌ای را تضعیف می‌کند. منبع: USP &lt;1062&gt;.",
    "انبساط شعاعی قرص پس از خروج از ناحیه فشار، و تنش برشی ناشی از فشار باقی‌مانده روی دیواره Die در زمان ejection. منبع: USP &lt;1062&gt;.",
    "Air entrapment در توده پودر هنگام تراکم سریع. هوا هنگام رفع فشار منبسط می‌شود. منبع: Vreeman و Sun، 2022.",
    "Fines زیاد، گرانول بیش از حد خشک یا شکننده، کمبود Binder، و Over-compression. " + flag("C"),
  ],
  excipients: [
    "MCC به‌دلیل تغییر شکل پلاستیک پیوند بین‌ذره‌ای قوی می‌دهد. دامنه کاربرد به‌عنوان Diluent/Binder خشک 20–90% است. منبع: Handbook of Pharmaceutical Excipients، ویرایش ششم.",
    "PVP K30 به‌عنوان Binder در Wet granulation، 0.5–5%. " + flag("S"),
    "تعادل رطوبت گرانول: رطوبت کنترل‌شده پلاستیسیته را بالا می‌برد. مقدار عددی بهینه به فرمول وابسته است و در این هندبوک عدد کلی برای آن داده نمی‌شود. " + flag("U"),
  ],
  process: [
    "افزودن Pre-compression برای خروج هوا و کاهش Elastic recovery. منبع: Vreeman و Sun، 2022، و تحلیل Mazel و Tchoreloff، 2021.",
    "کاهش سرعت Turret (افزایش Dwell time) و بررسی فشار نهایی. فشار بیش از حد معمولاً مشکل را بدتر می‌کند. " + flag("C"),
    "بررسی فرسودگی Die و Punch، Tapered die، و ارتفاع یا عمق کاسه Punch. " + flag("C"),
    "کنترل مقدار Fines و اندازه ذرات گرانول. " + flag("C"),
  ],
  tradeoffs: "افزایش MCC و رطوبت استحکام را بالا می‌برد، اما حساسیت به Lubricant و تمایل به Sticking را زیاد می‌کند.",
  steps: [
    ["خطا را از Lamination تفکیک کنید", "جدایش فقط در تاج یا لبه باند یعنی Capping. جدایش به چند لایه موازی یعنی Lamination."],
    ["با و بدون Pre-compression آزمون کنید", "اگر Elastic recovery داخل Die با Pre-compression به‌وضوح کم شود، Air entrapment عامل مهم است. منبع: Vreeman و Sun، 2022."],
    ["سرعت را کم و Dwell time را زیاد کنید", "ابتدا یک پارامتر در هر نوبت تغییر کند و با Friability (USP &lt;1216&gt;) و Breaking force (USP &lt;1217&gt;) ارزیابی شود."],
    ["فرمول را اصلاح کنید", "نسبت MCC یا Binder را بازبینی کنید و رطوبت گرانول را در بازه آزمایش‌شده نگه دارید. اثر هر تغییر را در DoE مطابق ICH Q8(R2) ثبت کنید."],
  ],
  extra: splitFig(),
});
