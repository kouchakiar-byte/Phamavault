import { flag } from "../lib.mjs";
import { defectChapter } from "./defect.mjs";

export default () => defectChapter({
  eyebrow: "فصل 3",
  title: "Lamination — لایه‌لایه شدن قرص",
  en: "Lamination",
  toc: "فصل 3 — Lamination — لایه‌لایه شدن قرص",
  lead: [
    "Lamination جدا شدن قرص به دو یا چند لایه تقریباً موازی با سطوح بالا و پایین است. گاهی بلافاصله پس از ejection دیده می‌شود و گاهی هنگام نگهداری یا پوشش‌دهی ظاهر می‌شود.",
    "طبق USP &lt;1062&gt;، Lamination جدایش به لایه‌هاست. عکس مقطع، زمان ظهور (بلافاصله، پس از 24 ساعت، یا حین پوشش‌دهی) و محل جدایش را پیش از هر اصلاح ثبت کنید.",
  ],
  mechanisms: [
    "تنش برشی در زمان ejection، ناشی از انبساط شعاعی و فشار باقی‌مانده دیواره Die؛ به‌ویژه وقتی قرص پایینی هنوز در Die مهار شده است. منبع: USP &lt;1062&gt;.",
    "Air entrapment عامل اصلی نوعی از Lamination با شکستگی‌های چندگانه تصادفی است. منبع: Mazel و Tchoreloff، 2021؛ Vreeman و Sun، 2022.",
    "Die-wall friction بالا، و فشار یا سرعت تراکم زیاد. " + flag("C"),
    "استحکام کششی کم و Poisson's ratio بالا با گرایش به Capping و Lamination همبستگی دارند. " + flag("P") + " چکیده مقاله شبیه‌سازی تراکم، PubMed 28359813.",
  ],
  excipients: [
    "MCC در دامنه 20–90% به‌عنوان Diluent/Binder، برای ارتقای پیوند پلاستیک. منبع: HPE، ویرایش ششم.",
    "PVP K30 در دامنه 0.5–5% برای افزایش چسبندگی گرانول. " + flag("S"),
    "Lubricant کافی برای کاهش Die-wall friction. Magnesium stearate در دامنه 0.25–5%، بدون افراط. منبع: HPE، ویرایش ششم.",
  ],
  process: [
    "Pre-compression و کاهش سرعت پرس، و بهینه‌سازی موقعیت تراکم و فاصله هوا. منبع: Vreeman و Sun، 2022.",
    "Tapered die برای کاهش تنش ejection. " + flag("C"),
    "کاهش فشار اصلی تراکم و بررسی نیروی ejection. " + flag("C"),
  ],
  tradeoffs: "افزایش Lubricant برای کم کردن اصطکاک دیواره، استحکام پیوندها و انحلال را کاهش می‌دهد. حد بهینه باید با آزمایش یافت شود.",
  steps: [
    ["نوع جدایش را مستند کنید", "عکس مقطع قرص، زمان ظهور (بلافاصله، پس از 24 ساعت، یا حین پوشش‌دهی) و محل جدایش را ثبت کنید."],
    ["هوا را رد یا تأیید کنید", "Elastic recovery را با و بدون Pre-compression مقایسه کنید. منبع: Vreeman و Sun، 2022."],
    ["نیروی ejection و اصطکاک Die را اندازه بگیرید", "اگر نیروی ejection بالاست، ابتدا Lubrication و وضعیت Die را بررسی کنید."],
    ["فرمول و فرایند را هم‌زمان تغییر ندهید", "ابتدا فرایند (سرعت، Pre-compression)، سپس فرمول (Binder و MCC)."],
  ],
});
