import { AmarnamehDashboard } from "@/components/bd/amarnameh-dashboard";
import { Container, MoleculePattern } from "@/components/ui";
import { amarnamehPage } from "@/content/amarnameh";
import catalog from "@/data/amarnameh/catalog.json";
import { getLocale } from "@/i18n/locale";
import { isolateLatin } from "@/lib/bidi";
import { pageMetadata } from "@/lib/metadata";

export const generateMetadata = () => pageMetadata(amarnamehPage.title, amarnamehPage.lead, "bd");

export default async function BdDashboardPage() {
  const locale = await getLocale();
  const t = (text: { en: string; fa: string }) => (locale === "fa" ? isolateLatin(text.fa) : text.en);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-vault-900 text-white">
        <MoleculePattern className="text-white/[0.05]" />
        <div className="absolute -top-32 end-[-8%] -z-10 size-[28rem] rounded-full bg-molecule-500/15 blur-3xl" />
        <Container className="py-14 lg:py-16">
          <p className="text-sm font-semibold text-molecule-400">{locale === "fa" ? "تحلیل بازار دارویی ایران (BD)" : "Iran pharmaceutical market (BD)"}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-capsule-400 sm:text-5xl">{t(amarnamehPage.title)}</h1>
            <span className="rounded-full border border-capsule-400/50 px-3 py-1 text-xs font-semibold text-capsule-400">{t(amarnamehPage.preview)}</span>
          </div>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-vault-100/80">{t(amarnamehPage.lead)}</p>
          <p className="mt-4 text-sm text-vault-100/70">{t(amarnamehPage.source)} · {t(amarnamehPage.sourceYear)}</p>
        </Container>
      </section>
      <Container className="py-10">
        <AmarnamehDashboard locale={locale} catalog={catalog} />
      </Container>
    </>
  );
}
