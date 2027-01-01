import { bi } from "@/i18n/bi";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";
import { ChemistryLab } from "./aspirin-lab";

const title = bi("Medicinal Chemistry Lab", "آزمایشگاه شیمی دارویی");
const description = bi(
  "Compare ten interactive molecular structures, identify functional groups and test your understanding.",
  "ده ساختار سه‌بعدی را مقایسه کنید، گروه‌های عاملی را بیابید و با آزمون تعاملی تمرین کنید.",
);

export const generateMetadata = () => pageMetadata(title, description, "chemistry-lab");

export default async function ChemistryLesson() {
  const locale = await getLocale();
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-5 text-xl font-bold sm:text-3xl">{title[locale]}</h1>
      <ChemistryLab locale={locale} />
      <p className="mt-5 text-sm leading-7 text-muted">
        {locale === "fa"
          ? "مدل آموزشی است. هیدروژن‌ها نمایش داده نشده‌اند و مختصات برای اندازه‌گیری طول و زاویهٔ پیوندها مناسب نیستند."
          : "Schematic model. Hydrogens are omitted. Coordinates are not suitable for bond length or angle measurements."}
      </p>
    </div>
  );
}
