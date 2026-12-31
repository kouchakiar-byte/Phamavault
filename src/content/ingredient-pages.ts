import { bi } from "@/i18n/bi";

/** Words of the public ingredient interaction pages (/supplement-interactions). */
export const ingredientPagesCopy = {
  path: "supplement-interactions",
  title: bi("Supplement and herb interactions with medicines", "تداخل مکمل‌ها و گیاهان دارویی با داروها"),
  lead: bi(
    "Choose a vitamin, mineral, supplement or herb to see the medicines it interacts with, how serious each interaction is, and the source.",
    "ویتامین، ماده معدنی، مکمل یا گیاه را انتخاب کنید تا داروهایی که با آن تداخل دارند، شدت هر تداخل و منبع آن را ببینید.",
  ),
  count: bi("{n} interactions", "{n} تداخل"),
  countOne: bi("1 interaction", "1 تداخل"),
  /** Page title and heading; {name} is the ingredient. */
  pageTitle: bi("{name} interactions with medicines", "تداخل {name} با داروها"),
  descriptionOne: bi(
    "{name} and medicines: severity, effect, advice and source of the interaction with {drugs}.",
    "بررسی تداخل {name} با داروها: شدت، اثر، توصیه و منبع تداخل با {drugs}.",
  ),
  description: bi(
    "{name} and medicines: {n} interactions with severity, effect and source, including {drugs}.",
    "بررسی تداخل {name} با داروها: {n} مورد با شدت، اثر و منبع؛ از جمله {drugs}.",
  ),
  /** Used when only one interaction is recorded, so nothing is called "the most serious". */
  summaryOne: bi(
    "One interaction between {name} and medicines is recorded here, with: {drugs}.",
    "در این صفحه یک تداخل بین {name} و داروها آمده است: {drugs}.",
  ),
  summary: bi(
    "{n} interactions between {name} and medicines are recorded here. The most serious is with: {drugs}.",
    "در این صفحه {n} تداخل بین {name} و داروها آمده است. مهم‌ترین آن‌ها با این داروهاست: {drugs}.",
  ),
  effect: bi("Effect", "اثر"),
  action: bi("What to do", "توصیه"),
  more: bi("What to do for the other interactions is in the pharmacy tool.", "توصیه لازم برای سایر تداخل‌ها در ابزار داروخانه آمده است."),
  refs: bi("Sources", "منابع"),
  brands: bi("Products in Iran with this ingredient", "فرآورده‌های موجود در ایران با این جزء"),
  brandsText: bi("At least {n} licensed products name it, for example:", "دست‌کم {n} فرآورده دارای مجوز این جزء را دارند؛ برای نمونه:"),
  tool: bi("Check a product by its brand name", "بررسی تداخل با نام برند"),
  toolText: bi(
    "Enter the name on the box and the patient's medicines to see only the interactions that matter for that patient.",
    "نام روی جعبه و داروهای بیمار را وارد کنید تا فقط تداخل‌های مربوط به همان بیمار نمایش داده شود.",
  ),
  related: bi("See also", "موارد مرتبط"),
  all: bi("All supplements and herbs", "همه مکمل‌ها و گیاهان"),
  note: bi(
    "For information only; it does not replace advice from a pharmacist or doctor. Do not stop or start a medicine because of this page. An interaction that is not listed may still exist.",
    "این مطلب برای اطلاع‌رسانی است و جای مشورت با داروساز یا پزشک را نمی‌گیرد. بر اساس این صفحه دارویی را قطع یا شروع نکنید. ممکن است تداخلی وجود داشته باشد که در این فهرست نیامده است.",
  ),
};
