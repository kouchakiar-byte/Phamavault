import { bi } from "@/i18n/bi";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";
import { AspirinLab } from "./aspirin-lab";

const title = bi("Medicinal Chemistry Lab", "آزمایشگاه شیمی دارویی");
const description = bi(
  "Explore aspirin in 3D and identify its aromatic ring, carboxyl and ester groups.",
  "ساختار سه‌بعدی آسپرین را بچرخانید و حلقهٔ آروماتیک و گروه‌های کربوکسیل و استری را پیدا کنید.",
);

export const generateMetadata = () => pageMetadata(title, description, "chemistry-lab");

export default async function ChemistryLesson() {
  const locale = await getLocale();
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-5 text-xl font-bold sm:text-3xl">{title[locale]}</h1>
      <AspirinLab locale={locale} />
      <p className="mt-5 text-sm leading-7 text-muted">
        {locale === "fa"
          ? "مدل آموزشی است. هیدروژن‌ها نمایش داده نشده‌اند و مختصات برای اندازه‌گیری طول و زاویهٔ پیوندها مناسب نیستند."
          : "Schematic model. Hydrogens are omitted. Coordinates are not suitable for bond length or angle measurements."}{" "}
        <a className="font-bold text-molecule-700 underline underline-offset-4" href="https://webbook.nist.gov/cgi/cbook.cgi?ID=50-78-2" target="_blank" rel="noopener noreferrer">
          {locale === "fa" ? "مرجع ساختار در NIST" : "Structure reference at NIST"}
        </a>
      </p>
    </div>
  );
}
