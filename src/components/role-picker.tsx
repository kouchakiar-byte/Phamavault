"use client";

import { useState } from "react";
import Link from "next/link";
import { homeRoleCopy, homeRoles } from "@/content/home-roles";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/paths";

export function RolePicker({ locale, className = "" }: { locale: Locale; className?: string }) {
  const [role, setRole] = useState(homeRoles[0].key);
  const current = homeRoles.find((r) => r.key === role) ?? homeRoles[0];
  return (
    <section id="role" className={`scroll-mt-20 border-b border-line bg-white py-12 lg:py-16 ${className}`}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-vault-900 sm:text-3xl">{homeRoleCopy.title[locale]}</h2>
        <p className="mt-2 max-w-2xl text-muted">{homeRoleCopy.lead[locale]}</p>
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={homeRoleCopy.title[locale]}>
          {homeRoles.map((r) => (
            <button
              key={r.key}
              type="button"
              role="tab"
              aria-selected={role === r.key}
              onClick={() => setRole(r.key)}
              className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-bold text-vault-900 transition hover:border-molecule-500 aria-selected:border-molecule-600 aria-selected:bg-molecule-600 aria-selected:text-white"
            >
              {r.title[locale]}
            </button>
          ))}
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {current.links.map((link) => (
            <li key={link.href}>
              <Link
                href={href(locale, link.href)}
                className="flex h-full flex-col rounded-card border border-line bg-paper p-5 transition hover:border-capsule-400 hover:bg-capsule-50"
              >
                <span className="font-bold text-vault-900">{link.title[locale]}</span>
                <span className="mt-2 text-sm leading-relaxed text-muted">{link.text[locale]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
