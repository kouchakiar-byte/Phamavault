import bannerPhoto from "../../../../public/pv-about.webp";
import { LegalPage } from "@/components/legal-page";
import { about } from "@/content/legal";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";

export const generateMetadata = () => pageMetadata(about.title, about.lead, "about");

export default async function Page() {
  return <LegalPage photo={bannerPhoto} page={about} locale={await getLocale()} />;
}
