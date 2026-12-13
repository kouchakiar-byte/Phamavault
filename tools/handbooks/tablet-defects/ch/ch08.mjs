import { chapter, h2, p, box, flag } from "../lib.mjs";

export default () => `
${chapter("فصل 8", "موازنه‌های حیاتی فرمولاسیون", "Formulation trade-offs", "فصل 8 — موازنه‌های حیاتی فرمولاسیون: Over-lubrication، MCC، PVP K30 و Pregelatinized starch")}
${p(
  "اصلاح یک عیب اغلب عیب دیگری می‌سازد. این فصل چهار موازنه‌ای را جمع می‌کند که در فصل‌های 2 تا 7 جداگانه آمده‌اند: Over-lubrication با Magnesium stearate، پلاستیسیته MCC در برابر قابلیت بازفرآوری، PVP K30 در اتصال تر در برابر خشک، و حساسیت رطوبتی Pregelatinized starch.",
)}
${h2("Over-lubrication با Magnesium stearate")}
${p(
  "دامنه مصرف Magnesium stearate به‌عنوان Lubricant قرص و کپسول 0.25–5% است. منبع: HPE، ویرایش ششم. اثر هم به غلظت وابسته است و هم به زمان و برش اختلاط.",
  "در یک مطالعه روی قرص ماتریکس HPMC، غلظت 0.2% استحکام خردشدن بالاتری از 2.0% داد. منبع: Sheskey و همکاران، 1995. لایه آب‌گریز پیوند را ضعیف می‌کند و ترشوندگی و انحلال را بدتر می‌کند. منبع: Dissolution Technologies، August 2024. نویسندگان این مقاله در تدوین این نسخه بازبینی نشدند.",
)}
${box(
  "warn",
  "زمان اختلاط را هم ثبت کنید، نه فقط درصد را",
  p("توصیه عملی این است که زمان اختلاط Lubricant ثابت بماند، اختلاط در انتها انجام شود، و حساسیت به زمان اختلاط مطالعه شود. این توصیه قاعده عملی است و در این هندبوک به یک منبع مشخص گره نخورده است. " + flag("U")),
)}
${h2("پلاستیسیته MCC در برابر قابلیت بازفرآوری")}
${p(
  "MCC چون به‌صورت پلاستیک تغییر شکل می‌دهد پیوند خوبی می‌سازد، اما به Lubricant بسیار حساس است. فیلم Magnesium stearate مانع پیوند جامد-جامد می‌شود و استحکام کششی افت می‌کند، در حالی که مواد شکننده با خرد شدن سطح تازه می‌سازند.",
  "این جمله از چکیده‌هاست: PubMed 10053207 با عنوان Bonding and porosity expansion: Effect of magnesium stearate on tablets from materials with different consolidation properties (نویسندگان بازبینی نشد)، و مقاله Tablet mechanics depend on nano and micro scale adhesion, lubrication and structure در International Journal of Pharmaceutics، 2015. فقط چکیده‌ها بازبینی شد. " + flag("P"),
  "افت Compactibility پس از granulation یا Roller compaction (reworkability) در متون درسی گزارش شده، ولی در تدوین این نسخه راستی‌آزمایی نشد. " + flag("C"),
)}
${h2("PVP K30 در اتصال تر در برابر خشک")}
${p(
  "کاربرد معمول PVP K30 محلول Binder در Wet granulation است، با دامنه 0.5–5%. " + flag("S"),
  "استفاده خشک (پودر فعال‌شده با حلال) کارایی متفاوت دارد. PVP رطوبت جذب می‌کند و بر چسبندگی و سختی گرانول اثر می‌گذارد. " + flag("C"),
)}
${h2("حساسیت رطوبتی Pregelatinized starch")}
${p(
  "نقش Binder در Direct compression برابر 5–20% است، در Wet granulation برابر 5–10%، و به‌عنوان Disintegrant برابر 5–10%. " + flag("S"),
  "محتوای رطوبت بر جریان و تراکم اثر می‌گذارد و باید با LOD و کنترل محیط مدیریت شود. عدد رطوبت هدف در این هندبوک تأیید نشد. " + flag("U"),
)}
${box(
  "key",
  "هر موازنه را با دو آزمون ببندید",
  p("جایی که متن کاهش فشار، افزایش Lubricant یا افزایش Binder را پیشنهاد می‌کند، نتیجه باید با Friability (USP &lt;1216&gt;) و Breaking force (USP &lt;1217&gt;) خوانده شود. انحلال در هشدار Over-lubrication جداگانه پایش می‌شود."),
)}
`;
