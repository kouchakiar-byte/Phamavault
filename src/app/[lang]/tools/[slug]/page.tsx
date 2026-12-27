import { Suspense } from "react";
import Link from "next/link";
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
  calculationGroups,
  calculationPath,
  calculationRefs,
  calculationSlug,
  calculations,
  referencesAccess,
} from "@/content/calculations";
import { pages } from "@/content/pages";
import { copy } from "@/content/site";
import { bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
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
  const group = calculationGroups.find((g) => g.key === calc.group)!;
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
        <CalculatorBody locale={locale} calcKey={calc.key} groupTitle={group.title[locale]} />
      </Suspense>
    </>
  );
}

async function CalculatorBody({
  locale,
  calcKey,
  groupTitle,
}: {
  locale: Locale;
  calcKey: (typeof calculations)[number]["key"];
  groupTitle: string;
}) {
  const calc = calculations.find((c) => c.key === calcKey)!;
  const access = await sectionAccess("tools", { meter: false });
  const demo = access.kind === "signup" || access.kind === "trialOver" || access.kind === "guest";
  const guestLeft = access.kind === "guest" ? access.left : 0;
  const related = calculations.filter((c) => c.group === calc.group && c.key !== calc.key).slice(0, 6);
  return (
    <>
      <div className="no-print">
      {access.kind === "trial" && <TrialBanner locale={locale} day={access.day} />}
      {access.kind === "guest" && <GuestBanner locale={locale} left={guestLeft} />}
      </div>
      <Container className="py-12">
        {demo && <div className="no-print"><ExampleNotice locale={locale} signedIn={access.kind === "trialOver"} slug={calculationSlug[calc.key]} /></div>}
        <section className="mb-8 rounded-card border border-line bg-white p-6">
          <p className="text-sm font-bold text-molecule-700">{groupTitle}</p>
          <h2 className="mt-2 text-lg font-bold text-vault-900">{locale === "fa" ? "معادله و کاربرد" : "Equation and use"}</h2>
          <p className="mt-3 leading-relaxed text-ink">
            {locale === "fa"
              ? isolateLatin(
                  `این ماشین‌حساب ${calc.title.fa} را انجام می‌دهد. مقدارها را وارد کنید تا نتیجه هم‌زمان به‌روز شود. معادله مبنا داخل کارت ماشین‌حساب آمده است. مرجع‌های زیر ویرایش‌های جاری ذکرشده در فارماوالت هستند.`,
                )
              : `This calculator performs ${calc.title.en}. Enter the values and the result updates at once. The governing equation is shown in the calculator card. The references below are the current editions cited on PharmaVault.`}
          </p>
          <p className="mt-3 text-sm text-muted">{referencesAccess[locale]}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {calculationRefs[calc.key].map((r) => (
              <li key={r} className="rounded-lg border border-line bg-vault-50 px-2 py-0.5 text-xs" dir="ltr">
                {r}
              </li>
            ))}
          </ul>
        </section>
        <Calculators locale={locale} demo={demo} guestLeft={guestLeft} only={calc.key} />
        {related.length > 0 && (
          <section className="no-print mt-10">
            <h2 className="text-lg font-bold text-vault-900">{locale === "fa" ? "ماشین‌حساب‌های همین گروه" : "Calculators in this group"}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {related.map((c) => (
                <li key={c.key}>
                  <Link href={href(locale, calculationPath(c.key))} className="inline-flex rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-vault-900 hover:border-molecule-500">
                    {c.label[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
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
