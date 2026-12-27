import Link from "next/link";
import { Bullets, Cards, DataTable, SubTitle } from "@/components/quality-blocks";
import type { LinkItem, Section } from "@/content/regulatory";
import type { Locale } from "@/i18n/config";
import { isolateLatin } from "@/lib/bidi";
import { href } from "@/lib/paths";

function isolateBi<T>(value: T): T {
  if (Array.isArray(value)) return value.map(isolateBi) as T;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (typeof o.en === "string" && typeof o.fa === "string") return { ...o, fa: isolateLatin(o.fa) } as T;
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, isolateBi(v)])) as T;
  }
  return value;
}

export function RegulatorySections({ sections, locale }: { sections: Section[]; locale: Locale }) {
  return (
    <>
      {sections.map((raw) => {
        const s = isolateBi(raw);
        return (
          <section key={s.id}>
            <SubTitle id={s.id} text={s.title} locale={locale} lead={s.lead} />
            {s.cards && <Cards items={s.cards} locale={locale} />}
            {s.table && (
              <div className={s.cards ? "mt-4" : undefined}>
                <DataTable cols={s.table.cols} rows={s.table.rows} locale={locale} />
              </div>
            )}
            {s.bullets && (
              <div className={s.cards || s.table ? "mt-4" : undefined}>
                <Bullets items={s.bullets} locale={locale} />
              </div>
            )}
            {s.links && <LinkRow items={s.links} locale={locale} />}
          </section>
        );
      })}
    </>
  );
}

export function LinkRow({ items, locale }: { items: LinkItem[]; locale: Locale }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {items.map((item) => {
        const label = locale === "fa" ? isolateLatin(item.label.fa) : item.label.en;
        const className = "rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-vault-900 hover:border-molecule-400 hover:text-molecule-700";
        return (
          <li key={item.href}>
            {item.external ? (
              <a href={item.href} className={className} target="_blank" rel="noreferrer">
                {label}
              </a>
            ) : (
              <Link href={href(locale, item.href)} className={className}>
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
