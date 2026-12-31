import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Calculator } from "lucide-react";
import { Calculators } from "@/components/calculators";
import { PageHeader } from "@/components/page-header";
import { GuestBanner, TrialBanner, sectionAccess } from "@/components/section-gate";
import { ButtonLink, Container } from "@/components/ui";
import { account } from "@/content/account";
import {
  calculationBySlug,
  calculationPath,
  calculationRefs,
  calculationSlug,
  calculations,
} from "@/content/calculations";
import { pages } from "@/content/pages";
import { copy } from "@/content/site";
import { bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/locale";
import { formatNumber } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

const { gate: t } = account;

export function generateStaticParams() {
  return calculations.map((c) => ({ slug: calculationSlug[c.key] }));
}

async function load(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const calc = calculationBySlug(slug);
  if (!calc) notFound();
  return calc;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const calc = await load(params);
  const description = bi(
    `${calc.title.en}. Equation: ${calc.equation}. References: ${calculationRefs[calc.key].join("; ")}.`,
    `${calc.title.fa}. معادله: ${calc.equation}. رفرنس: ${calculationRefs[calc.key].join("؛ ")}.`,
  );
  return pageMetadata(calc.label, description, calculationPath(calc.key));
}

export default async function CalculatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const [locale, calc] = await Promise.all([getLocale(), load(params)]);
  return (
    <>
      <div className="no-print">
        <PageHeader
          locale={locale}
          section="tools"
          title={calc.label}
          lead={calc.title}
          back={{ href: href(locale, "tools"), label: pages.tools.title }}
        />
      </div>
      <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        <CalculatorBody locale={locale} calcKey={calc.key} />
      </Suspense>
    </>
  );
}

async function CalculatorBody({
  locale,
  calcKey,
}: {
  locale: Locale;
  calcKey: (typeof calculations)[number]["key"];
}) {
  const access = await sectionAccess("tools", { meter: false });
  const demo = access.kind === "signup" || access.kind === "trialOver" || access.kind === "guest";
  const guestLeft = access.kind === "guest" ? access.left : 0;
  return (
    <>
      <div className="no-print">
        {access.kind === "trial" && <TrialBanner locale={locale} day={access.day} />}
        {access.kind === "guest" && <GuestBanner locale={locale} left={guestLeft} />}
      </div>
      <Container className="py-12">
        {demo && (
          <div className="no-print">
            <ExampleNotice locale={locale} signedIn={access.kind === "trialOver"} slug={calculationSlug[calcKey]} />
          </div>
        )}
        <Calculators key={calcKey} locale={locale} demo={demo} guestLeft={guestLeft} initial={calcKey} />
      </Container>
    </>
  );
}

function ExampleNotice({ locale, signedIn, slug }: { locale: Locale; signedIn: boolean; slug: string }) {
  const here = href(locale, `tools/${slug}`);
  const buy = href(locale, "account/buy");
  return (
    <div className="mb-8 flex flex-col gap-5 rounded-card border border-capsule-400/50 bg-gradient-to-br from-capsule-50 via-white to-molecule-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-molecule-700 shadow-sm">
          <Calculator className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-lg font-bold text-vault-900">{t.exampleTitle[locale]}</p>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{t.exampleText[locale].replace("{n}", String(calculations.length))}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        {signedIn ? (
          <ButtonLink href={buy}>{t.buyAll[locale].replace("{price}", formatNumber(copy.plans.pricing.full, locale))}</ButtonLink>
        ) : (
          <>
            <ButtonLink href={`${href(locale, "account/register")}?next=${encodeURIComponent(here)}`}>{t.signup[locale]}</ButtonLink>
            <span className="text-xs text-muted">{t.exampleSignup[locale]}</span>
          </>
        )}
      </div>
    </div>
  );
}
