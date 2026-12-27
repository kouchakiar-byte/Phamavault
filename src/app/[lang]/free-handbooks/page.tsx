import bannerPhoto from "../../../../public/pv-free-handbooks.webp";
import { HeaderPhoto } from "@/components/page-header";
import Image from "next/image";
import { BellRing, ShieldAlert, Sparkles } from "lucide-react";
import { FeaturedHandbookGrid, HandbookDownload, handbookArchive } from "@/components/free-handbook-feature";
import { ArchiveList } from "@/components/handbook-archive";
import { BackLink, BiTitle, Container, MoleculePattern } from "@/components/ui";
import { featuredHandbooks, freeHandbookCopy as t } from "@/content/free-handbooks";
import { copy } from "@/content/site";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(t.pageTitle, t.lead, "free-handbooks");

export default async function FreeHandbooksPage() {
  const locale = await getLocale();
  const archive = handbookArchive(locale);
  const num = (n: number) => n.toLocaleString(locale === "fa" ? "fa-IR-u-nu-latn" : "en-US");

  return (
    <>
      <section className="relative isolate overflow-hidden bg-vault-900 text-white">
        <HeaderPhoto photo={bannerPhoto} />
        <MoleculePattern className="text-white/[0.05]" />
        <div className="absolute -top-32 end-[-8%] -z-10 size-[28rem] rounded-full bg-capsule-500/15 blur-3xl" />
        <Container className="py-14 lg:py-18">
          <BackLink href={href(locale)} tone="light">
            {copy.nav.home[locale]}
          </BackLink>
          <div className="mt-6 max-w-3xl lg:w-1/2 lg:pe-8">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-capsule-400">
              <Sparkles className="size-4" aria-hidden="true" />
              {t.eyebrow[locale]}
            </p>
            <BiTitle
              as="h1"
              text={t.pageTitle}
              locale={locale}
              className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl"
              primaryClassName="pv-gold-text font-extrabold leading-snug"
              secondaryClassName="text-vault-100"
            />
            <p className="mt-5 text-lg leading-relaxed text-vault-100/80">{t.lead[locale]}</p>
          </div>
        </Container>
      </section>

      <Container className="py-14 lg:py-18">
        <p className="mb-5 text-sm font-bold tracking-wide text-molecule-700">{t.thisWeek[locale]}</p>
        <FeaturedHandbookGrid locale={locale} />

        <div className={`mt-14 grid gap-12 ${featuredHandbooks.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {featuredHandbooks.map((handbook) => (
            <section key={handbook.slug}>
              <h2 className="text-2xl font-extrabold text-vault-900">{isolateLatin(handbook.title[locale])}</h2>
              <p className="mt-2 text-sm font-bold text-molecule-700">{t.contents[locale]}</p>
              <ol className="mt-4 grid gap-3">
                {handbook.chapters.map((c, i) => (
                  <li key={c.en} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm shadow-vault-900/5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-vault-900 text-sm font-extrabold text-capsule-400">
                      {num(i + 1)}
                    </span>
                    <span className="text-sm font-bold leading-relaxed text-vault-900">{isolateLatin(c[locale]).replace(/(USP|ICH|Ph\. Eur\.)\s*<[^>]+>/g, (m) => `\u2066${m}\u2069`)}</span>
                  </li>
                ))}
              </ol>
              <h3 className="mt-8 text-lg font-extrabold text-vault-900">{t.preview[locale]}</h3>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {handbook.samples.map((img, i) => (
                  <div key={img.src} className="overflow-hidden rounded-lg shadow-lg shadow-vault-900/15 ring-1 ring-line">
                    <Image src={img} alt={`${t.sampleAlt[locale]} ${num(i + 1)}`} sizes="(min-width: 1024px) 180px, 30vw" placeholder="blur" className="pointer-events-none h-auto w-full select-none" draggable={false} />
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <HandbookDownload handbook={handbook} locale={locale} />
              </div>
            </section>
          ))}
        </div>

        {archive.items.length > 0 && (
          <section id="archive" className="mt-14 scroll-mt-24">
            <h2 className="text-2xl font-extrabold text-vault-900">{t.archiveTitle[locale]}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{t.archiveLead[locale]}</p>
            <div className="mt-6">
              <ArchiveList items={archive.items} labels={archive.labels} links={archive.links} />
            </div>
          </section>
        )}

        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          <aside className="rounded-3xl border border-capsule-400/60 bg-capsule-50 p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-capsule-700">
              <ShieldAlert className="size-5" aria-hidden="true" />
              {t.rightsTitle[locale]}
            </h2>
            <p className="mt-3 leading-relaxed text-vault-900">{t.rights[locale]}</p>
          </aside>
          <aside className="rounded-3xl border border-molecule-400/40 bg-molecule-50 p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-molecule-700">
              <BellRing className="size-5" aria-hidden="true" />
              {t.next[locale]}
            </h2>
            <p className="mt-3 leading-relaxed text-vault-900">{t.nextText[locale]}</p>
          </aside>
        </div>
      </Container>
    </>
  );
}
