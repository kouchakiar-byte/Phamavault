import { defectChapter } from "./defect.mjs";
import { defectPhoto } from "../figs.mjs";

export default () => defectChapter({
  eyebrow: "فصل 3",
  title: "Lamination (لایه‌لایه شدن قرص)",
  en: "Lamination",
  toc: "فصل 3 — Lamination (لایه‌لایه شدن قرص)",
  figure: defectPhoto("lamination", "3-1", "جدایش افقی قرص به لایه‌ها در امتداد باند جانبی (Lamination)؛ تصویرسازی شماتیک"),
  definition: [
    "Lamination جدایش قرص به دو یا چند لایه تقریباً موازی با سطوح بالا و پایین است. این عیب ممکن است بلافاصله پس از ejection، در طول نگهداری یا در حین پوشش‌دهی ظاهر شود.",
  ],
  mechanisms: [
    "تنش برشی در زمان ejection، ناشی از انبساط شعاعی قرص و فشار باقی‌مانده بر دیواره Die، به‌ویژه هنگامی که بخش پایینی قرص هنوز در Die مهار شده است.",
    "Air entrapment که عامل اصلی نوعی از Lamination با شکستگی‌های چندگانه و نامنظم شناخته می‌شود.",
    "Die-wall friction بالا و فشار یا سرعت تراکم زیاد.",
    "استحکام کششی پایین، ضریب پواسون (Poisson's ratio) بالا و Elastic recovery زیاد در داخل Die، که با گرایش به Capping نیز همبستگی دارند.",
  ],
  excipients: [
    "<b>MCC:</b> در بازه متداول 20 تا 90 درصد به‌عنوان Diluent/Binder، برای تقویت پیوند پلاستیک.",
    "<b>PVP K30:</b> در بازه متداول 0.5 تا 5 درصد، برای افزایش استحکام گرانول.",
    "<b>Magnesium stearate:</b> Lubricant برای کاهش Die-wall friction، در بازه متداول 0.25 تا 5 درصد؛ پایین‌ترین مقدار مؤثر انتخاب می‌شود.",
  ],
  process: [
    "به‌کارگیری Pre-compression، کاهش سرعت پرس و بهینه‌سازی موقعیت تراکم.",
    "استفاده از Tapered die برای کاهش تنش ejection.",
    "کاهش فشار اصلی تراکم و پایش نیروی ejection (ejection force).",
  ],
  tradeoffs: "افزایش Lubricant اصطکاک دیواره Die را کاهش می‌دهد، اما استحکام پیوندهای بین‌ذره‌ای و سرعت انحلال را نیز کاهش می‌دهد؛ مقدار بهینه باید به‌صورت تجربی تعیین شود.",
  steps: [
    "<b>مستندسازی نوع جدایش:</b> تهیه تصویر از مقطع قرص و ثبت زمان بروز (بلافاصله، پس از 24 ساعت یا در حین پوشش‌دهی) و محل جدایش.",
    "<b>ارزیابی نقش هوا:</b> مقایسه Elastic recovery با و بدون Pre-compression.",
    "<b>اندازه‌گیری نیروی ejection:</b> در صورت بالا بودن نیروی ejection، بررسی Lubrication و وضعیت Die.",
    "<b>تفکیک تغییرات:</b> ابتدا اصلاح پارامترهای فرایند (سرعت، Pre-compression) و سپس اصلاح فرمول (Binder و MCC).",
  ],
});
