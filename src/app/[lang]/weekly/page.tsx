import { bi } from "@/i18n/bi";
import { pageMetadata } from "@/lib/metadata";
import Weekly from "./weekly";

export const generateMetadata = () => pageMetadata(
  bi("PharmaVault Weekly", "خبرنامه هفتگی پژوهش داروسازی"),
  bi("Persian research digest for pharmaceutical manufacturing.", "مرور مقالات فرمولاسیون، تولید و کنترل کیفیت همراه با منابع و تحلیل کاربرد صنعتی."),
  "weekly", true,
);

export default function Page() {
  return <Weekly />;
}
