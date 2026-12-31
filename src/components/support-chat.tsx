"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, X } from "lucide-react";
import { supportCopy as t } from "@/content/support";
import type { Locale } from "@/i18n/config";
import { showMixed } from "@/lib/bidi";
import { detectQuestionLanguage } from "@/lib/ai/language";
import { href } from "@/lib/paths";

/** Keep a site path such as /fa/account/forgot in one left-to-right run. */
function showSupport(text: string, lang: Locale): string {
  if (lang !== "fa") return text;
  const paths: string[] = [];
  const marked = text.replace(/\/[A-Za-z0-9][A-Za-z0-9_./?#=&%-]*/g, (path) => {
    paths.push(path);
    return `PATHTOKEN${paths.length - 1}X`;
  });
  let out = showMixed(marked);
  paths.forEach((path, i) => {
    const token = `PATHTOKEN${i}X`;
    out = out.replace(`\u2066${token}\u2069`, `\u2066${path}\u2069`).replace(token, `\u2066${path}\u2069`);
  });
  return out;
}

type Contact = { page: string; email: string; phones: string[]; hours: string; address: string | null };
type Turn = { id: string; role: "user" | "assistant"; content: string; language?: Locale; medical?: boolean };
type Reply =
  | { ok: true; answer: string; language: Locale; medical?: boolean; human?: boolean; contact: Contact }
  | { ok: false; code: string; message: string; language?: Locale; contact?: Contact };

function bannerOffset(): number {
  if (typeof document === "undefined") return 0;
  const nodes = document.querySelectorAll("[data-pv-install], [data-pv-guest-bar]");
  let extra = 0;
  nodes.forEach((node) => {
    const box = node.getBoundingClientRect();
    if (box.height > 0) extra = Math.max(extra, Math.ceil(window.innerHeight - box.top) + 8);
  });
  return extra;
}

export function SupportChat({ locale }: { locale: Locale }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [contact, setContact] = useState<Contact | null>(null);
  const [lift, setLift] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const update = () => setLift(bannerOffset());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns, busy, open]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const language = detectQuestionLanguage(text, locale);
    const userTurn: Turn = { id: `u-${Date.now()}`, role: "user", content: text, language };
    const history = [...turns, userTurn];
    setTurns(history);
    setDraft("");
    setBusy(true);
    try {
      const response = await fetch("/api/ai/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          messages: history.map((turn) => ({ role: turn.role, content: turn.content })),
        }),
      });
      const data = (await response.json()) as Reply;
      if (data.contact) setContact(data.contact);
      const answer = data.ok ? data.answer : data.message;
      const answerLang = data.language ?? language;
      setTurns((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: "assistant", content: answer, language: answerLang, medical: data.ok ? data.medical : false },
      ]);
    } catch {
      setTurns((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: "assistant", content: t.upstream[locale], language: locale },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const bottom = `calc(${lift}px + 1rem)`;

  return (
    <div className="pointer-events-none fixed z-[41] end-4" style={{ bottom }} data-pv-support>
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {open && (
          <section
            id={panelId}
            role="dialog"
            aria-modal="false"
            aria-labelledby={`${panelId}-title`}
            className="flex h-[min(32rem,70vh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-vault-950/25"
          >
            <header className="flex items-start gap-3 bg-vault-900 px-4 py-3 text-white">
              <div className="min-w-0 flex-1">
                <h2 id={`${panelId}-title`} className="text-sm font-extrabold">
                  {locale === "fa" ? showMixed(t.title.fa) : t.title.en}
                </h2>
                <p className="mt-0.5 text-xs text-vault-100/75">{locale === "fa" ? showMixed(t.subtitle.fa) : t.subtitle.en}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={t.close[locale]} className="rounded-lg p-1 text-vault-100/70 hover:bg-white/10 hover:text-white">
                <X className="size-4" aria-hidden="true" />
              </button>
            </header>
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-paper px-3 py-3">
              {turns.length === 0 && <p className="text-xs leading-6 text-muted">{locale === "fa" ? showMixed(t.empty[locale]) : t.empty[locale]}</p>}
              {turns.map((turn) => {
                const mine = turn.role === "user";
                const lang = turn.language ?? locale;
                return (
                  <div key={turn.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <p
                      dir={lang === "fa" ? "rtl" : "ltr"}
                      className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-7 ${mine ? "bg-molecule-700 text-white" : "border border-line bg-white text-ink"}`}
                    >
                      {showSupport(turn.content, lang)}
                    </p>
                  </div>
                );
              })}
              {busy && <p className="text-xs text-muted">{t.sending[locale]}</p>}
              {turns.some((turn) => turn.medical) && (
                <p className="flex flex-wrap gap-2 text-xs">
                  <Link href={href(locale, "ai")} className="font-semibold text-molecule-700 hover:underline">
                    {t.medicalAi[locale]}
                  </Link>
                  <Link href={href(locale, "pharmacy")} className="font-semibold text-molecule-700 hover:underline">
                    {t.medicalPharmacy[locale]}
                  </Link>
                </p>
              )}
            </div>
            <div className="border-t border-line bg-white p-3">
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
              >
                <label className="sr-only" htmlFor={`${panelId}-input`}>
                  {t.placeholder[locale]}
                </label>
                <textarea
                  id={`${panelId}-input`}
                  ref={inputRef}
                  rows={2}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={t.placeholder[locale]}
                  className="min-h-[2.75rem] flex-1 resize-none rounded-xl border border-line bg-paper px-3 py-2 text-sm leading-6 outline-none focus:border-molecule-500"
                />
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-molecule-700 text-white disabled:opacity-40"
                  aria-label={t.send[locale]}
                >
                  <Send className="size-4" aria-hidden="true" />
                </button>
              </form>
              <ContactStrip locale={locale} contact={contact} />
            </div>
          </section>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-2 rounded-full bg-vault-900 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-vault-950/30 hover:bg-vault-800"
        >
          {open ? <X className="size-4" aria-hidden="true" /> : <MessageCircle className="size-4" aria-hidden="true" />}
          {t.button[locale]}
        </button>
      </div>
    </div>
  );
}

function ContactStrip({ locale, contact }: { locale: Locale; contact: Contact | null }) {
  const page = contact?.page ?? href(locale, "contact");
  const email = contact?.email;
  const phones = contact?.phones ?? [];
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-5 text-muted">
      <span className="font-semibold text-vault-900">{t.contactLead[locale]}</span>
      <Link href={page} className="text-molecule-700 hover:underline">
        {t.contactPage[locale]}
      </Link>
      {email ? (
        <a href={`mailto:${email}`} dir="ltr" className="hover:text-molecule-700">
          {email}
        </a>
      ) : null}
      {phones.map((phone) => (
        <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="hover:text-molecule-700">
          {phone}
        </a>
      ))}
    </p>
  );
}
