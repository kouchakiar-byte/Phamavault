import { categoryLabels, gradeCriteria, sourceSummary } from "@/data/supplement-evidence";
import { ingredientRules } from "@/data/supplement-rules";
import type { Locale } from "@/i18n/config";
import { isolateText } from "@/lib/bidi";

const copy = {
  title: { en: "Reference standards for this section", fa: "استانداردهای مرجع این بخش" },
  intro: {
    en: "The categories below are counted from the sources actually attached to the current rules. A category appears only when at least one rule uses it.",
    fa: "دسته‌های زیر از منابعی شمرده شده‌اند که به قواعد جاری پیوست شده‌اند. هر دسته فقط وقتی می‌آید که دست‌کم یک قاعده از آن استفاده کند.",
  },
  rules: { en: "rules", fa: "قاعده" },
  grades: { en: "Rules by evidence grade", fa: "قواعد بر پایه درجه شواهد" },
  criteria: { en: "Evidence-grading criteria", fa: "معیار درجه‌بندی شواهد" },
  separate: {
    en: "The evidence grade is separate from severity. Severity describes the clinical consequence. The grade describes how well the attached sources support the interaction.",
    fa: "درجه شواهد از شدت جدا است. شدت پیامد بالینی را می‌گوید. درجه نشان می‌دهد منابع پیوست‌شده تا چه اندازه تداخل را پشتیبانی می‌کنند.",
  },
  judgement: {
    en: "This tool does not replace clinical judgement. Formulas, doses and the patient’s other conditions still have to be checked by a pharmacist or doctor.",
    fa: "این ابزار جایگزین قضاوت بالینی نیست. فرمول، دوز و سایر شرایط بیمار همچنان باید توسط داروساز یا پزشک بررسی شود.",
  },
  absence: {
    en: "Absence from this database does not mean that no interaction exists.",
    fa: "نبود یک مورد در این پایگاه به معنی نبود تداخل نیست.",
  },
  unverified: {
    en: "Rules whose primary source is still marked نیازمند راستی‌آزمایی",
    fa: "قواعدی که منبع اولیه آن‌ها هنوز «نیازمند راستی‌آزمایی» است",
  },
};

export function SupplementStandards({ locale }: { locale: Locale }) {
  const summary = sourceSummary(ingredientRules);
  const show = (text: string) => (locale === "fa" ? isolateText(text) : text);
  return (
    <details className="rounded-card border border-line bg-white p-4 text-sm leading-7" open>
      <summary className="cursor-pointer text-lg font-bold text-vault-900">{copy.title[locale]}</summary>
      <p className="mt-3 text-ink">{copy.intro[locale]}</p>
      <ul className="mt-2 list-disc ps-5">
        {summary.categories.map((row) => (
          <li key={row.kind}>
            {show(categoryLabels[row.kind][locale])}: {row.rulesUsing} {locale === "en" && row.rulesUsing === 1 ? "rule" : copy.rules[locale]}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-semibold text-vault-900">{copy.grades[locale]}</p>
      <p>
        {locale === "fa" ? "قوی" : "Strong"}: {summary.grades.strong} · {locale === "fa" ? "متوسط" : "Moderate"}: {summary.grades.moderate} · {locale === "fa" ? "ضعیف" : "Weak"}: {summary.grades.weak}
      </p>
      <p className="mt-3 font-semibold text-vault-900">{copy.criteria[locale]}</p>
      <ul className="mt-1 list-disc ps-5">
        <li>{show(gradeCriteria.strong[locale])}</li>
        <li>{show(gradeCriteria.moderate[locale])}</li>
        <li>{show(gradeCriteria.weak[locale])}</li>
      </ul>
      <p className="mt-3">{copy.separate[locale]}</p>
      <p>{copy.judgement[locale]}</p>
      <p>{copy.absence[locale]}</p>
      <p className="mt-2 text-muted">
        {copy.unverified[locale]}: {summary.unverified} / {summary.total}
      </p>
    </details>
  );
}
