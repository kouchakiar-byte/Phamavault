import Link from "next/link";
import { Lock } from "lucide-react";
import { account } from "@/content/account";
import { copy } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { href } from "@/lib/paths";
import { ButtonLink } from "./ui";

const t = account.gate;

/** Public preview of a paywalled document: real metadata and headings, with a subscription CTA. */
export function LockedPreview({
  locale,
  sectionHref,
  buyQuery,
  children,
}: {
  locale: Locale;
  sectionHref: string;
  buyQuery: string;
  children: React.ReactNode;
}) {
  const here = href(locale, sectionHref);
  const buy = `${href(locale, "account/buy")}?${buyQuery}`;
  return (
    <div className="space-y-8">
      <div className="rounded-card border border-line bg-white p-6 shadow-sm sm:p-8">{children}</div>
      <aside className="rounded-card border border-capsule-400/50 bg-gradient-to-br from-capsule-50 via-white to-molecule-50 p-6 sm:p-8">
        <p className="flex items-center gap-2 text-lg font-bold text-vault-900">
          <Lock className="size-5 text-molecule-700" aria-hidden="true" />
          {locale === "fa" ? "متن کامل این سند ویژه مشترکان است" : "The full text of this document is for subscribers"}
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {locale === "fa"
            ? "خلاصه، دامنه و سرفصل‌های بالا برای آشنایی با سند آمده است. متن کامل، مراحل اجرا و جزئیات فنی پس از تهیه اشتراک در دسترس قرار می‌گیرد."
            : "The summary, scope and headings above describe the document. The full text, procedure and technical detail open with a subscription."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={`${href(locale, "account/register")}?next=${encodeURIComponent(here)}`}>{t.signup[locale]}</ButtonLink>
          <ButtonLink href={buy} variant="ghost">
            {t.buyAll[locale].replace("{price}", formatNumber(copy.plans.pricing.full, locale))}
          </ButtonLink>
        </div>
        <p className="mt-4 text-sm">
          <Link href={href(locale, "#plans")} className="font-semibold text-molecule-700 hover:underline">
            {t.plans[locale]}
          </Link>
        </p>
      </aside>
    </div>
  );
}
