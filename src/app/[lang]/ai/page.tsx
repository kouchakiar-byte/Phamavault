import bannerPhoto from "../../../../public/pv-ai.webp";
import { HeaderPhoto } from "@/components/page-header";
import { Suspense } from "react";
import { headers } from "next/headers";
import { AiChat } from "@/components/ai-chat";
import { BrandName } from "@/components/brand";
import { BackLink, Container, Eyebrow, MoleculePattern } from "@/components/ui";
import { aiCopy } from "@/content/ai";
import { copy } from "@/content/site";
import { getLocale } from "@/i18n/locale";
import { getUser } from "@/lib/auth";
import { publicAiStatus } from "@/lib/ai/config";
import { pageMetadata } from "@/lib/metadata";
import { href } from "@/lib/paths";

export const generateMetadata = () => pageMetadata(aiCopy.title, aiCopy.description, "ai");

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
      <AiScreen />
    </Suspense>
  );
}

async function AiScreen() {
  // Read the request before the configuration, so the configured flag is not frozen at build time.
  await headers();
  const locale = await getLocale();
  const upgrading = process.env.PV_AI_MAINTENANCE !== "off";
  const user = upgrading ? null : await getUser();
  const status = upgrading ? null : publicAiStatus();
  const here = href(locale, "ai");
  return (
    <>
      <section className="relative isolate overflow-hidden bg-vault-900 text-white">
        <HeaderPhoto photo={bannerPhoto} />
        <MoleculePattern className="text-white/[0.05]" />
        <div className="absolute -top-32 end-[-8%] -z-10 size-[28rem] rounded-full bg-molecule-500/15 blur-3xl" />
        <Container className="py-12 lg:py-14">
          <BackLink href={href(locale)} tone="light">
            {copy.nav.home[locale]}
          </BackLink>
          <div className="mt-6 max-w-3xl lg:w-1/2 lg:pe-8">
            <Eyebrow inverted>
              <span dir="ltr">{aiCopy.eyebrow[locale]}</span>
            </Eyebrow>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              <span dir="ltr" className="inline-block">
                <BrandName plate /> AI
              </span>
            </h1>
            <p className="mt-4 text-sm leading-8 text-vault-100/85 sm:text-base">{upgrading ? (locale === "fa" ? "دسترسی به گفت‌وگو در زمان ارتقا موقتاً متوقف شده است." : "Chat is temporarily unavailable during this upgrade.") : aiCopy.lead[locale]}</p>
          </div>
        </Container>
      </section>
      <Container className="py-8 sm:py-10">
        {status === null ? (
          <div className="rounded-2xl border border-molecule-500/30 bg-molecule-500/5 px-6 py-10 text-center">
            <h2 className="text-2xl font-extrabold text-vault-900">
              {locale === "fa" ? "در حال ارتقا" : "Upgrade in progress"}
            </h2>
          </div>
        ) : (
          <AiChat
            locale={locale}
            configured={status.configured}
            requireAccount={status.requireAccount}
            signedIn={user != null}
            loginHref={`${href(locale, "account/login")}?next=${encodeURIComponent(here)}`}
          />
        )}
      </Container>
    </>
  );
}
