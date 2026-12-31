import type { Metadata } from "next";
import { locales } from "@/i18n/config";
import type { Bi } from "@/i18n/bi";
import { getLocale } from "@/i18n/locale";
import { href } from "./paths";

/** hreflang alternates for a path, with Persian as the default for other languages. */
export function languageAlternates(path: string): Record<string, string> {
  return { ...Object.fromEntries(locales.map((l) => [l, href(l, path)])), "x-default": href("fa", path) };
}

/**
 * <title>, description, hreflang alternates and share preview for a page. The title is in
 * the page's own language only: search results cut a title after about 60 characters.
 * `persianOnly`: the body is the same Persian text in both languages, so the
 * Persian address is the canonical one and there is no English alternate.
 */
export async function pageMetadata(title: Bi, description: Bi, path: string, persianOnly = false): Promise<Metadata> {
  const locale = await getLocale();
  const t = title[locale];
  return {
    title: t,
    description: description[locale],
    alternates: persianOnly
      ? { canonical: href("fa", path) }
      : { canonical: href(locale, path), languages: languageAlternates(path) },
    // Child openGraph replaces the layout's, so the shared fields are repeated here.
    openGraph: {
      siteName: "PharmaVault",
      title: t,
      description: description[locale],
      url: href(locale, path),
      locale: locale === "fa" ? "fa_IR" : "en_US",
      type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
  };
}
