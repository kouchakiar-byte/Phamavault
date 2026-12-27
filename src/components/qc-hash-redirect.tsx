"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { qcLegacyHash } from "@/content/qc-hub";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/paths";

/** Sends old `/qc#section` bookmarks to the matching `/qc/[slug]#section` page. */
export function QcHashRedirect({ locale }: { locale: Locale }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    const slug = qcLegacyHash[id];
    if (slug) router.replace(`${href(locale, `qc/${slug}`)}#${id}`);
  }, [locale, router]);
  return null;
}
