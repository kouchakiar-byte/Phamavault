import bannerPhoto from "../../../../public/pv-privacy.webp";
import { LegalPage } from "@/components/legal-page";
import { privacyApp } from "@/content/legal";
import { getLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/metadata";

export const generateMetadata = () => pageMetadata(privacyApp.title, privacyApp.lead, "privacy-app");

export default async function Page() {
  return <LegalPage photo={bannerPhoto} page={privacyApp} locale={await getLocale()} />;
}
