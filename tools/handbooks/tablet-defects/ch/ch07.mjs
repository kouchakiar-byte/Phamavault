import { flag } from "../lib.mjs";
import { defectChapter } from "./defect.mjs";
import { engravingFig } from "../figs.mjs";

export default () => defectChapter({
  eyebrow: "فصل 7",
  title: "Picking — کنده شدن سطح در ناحیه حک و لوگو",
  en: "Picking",
  toc: "فصل 7 — Picking — کنده شدن سطح در ناحیه حک و لوگو",
  lead: [
    "Picking کنده شدن ذرات از سطح قرص در گودی‌های حک (لوگو، حروف، خط شکست) است. نتیجه آن حفره‌های ریز یا ناخوانا شدن حک است.",
    "حروفی با جزایر بسته، مانند A و B و O، مستعدترند. این مشاهده از white paper فنی Natoli است. " + flag("N"),
  ],
  mechanisms: [
    "چسبندگی ماده به نقش‌های Punch و کنده شدن از سطح قرص. منبع: Chattoraj و همکاران، 2018.",
    "رطوبت بالای گرانول و محیط. " + flag("N"),
    "عمق حک زیاد، stroke angle کم، و شعاع‌های تیز. " + flag("N"),
    "کمبود Lubricant یا anti-adherent. " + flag("C"),
  ],
  excipients: [
    "Magnesium stearate در پایین‌ترین مقدار مؤثر. در یک فرمول بهینه‌شده، 1–1.25% مؤثر گزارش شده، ولی مقادیر بالاتر استحکام و انحلال را کم می‌کند. فقط یک فرمول است و قابل تعمیم نیست. " + flag("P") + " مقاله Formulation and process optimization to eliminate picking from market image tablets.",
    "Talc در دامنه 1–10%. منبع: HPE، ویرایش ششم.",
    "Colloidal silicon dioxide در دامنه 0.1–1.0% به‌عنوان Glidant. منبع دامنه: HPE، ویرایش ششم. اثر ضد Picking آن بیشتر تجربه عملی است و منبع مستقیم آن در این هندبوک تأیید نشد. " + flag("U"),
  ],
  process: [
    "کم‌عمق‌ترین عمق حک که هنوز خوانا باشد: حدود 0.18–0.25 mm، و stroke angle حداقل 35°. " + flag("N"),
    "طراحی فونت: شعاع‌های نرم و پرهیز از جزایر بسته. " + flag("N"),
    "کنترل رطوبت نسبی و گرانول. " + flag("N"),
  ],
  tradeoffs: "افزایش Lubricant و Talc ممکن است Picking را کم کند، اما استحکام و انحلال را به خطر می‌اندازد. تغییر فونت اغلب بی‌خطرتر از تغییر فرمول است.",
  steps: [
    ["مشکل را به طراحی ابزار نسبت دهید یا به فرمول", "اگر فقط یک حرف خاص دچار Picking است، ابتدا هندسه فونت را بررسی کنید."],
    ["رطوبت را کنترل کنید", "LOD گرانول و رطوبت نسبی اتاق."],
    ["Lubricant را به حداقل مؤثر برسانید", "همراه با پایش انحلال و Breaking force."],
    ["با تأمین‌کننده ابزار هماهنگ کنید", "عمق، زاویه و شعاع حک را بازطراحی کنید."],
  ],
  extra: engravingFig(),
});