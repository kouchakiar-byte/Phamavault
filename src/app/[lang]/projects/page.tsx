import { Suspense } from "react";
import { connection } from "next/server";
import { Workspace } from "@/components/pm/workspace";
import { sectionAccess } from "@/components/section-gate";
import { pages } from "@/content/pages";
import { getLocale } from "@/i18n/locale";
import { getUser } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { pageMetadata } from "@/lib/metadata";
import { sectionMayWrite } from "@/lib/pm/access";
import { sampleProjects } from "@/lib/pm/sample";
import { listProjects, teamOptions } from "@/lib/pm/store";
import { href } from "@/lib/paths";

const page = pages.projects;

export const generateMetadata = () => pageMetadata(page.title, page.lead, "projects");

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh] bg-[#07111f]" aria-busy="true" />}>
      <ProjectsBody />
    </Suspense>
  );
}

async function ProjectsBody() {
  await connection();
  const locale = await getLocale();
  const today = new Date().toISOString().slice(0, 10);
  const user = await getUser().catch(() => null);
  const access = await sectionAccess("projects", { meter: false });
  const mayWrite = Boolean(user) && sectionMayWrite(access.kind) && databaseConfigured();
  let initial = sampleProjects(today, locale);
  let teams: { id: string; label: string }[] = [];
  let persist = false;
  if (user && mayWrite) {
    try {
      initial = await listProjects({ id: user.id, mobile: user.mobile, name: user.name });
      teams = await teamOptions(user.mobile);
      persist = true;
    } catch {
      initial = sampleProjects(today, locale);
      persist = false;
    }
  }
  const next = href(locale, "projects");
  return (
    <Workspace
      locale={locale}
      today={today}
      persist={persist}
      signedIn={Boolean(user)}
      initial={initial}
      teams={teams.map((t) => ({ id: t.id, label: t.label }))}
      loginHref={`${href(locale, "account/login")}?next=${encodeURIComponent(next)}`}
      registerHref={`${href(locale, "account/register")}?next=${encodeURIComponent(next)}`}
      buyHref={`${href(locale, "account/buy")}?plan=team`}
    />
  );
}
