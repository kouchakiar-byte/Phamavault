import { pageMetadata } from "@/lib/metadata";
import { bi } from "@/i18n/bi";
import { BeautyMagazine } from "@/components/beauty-magazine";
import "./beauty.css";

export const generateMetadata = () => pageMetadata(
  bi("PharmaVault Beauty", "فارماوالت بیوتی"),
  bi("Persian beauty magazine covering skincare, hair, makeup and ingredients.", "مجلهٔ فارسی پوست، مو، آرایش و ترکیبات محصولات زیبایی"),
  "beauty", true
);
export default function BeautyPage() {
  return <BeautyMagazine />;
}
