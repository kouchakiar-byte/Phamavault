import { flag, ltr } from "../lib.mjs";
import { defectChapter } from "./defect.mjs";

export default () => defectChapter({
  eyebrow: "فصل 5",
  title: `Chipping و Friability ${ltr("(USP &lt;1216&gt;)")} و ${ltr("(USP &lt;1217&gt;)")}`,
  en: `Chipping, friability and breaking force ${ltr("(USP &lt;1216&gt;)")} and ${ltr("(USP &lt;1217&gt;)")}`,
  toc: `فصل 5 — Chipping و Friability ${ltr("(USP &lt;1216&gt;)")} و ${ltr("(USP &lt;1217&gt;)")}`,
  lead: [
    "Chipping شکستگی یا پریدگی لبه‌ها و گوشه‌های قرص است. در حین ejection، دستگاه Deduster، حمل، یا پوشش‌دهی بروز می‌کند.",
    "استحکام مکانیکی پایین با Friability بالا همراه است. طبق USP &lt;1216&gt;، افت وزن تا 1.0% عموماً برای اکثر محصولات قابل قبول است.",
  ],
  mechanisms: [
    "استحکام مکانیکی پایین و Friability بالا. منبع: USP &lt;1216&gt;.",
    "گرانول بیش از حد خشک و شکننده، یا Fines زیاد. " + flag("C"),
    "هندسه لبه قرص و Belly band: لبه‌های تیز یا باند بیش از حد باریک. " + flag("C"),
    "فرسودگی Punch و Die، یا تنش مکانیکی در Deduster و دیگ پوشش‌دهی (Coating pan). " + flag("C"),
  ],
  excipients: [
    "MCC در دامنه 20–90% برای افزایش پیوند و کاهش شکنندگی. منبع: HPE، ویرایش ششم.",
    "Pregelatinized starch: Binder در Direct compression برابر 5–20%؛ در Wet granulation برابر 5–10%؛ به‌عنوان Disintegrant برابر 5–10%. " + flag("S"),
    "PVP K30 در دامنه 0.5–5% برای ارتقای استحکام گرانول. " + flag("S"),
  ],
  process: [
    "اندازه‌گیری Friability طبق USP &lt;1216&gt;: قرص‌های بدون پوشش، حدود 6.5 g نمونه، 100 دور با 24–26 rpm.",
    "اندازه‌گیری Breaking force طبق USP &lt;1217&gt; و گزارش به N. تعداد نمونه در این هندبوک عدد ثابتی ندارد و باید از متن جاری فارماکوپه یا روش داخلی خوانده شود. " + flag("U"),
    "بازبینی شعاع لبه، ارتفاع باند و وضعیت ابزار، و کاهش تنش مکانیکی در Deduster و پوشش‌دهی. " + flag("C"),
  ],
  tradeoffs: "Pregelatinized starch به رطوبت حساس است و افزایش Binder می‌تواند زمان Disintegration را طولانی کند.",
  steps: [
    ["داده Friability و Breaking force را کنار هم ببینید", "اگر Breaking force مناسب ولی Friability نامطلوب است، هندسه لبه و ابزار را محتمل بدانید."],
    ["رطوبت گرانول را بازبینی کنید", "گرانول بیش از حد خشک شکننده است. بازه LOD معتبرشده را رعایت کنید. " + flag("C")],
    ["ابزار و هندسه را بازرسی کنید", "لبه تیز، باند کم، یا فرسودگی Punch."],
    ["تنش‌های پس از تراکم را ارزیابی کنید", "Deduster، ناقل‌ها و دیگ پوشش‌دهی (Coating pan) را بررسی کنید."],
  ],
});
