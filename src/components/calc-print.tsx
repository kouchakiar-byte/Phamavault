"use client";

import { Printer } from "lucide-react";
import { bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";

const copy = {
  print: bi("Print / PDF report", "خروجی PDF / چاپ گزارش"),
};

/** Collects the visible calculator fields and opens the browser print dialog. */
export function CalcPrintButton({ locale, panelId }: { locale: Locale; panelId: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        const panel = document.getElementById(panelId);
        const stamp = panel?.querySelector("[data-print-stamp]");
        if (stamp) stamp.textContent = new Date().toLocaleString(locale === "fa" ? "fa-IR-u-nu-latn" : "en-GB");
        window.print();
      }}
      className="no-print inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-vault-900 transition hover:border-molecule-500 hover:text-molecule-700"
    >
      <Printer className="size-4" aria-hidden="true" />
      {copy.print[locale]}
    </button>
  );
}
