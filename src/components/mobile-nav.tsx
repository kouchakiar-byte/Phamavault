"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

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

/** `accent`: shown as a gold pill so it stands out in the list. */
type Item = { href: string; label: string; accent?: boolean };
type Props = {
  items: Item[];
  menuLabel: string;
  closeLabel: string;
  footer?: ReactNode;
  /** A prominent link (sign in / sign up) placed after the first `ctaAfter` items. */
  cta?: ReactNode;
  ctaAfter?: number;
};

export function MobileNav({ items, menuLabel, closeLabel, footer, cta, ctaAfter = items.length }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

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
          <ul className="mx-auto max-w-7xl px-4 py-3">
            {items.map((item, i) => (
              <li key={item.href}>
                {cta && i === ctaAfter && (
                  <div className="my-3 px-3" onClick={() => setOpen(false)}>
                    {cta}
                  </div>
                )}
                <HeaderLink
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href.replace(/#top$/, "") ? "page" : undefined}
                  className={
                    item.accent
                      ? "my-1 block rounded-xl border border-capsule-400/60 bg-capsule-50 px-3 py-2.5 font-bold text-capsule-700 hover:bg-capsule-100"
                      : "block rounded-lg px-3 py-2.5 font-medium text-vault-900 hover:bg-vault-50 aria-[current=page]:text-molecule-700"
                  }
                >
                  {item.label}
                </HeaderLink>
              </li>
            ))}
          </ul>
          {footer && <div className="mx-auto max-w-7xl px-7 pb-5">{footer}</div>}
        </nav>
      )}
    </div>
  );
}
