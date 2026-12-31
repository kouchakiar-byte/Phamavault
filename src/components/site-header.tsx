import Link from "next/link";
import { BriefcaseBusiness, ChevronDown, Sparkles } from "lucide-react";
import { copy } from "@/content/site";
import { beautyMagazine, comingSoonLabel, navGroupHref, navGroups, navItemHref, navText } from "@/content/nav-groups";
import { getLocale } from "@/i18n/locale";
import { href } from "@/lib/paths";
import { AccountLink } from "./account-link";
import { LanguageSwitcher } from "./language-switcher";
import { HoverMenu } from "./hover-menu";
import { Logo } from "./logo";
import { HeaderLink, MobileNav, NavigationScroll } from "./mobile-nav";
import { SiteSearch } from "./site-search";
import { Container } from "./ui";

export async function SiteHeader() {
  const locale = await getLocale();
  const { nav } = copy;
  const groups = navGroups.map((group) => ({
    key: group.key,
    title: navText(group.title, locale),
    href: navGroupHref(locale, group),
    items: group.items.map((item) => ({
      key: item.key,
      href: navItemHref(locale, item),
      label: navText(item.label, locale),
      comingSoon: Boolean(item.comingSoon),
      comingSoonLabel: navText(comingSoonLabel, locale),
      Icon: item.icon,
    })),
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/90 backdrop-blur">
      <NavigationScroll />
      <Container className="relative flex h-18 items-center justify-between gap-3 xl:gap-4">
        <div className="flex items-center gap-2">
          <HeaderLink href={href(locale, "#top")} aria-label="PharmaVault">
            <Logo />
          </HeaderLink>
          <HeaderLink
            href={href(locale, "#top")}
            className="header-home hidden whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-vault-800 transition hover:text-molecule-700 min-[500px]:block lg:hidden 2xl:block"
          >
            {nav.home[locale]}
          </HeaderLink>
          <div className="account-link-narrow max-[349px]:hidden lg:hidden">
            <AccountLink locale={locale} variant="header" />
          </div>
        </div>

        <nav aria-label={nav.menu[locale]} className="hidden items-center gap-1 lg:flex">
          <HoverMenu className="group">
            <Link
              data-menu-item
              href={href(locale, "#sections")}
              aria-haspopup="true"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-sm font-medium text-vault-800 hover:text-molecule-700"
            >
              {nav.sections[locale]}
              <ChevronDown className="size-4 transition group-focus-within:rotate-180 group-hover:rotate-180" aria-hidden="true" />
            </Link>
            {/* Mega menu: groups as columns, items listed under each heading */}
            <div
              data-menu-panel
              className="invisible absolute inset-x-4 top-full pt-1 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 xl:inset-x-8"
            >
              <div className="max-h-[min(80vh,42rem)] overflow-y-auto overflow-x-hidden rounded-card border border-line bg-white p-4 shadow-xl shadow-vault-900/10">
                <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 xl:grid-cols-5">
                  {groups.map((group) => (
                    <div key={group.key} className="min-w-0">
                      {group.href ? (
                        <Link
                          data-menu-item
                          href={group.href}
                          className="block px-2 pb-2 text-xs font-semibold leading-snug tracking-wide text-muted hover:text-molecule-700"
                        >
                          {group.title}
                        </Link>
                      ) : (
                        <p className="px-2 pb-2 text-xs font-semibold leading-snug tracking-wide text-muted">{group.title}</p>
                      )}
                      <ul>
                        {group.items.map((item) => {
                          const Icon = item.Icon;
                          if (item.comingSoon || !item.href) {
                            return (
                              <li key={item.key}>
                                <span aria-disabled="true" className="flex gap-2 rounded-lg p-2 text-muted">
                                  <Icon className="mt-0.5 size-[1.05rem] shrink-0" aria-hidden="true" />
                                  <span className="min-w-0 text-sm font-bold leading-snug">
                                    {item.label}
                                    <span className="mt-0.5 block text-xs font-semibold">{item.comingSoonLabel}</span>
                                  </span>
                                </span>
                              </li>
                            );
                          }
                          return (
                            <li key={item.key}>
                              <Link data-menu-item href={item.href} className="flex gap-2 rounded-lg p-2 hover:bg-vault-50">
                                <Icon className="mt-0.5 size-[1.05rem] shrink-0 text-molecule-500" aria-hidden="true" />
                                <span className="min-w-0 text-sm font-bold leading-snug text-vault-900">{item.label}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
                <Link
                  data-menu-item
                  href={beautyMagazine.href}
                  className="mt-3 flex items-center gap-2 rounded-xl bg-[#f8ede7] px-4 py-3 font-bold text-[#84203b]"
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  {navText(beautyMagazine.title, locale)}
                </Link>
              </div>
            </div>
          </HoverMenu>
          <Link
            href={href(locale, "ai")}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-sm font-medium text-vault-800 hover:text-molecule-700"
          >
            <Sparkles className="size-4 text-molecule-600" aria-hidden="true" />
            {nav.ai[locale]}
          </Link>
          <Link
            href={href(locale, "interview")}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-capsule-50 px-2.5 py-1.5 text-sm font-semibold text-capsule-700 ring-1 ring-capsule-400/50 hover:bg-capsule-100"
          >
            <BriefcaseBusiness className="size-4" aria-hidden="true" />
            {nav.interview[locale]}
          </Link>
          <Link
            href={beautyMagazine.href}
            className="whitespace-nowrap rounded-full bg-[#f8ede7] px-2.5 py-1.5 text-sm font-semibold text-[#84203b] hover:bg-[#f3e0d6]"
          >
            {nav.beauty[locale]}
          </Link>
          <Link
            href={href(locale, "#plans")}
            className="whitespace-nowrap rounded-lg px-1.5 py-2 text-sm font-medium text-vault-800 hover:text-molecule-700"
          >
            {nav.plans[locale]}
          </Link>
          <Link
            href={href(locale, "#enterprise")}
            className="hidden whitespace-nowrap rounded-lg px-1.5 py-2 text-sm font-medium text-vault-800 hover:text-molecule-700 xl:block"
          >
            {nav.enterprise[locale]}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <SiteSearch locale={locale} />
          <div className="hidden sm:block">
            <LanguageSwitcher current={locale} label={nav.language[locale]} />
          </div>
          <div className="hidden lg:block">
            <AccountLink locale={locale} variant="header" />
          </div>
          <MobileNav
            menuLabel={nav.menu[locale]}
            closeLabel={nav.close[locale]}
            home={{ href: href(locale, "#top"), label: nav.home[locale] }}
            groups={groups.map((group) => ({
              key: group.key,
              title: group.title,
              href: group.href?.includes("#group-") ? null : group.href,
              items: group.items.map((item) => ({
                key: item.key,
                href: item.href,
                label: item.label,
                comingSoon: item.comingSoon,
                comingSoonLabel: item.comingSoonLabel,
              })),
            }))}
            beauty={{ href: beautyMagazine.href, label: navText(beautyMagazine.title, locale) }}
            shortcuts={[
              { href: href(locale, "ai"), label: nav.ai[locale] },
              { href: href(locale, "interview"), label: nav.interview[locale] },
              { href: beautyMagazine.href, label: nav.beauty[locale] },
            ]}
            services={[
              { href: href(locale, "#plans"), label: nav.plans[locale] },
              { href: href(locale, "#enterprise"), label: nav.enterprise[locale] },
            ]}
            cta={<AccountLink locale={locale} variant="menu" />}
            footer={<LanguageSwitcher current={locale} label={nav.language[locale]} />}
          />
        </div>
      </Container>
    </header>
  );
}
