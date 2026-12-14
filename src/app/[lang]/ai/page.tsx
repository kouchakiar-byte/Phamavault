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
  const user = await getUser();
  const status = publicAiStatus();
  const here = href(locale, "ai");
  return (
    <>
      <section className="relative isolate overflow-hidden bg-vault-900 text-white">
        <MoleculePattern className="text-white/[0.05]" />
        <div className="absolute -top-32 end-[-8%] -z-10 size-[28rem] rounded-full bg-molecule-500/15 blur-3xl" />
        <Container className="py-12 lg:py-14">
          <BackLink href={href(locale)} tone="light">
            {copy.nav.home[locale]}
          </BackLink>
          <div className="mt-6 max-w-3xl">
            <Eyebrow inverted>
              <span dir="ltr">{aiCopy.eyebrow[locale]}</span>
            </Eyebrow>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              <span dir="ltr" className="inline-block">
                <BrandName plate /> AI
              </span>
            </h1>
            <p className="mt-4 text-sm leading-8 text-vault-100/85 sm:text-base">{aiCopy.lead[locale]}</p>
            <ul className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {aiCopy.models.map((item) => (
                <li key={item.en} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-vault-100">
                  {item[locale]}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>
      <Container className="py-8 sm:py-10">
        <AiChat
          locale={locale}
          configured={status.configured}
          requireAccount={status.requireAccount}
          signedIn={user != null}
          loginHref={`${href(locale, "account/login")}?next=${encodeURIComponent(here)}`}
        />
      </Container>
    </>
  );
}
