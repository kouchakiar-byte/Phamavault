import Link from "next/link";
import { aiCopy } from "@/content/ai";
import { freeHandbookCopy } from "@/content/free-handbooks";
import { interviewCopy } from "@/content/interview";
import { questionsCopy } from "@/content/questions";
import { coaCopy } from "@/content/coa-review";
import { coaBuilderCopy } from "@/content/coa-builder";
import { copy, siteConfig } from "@/content/site";
import { sectionGroups, sections } from "@/content/sections";
import { getLocale } from "@/i18n/locale";
import { href } from "@/lib/paths";
import { contactLabels, legalNav } from "@/content/legal";
import { BrandName } from "./brand";
import { EnamadSeal } from "./enamad-seal";
import { labBrandsCopy } from "@/content/lab-brands";
import { Logo } from "./logo";
import { Container } from "./ui";

export async function SiteFooter() {
  const locale = await getLocale();

  return (
    <footer className="bg-vault-950 text-vault-100/80">
      <Container className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo inverted tagline={copy.platform.en} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{copy.footer.about[locale]}</p>
          <a
            href={`mailto:${siteConfig.email}`}
            className="mt-4 inline-block py-1 text-sm font-medium text-molecule-400 hover:text-molecule-100"
            dir="ltr"
          >
            {siteConfig.email}
          </a>
          {(siteConfig.contact.landline || siteConfig.contact.phone) && (
            <p className="mt-3 text-sm">
              <span className="text-vault-100/70">{contactLabels.phone[locale]}: </span>
              {[siteConfig.contact.landline, siteConfig.contact.phone]
                .filter((n): n is string => Boolean(n))
                .map((n, i) => (
                  <span key={n}>
                    {i > 0 && <span className="text-vault-100/70"> – </span>}
                    <a href={`tel:${n.replace(/\D/g, "")}`} dir="ltr" className="inline-block py-1 font-medium text-white hover:text-molecule-400">
                      {n}
                    </a>
                  </span>
                ))}
            </p>
          )}
        </div>
        {sectionGroups.map((g) => (
          <div key={g.key}>
            <h2 className="text-sm font-bold text-white">{g.title[locale]}</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {sections
                .filter((s) => s.group === g.key)
                .map((s) => (
                  <li key={s.slug}>
                    <Link href={href(locale, s.href)} className="inline-block py-1 hover:text-molecule-400">
                      {s.title[locale]}
                    </Link>
                  </li>
                ))}
              {g.key === "databases" && (
                <li>
                  <Link href={href(locale, "lab-brands")} className="inline-block py-1 hover:text-molecule-400">
                    {labBrandsCopy.footer[locale]}
                  </Link>
                </li>
              )}
              {g.key === "knowledge" && (
                <>
                  <li>
                    <Link href={href(locale, "ai")} className="inline-block py-1 font-semibold text-molecule-400 hover:text-molecule-100" dir="ltr">
                      {aiCopy.nav[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "free-handbooks")} className="inline-block py-1 font-semibold text-capsule-400 hover:text-capsule-100">
                      {freeHandbookCopy.pageTitle[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "questions")} className="inline-block py-1 hover:text-molecule-400">
                      {questionsCopy.title[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "interview")} className="inline-block py-1 hover:text-molecule-400">
                      {interviewCopy.title[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "coa-review")} className="inline-block py-1 hover:text-molecule-400">
                      {coaCopy.title[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "coa-builder")} className="inline-block py-1 hover:text-molecule-400">
                      {coaBuilderCopy.title[locale]}
                    </Link>
                  </li>
                  <li>
                    <Link href={href(locale, "#plans")} className="inline-block py-1 hover:text-molecule-400">
                      {copy.footer.plans[locale]}
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        ))}
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-5 py-6 text-xs text-vault-100/70 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <nav aria-label={legalNav.terms[locale]} className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {(["about", "contact", "references", "terms", "privacy"] as const).map((key) => (
                <Link key={key} href={href(locale, key)} className="inline-block py-1 hover:text-molecule-400">
                  {legalNav[key][locale]}
                </Link>
              ))}
            </nav>
            <p>
              © <BrandName /> · <span className="font-semibold text-capsule-400">{copy.slogan[locale]}</span>
            </p>
            <p className="max-w-3xl leading-relaxed">{copy.rights[locale]}</p>
          </div>
          <EnamadSeal locale={locale} tone="dark" className="w-full max-w-sm shrink-0" />
        </Container>
      </div>
    </footer>
  );
}
