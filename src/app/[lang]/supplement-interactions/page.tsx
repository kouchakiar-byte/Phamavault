import Link from "next/link";
import { SimpleHeader } from "@/components/simple-header";
import { Container } from "@/components/ui";
import { ingredientPagesCopy as t } from "@/content/ingredient-pages";
import { copy } from "@/content/site";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { ingredientPages } from "@/lib/ingredient-pages";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(t.title, t.lead, t.path);

export default async function SupplementInteractionsIndex() {
  const locale = await getLocale();
  const pages = [...ingredientPages].sort((a, b) => a.ingredient[locale].localeCompare(b.ingredient[locale], locale));
  return (
    <>
      <SimpleHeader locale={locale} title={t.title} lead={t.lead} back={{ href: href(locale), label: copy.nav.home }} />
      <Container className="space-y-8 py-12">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p) => (
            <li key={p.slug}>
              <Link href={href(locale, `${t.path}/${p.slug}`)} className="block h-full rounded-card border border-line bg-white p-4 transition hover:border-molecule-500 hover:shadow-sm">
                <span className="block font-bold text-vault-900">{isolateLatin(p.ingredient[locale])}</span>
                <span className="mt-1 block text-sm text-muted">{(p.findings.length === 1 ? t.countOne : t.count)[locale].replace("{n}", String(p.findings.length))}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-muted">{t.note[locale]}</p>
      </Container>
    </>
  );
}
