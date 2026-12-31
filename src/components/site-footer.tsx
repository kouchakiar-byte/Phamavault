import Link from "next/link";
import { copy, siteConfig } from "@/content/site";
import { beautyMagazine, comingSoonLabel, navGroupHref, navGroups, navItemHref, navText } from "@/content/nav-groups";
import { getLocale } from "@/i18n/locale";
import { href } from "@/lib/paths";
import { contactLabels, legalNav } from "@/content/legal";
import { ingredientPagesCopy } from "@/content/ingredient-pages";
import { questionsCopy } from "@/content/questions";
import { BrandName } from "./brand";
import { EnamadSeal } from "./enamad-seal";
import { Logo } from "./logo";
import { Container } from "./ui";

export async function SiteFooter() {
  const locale = await getLocale();

  return (
    <footer className="bg-vault-950 text-vault-100/80">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2.8fr)]">
          <div>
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
            <div className="mt-8">
              <h2 className="text-sm font-bold text-white">{copy.nav.services[locale]}</h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link href={href(locale, "#plans")} className="inline-block py-1 hover:text-molecule-400">
                    {copy.footer.plans[locale]}
                  </Link>
                </li>
                <li>
                  <Link href={href(locale, "#enterprise")} className="inline-block py-1 hover:text-molecule-400">
                    {copy.nav.enterprise[locale]}
                  </Link>
                </li>
                <li>
                  <Link href={href(locale, ingredientPagesCopy.path)} className="inline-block py-1 hover:text-molecule-400">
                    {ingredientPagesCopy.title[locale]}
                  </Link>
                </li>
                <li>
                  <Link href={href(locale, "questions")} className="inline-block py-1 hover:text-molecule-400">
                    {questionsCopy.title[locale]}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {navGroups.map((group) => {
              const groupHref = navGroupHref(locale, group);
              return (
                <div key={group.key}>
                  <h2 className="text-sm font-bold text-white">
                    {groupHref ? (
                      <Link href={groupHref} className="hover:text-molecule-400">
                        {navText(group.title, locale)}
                      </Link>
                    ) : (
                      navText(group.title, locale)
                    )}
                  </h2>
                  <ul className="mt-3 space-y-1 text-sm">
                    {group.items.map((item) => {
                      const itemHref = navItemHref(locale, item);
                      return (
                        <li key={item.key}>
                          {item.comingSoon || !itemHref ? (
                            <span aria-disabled="true" className="inline-block py-1 text-vault-100/55">
                              {navText(item.label, locale)}
                              <span className="ms-2 text-xs">{navText(comingSoonLabel, locale)}</span>
                            </span>
                          ) : (
                            <Link href={itemHref} className="inline-block py-1 hover:text-molecule-400">
                              {navText(item.label, locale)}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
        <Link
          href={beautyMagazine.href}
          className="mt-10 flex items-center justify-between gap-3 rounded-xl bg-[#f8ede7] px-4 py-3 font-bold text-[#84203b] hover:bg-[#f3e0d6]"
        >
          {navText(beautyMagazine.title, locale)}
        </Link>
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
