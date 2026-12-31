"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, Menu, X } from "lucide-react";

// Next can retain the offset when part of the new route is already visible.
// Reset only for deliberate link navigation, never history or filter changes.
export function NavigationScroll() {
  const pathname = usePathname();
  const pending = useRef<string | null>(null);

  useLayoutEffect(() => {
    function clear() {
      pending.current = null;
    }
    function track(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") ||
          (link.target && link.target !== "_self") || link.origin !== location.origin) return;
      clear();
      if (link.pathname !== location.pathname) {
        pending.current = link.pathname;
      } else if (link.href === location.href) {
        // A repeated destination may not trigger a router update.
        if (link.hash) document.getElementById(link.hash.slice(1))?.scrollIntoView();
        else if (!link.search) window.scrollTo(0, 0);
      }
    }
    document.addEventListener("click", track, true);
    window.addEventListener("popstate", clear);
    return () => {
      document.removeEventListener("click", track, true);
      window.removeEventListener("popstate", clear);
    };
  }, []);

  useLayoutEffect(() => {
    const target = pending.current;
    pending.current = null;
    if (target === pathname && !location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Next can preserve the current scroll offset when a link repeats the same URL.
export function HeaderLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (href === location.pathname + "#top") {
          if (!location.search && location.hash === "#top") event.preventDefault();
          window.scrollTo({ top: 0, behavior: "instant" });
        }
      }}
    />
  );
}

type NavLink = { href: string; label: string };
type MobileItem = {
  key: string;
  href: string | null;
  label: string;
  comingSoon?: boolean;
  comingSoonLabel?: string;
};
type MobileGroup = {
  key: string;
  title: string;
  href: string | null;
  items: MobileItem[];
};
type Props = {
  home: NavLink;
  groups: MobileGroup[];
  beauty: NavLink;
  shortcuts: NavLink[];
  services: NavLink[];
  menuLabel: string;
  closeLabel: string;
  footer?: ReactNode;
  cta?: ReactNode;
};

export function MobileNav({ home, groups, beauty, shortcuts, services, menuLabel, closeLabel, footer, cta }: Props) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(groups[0]?.key ?? null);
  const pathname = usePathname();

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? closeLabel : menuLabel}
        className="inline-flex size-10 items-center justify-center rounded-lg text-vault-900 hover:bg-vault-50"
      >
        {open ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label={menuLabel}
          className="absolute inset-x-0 top-full max-h-[calc(100vh_-_100%)] overflow-y-auto overscroll-y-contain border-b border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-lg supports-[height:100dvh]:max-h-[calc(100dvh_-_100%)]"
        >
          <div className="mx-auto max-w-7xl px-4 py-3">
            <ul className="mb-2 flex flex-wrap gap-2">
              {shortcuts.map((item) => (
                <li key={item.href}>
                  <HeaderLink
                    href={item.href}
                    onClick={close}
                    className="inline-flex rounded-full border border-line bg-vault-50 px-3 py-1.5 text-sm font-bold text-vault-900 hover:bg-vault-100"
                  >
                    {item.label}
                  </HeaderLink>
                </li>
              ))}
            </ul>
            <HeaderLink
              href={home.href}
              onClick={close}
              aria-current={pathname === home.href.replace(/#top$/, "") ? "page" : undefined}
              className="block rounded-lg px-3 py-2.5 font-medium text-vault-900 hover:bg-vault-50 aria-[current=page]:text-molecule-700"
            >
              {home.label}
            </HeaderLink>
            {cta && (
              <div className="my-3 px-3" onClick={close}>
                {cta}
              </div>
            )}
            <ul className="mt-1 space-y-1">
              {groups.map((group) => {
                const panelId = `mobile-group-${group.key}`;
                const isOpen = expanded === group.key;
                return (
                  <li key={group.key} className="rounded-xl border border-line/80">
                    <div className="flex items-stretch">
                      {group.href ? (
                        <HeaderLink
                          href={group.href}
                          onClick={close}
                          className="min-w-0 flex-1 rounded-s-xl px-3 py-2.5 text-sm font-bold text-vault-900 hover:bg-vault-50"
                        >
                          {group.title}
                        </HeaderLink>
                      ) : null}
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setExpanded((current) => (current === group.key ? null : group.key))}
                        className={group.href
                          ? "inline-flex w-11 shrink-0 items-center justify-center rounded-e-xl text-vault-800 hover:bg-vault-50"
                          : "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm font-bold text-vault-900 hover:bg-vault-50"}
                      >
                        <span className={group.href ? "sr-only" : undefined}>{group.title}</span>
                        <ChevronDown className={`size-4 transition ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    </div>
                    {isOpen && (
                      <ul id={panelId} className="border-t border-line/70 px-2 py-1">
                        {group.items.map((item) => (
                          <li key={item.key}>
                            {item.comingSoon || !item.href ? (
                              <span aria-disabled="true" className="block rounded-lg px-3 py-2 text-sm font-medium text-muted">
                                {item.label}
                                {item.comingSoonLabel && (
                                  <span className="ms-2 text-xs font-semibold">{item.comingSoonLabel}</span>
                                )}
                              </span>
                            ) : (
                              <HeaderLink
                                href={item.href}
                                onClick={close}
                                aria-current={pathname === item.href ? "page" : undefined}
                                className="block rounded-lg px-3 py-2 text-sm font-medium text-vault-900 hover:bg-vault-50 aria-[current=page]:text-molecule-700"
                              >
                                {item.label}
                              </HeaderLink>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
            <HeaderLink
              href={beauty.href}
              onClick={close}
              className="mt-3 block rounded-xl bg-[#f8ede7] px-3 py-2.5 font-bold text-[#84203b]"
            >
              {beauty.label}
            </HeaderLink>
            <ul className="mt-2">
              {services.map((item) => (
                <li key={item.href}>
                  <HeaderLink
                    href={item.href}
                    onClick={close}
                    className="block rounded-lg px-3 py-2.5 font-medium text-vault-900 hover:bg-vault-50"
                  >
                    {item.label}
                  </HeaderLink>
                </li>
              ))}
            </ul>
          </div>
          {footer && <div className="mx-auto max-w-7xl px-7 pb-5">{footer}</div>}
        </nav>
      )}
    </div>
  );
}
