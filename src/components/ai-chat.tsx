"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Paperclip, Send, Sparkles, X } from "lucide-react";
import { aiCopy } from "@/content/ai";
import type { Locale } from "@/i18n/config";
import { showMixed } from "@/lib/bidi";
import type { Slot } from "@/lib/ai/types";

type Source = { title: string; href: string };
type Turn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  slot?: Slot;
  fallback?: boolean;
  sources?: Source[];
  notice?: boolean;
  login?: boolean;
  guard?: boolean;
};
type ApiReply =
  | { ok: true; answer: string; slot: Slot; fallback: boolean; sources: Source[]; remainingRequests: number }
  | { ok: false; code: string; message: string };

const SLOT_LABEL: Record<Slot, string> = {
  model1: "PharmaVault Model 1",
  model2: "PharmaVault Model 2",
  model3: "PharmaVault Model 3",
};

const ACCEPT = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 4 * 1024 * 1024;

function renderInline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={`${key}-${i}`} dir="ltr" className="rounded bg-vault-50 px-1 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={`${key}-${i}`}>{part}</span>;
  });
}

function renderAnswer(raw: string) {
  const text = showMixed(raw);
  return text.split(/\n{2,}/).map((block, i) => {
    const lines = block.split("\n");
    const items = lines.map((line) => line.trim()).filter(Boolean);
    if (items.length > 0 && items.every((line) => /^[-•]\s+/.test(line))) {
      return (
        <ul key={i} className="my-2 list-disc space-y-1 ps-5">
          {items.map((line, j) => (
            <li key={j}>{renderInline(line.replace(/^[-•]\s+/, ""), `${i}-${j}`)}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} className="my-2 whitespace-pre-wrap">
        {lines.map((line, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {renderInline(line, `${i}-${j}`)}
          </span>
        ))}
      </p>
    );
  });
}

async function toAttachment(file: File): Promise<{ name: string; mime: string; data: string }> {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      resolve(value.slice(value.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return { name: file.name, mime: file.type || "application/octet-stream", data };
}

export function AiChat({
  locale,
  configured,
  requireAccount,
  signedIn,
  loginHref,
}: {
  locale: Locale;
  configured: boolean;
  requireAccount: boolean;
  signedIn: boolean;
  loginHref: string;
}) {
  const t = aiCopy;
  const fileId = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [pending, setPending] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [fileError, setFileError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  const scrollDown = () => {
    requestAnimationFrame(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  const push = (turn: Turn) => {
    setTurns((current) => [...current, turn]);
    scrollDown();
  };

  const onFiles = (list: FileList | null) => {
    setFileError("");
    if (!list?.length) return;
    const next = [...files];
    for (const file of list) {
      if (next.length >= 2) {
        setFileError(t.badFile[locale]);
        break;
      }
      const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
      if (!ACCEPT.includes(mime) || file.size <= 0 || file.size > MAX_BYTES) {
        setFileError(t.badFile[locale]);
        continue;
      }
      next.push(file);
    }
    setFiles(next);
  };

  const send = async (value: string) => {
    const question = value.trim();
    if (pending) return;
    if (!question && files.length === 0) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.empty[locale], notice: true });
      return;
    }
    const userTurn: Turn = { id: crypto.randomUUID(), role: "user", content: question || files.map((file) => file.name).join("، ") };
    const history = [...turns.filter((turn) => !turn.notice), userTurn].map((turn) => ({ role: turn.role, content: turn.content }));
    setTurns((current) => [...current, userTurn]);
    setText("");
    const sending = files;
    setFiles([]);
    scrollDown();
    if (!configured) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.unconfigured[locale], notice: true });
      return;
    }
    if (requireAccount && !signedIn) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.auth[locale], notice: true, login: true });
      return;
    }
    setPending(true);
    try {
      const attachments = await Promise.all(sending.map(toAttachment));
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, messages: history, attachments }),
      });
      const data = (await res.json()) as ApiReply;
      if (data.ok) {
        setLeft(data.remainingRequests);
        push({
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          slot: data.slot,
          fallback: data.fallback,
          sources: data.sources,
        });
      } else {
        push({
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.message || t.upstream[locale],
          notice: true,
          login: data.code === "auth",
          guard: data.code === "guard",
        });
      }
    } catch {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.network[locale], notice: true });
    } finally {
      setPending(false);
      scrollDown();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl border border-capsule-400/60 bg-capsule-50 px-4 py-3 text-sm leading-7 text-vault-900">{t.disclaimer[locale]}</p>
      {!configured && <p className="rounded-xl border border-line bg-white px-4 py-3 text-sm leading-7 text-vault-900">{t.unconfigured[locale]}</p>}
      <div className="flex min-h-[32rem] flex-col overflow-hidden rounded-card border border-line bg-white shadow-sm" data-copy-ok>
        <div ref={listRef} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
          {turns.length === 0 && (
            <div>
              <p className="text-sm font-bold text-vault-900">{t.examplesTitle[locale]}</p>
              <ul className="mt-3 space-y-2">
                {t.examples.map((example) => (
                  <li key={example.en}>
                    <button
                      type="button"
                      disabled={!configured || pending}
                      onClick={() => {
                        setText(example[locale]);
                        boxRef.current?.focus();
                      }}
                      className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-start text-sm leading-7 text-vault-900 transition hover:border-molecule-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {example[locale]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {turns.map((turn) => (
            <article key={turn.id} className={turn.role === "user" ? "max-w-[42rem] self-start" : "max-w-[42rem] self-end"} dir="auto">
              <p className="mb-1 text-xs font-bold text-muted">
                {turn.role === "user" ? (
                  t.you[locale]
                ) : (
                  <span dir="ltr">{turn.slot ? SLOT_LABEL[turn.slot] : turn.guard || turn.login ? t.guardLabel.en : t.nav.en}</span>
                )}
              </p>
              <div className={turn.role === "user" ? "rounded-2xl rounded-ss-md bg-molecule-700 px-4 py-3 text-sm leading-7 text-white" : "rounded-2xl rounded-se-md border border-line bg-paper px-4 py-3 text-sm leading-7 text-ink"}>
                {turn.role === "user" ? showMixed(turn.content) : renderAnswer(turn.content)}
                {turn.login && (
                  <Link href={loginHref} className="mt-3 inline-flex rounded-full bg-molecule-700 px-4 py-2 text-sm font-bold text-white hover:bg-molecule-800">
                    {t.signIn[locale]}
                  </Link>
                )}
              </div>
              {turn.fallback && <p className="mt-1 text-xs text-muted">{t.fallback[locale]}</p>}
              {turn.sources && turn.sources.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-bold text-muted">{t.sources[locale]}</p>
                  <ul className="mt-1 space-y-1">
                    {turn.sources.map((source) => (
                      <li key={source.href}>
                        <Link href={source.href} className="text-sm font-semibold text-molecule-700 hover:underline">
                          {showMixed(source.title)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
          {pending && <p className="self-end text-sm text-muted">{t.sending[locale]}</p>}
        </div>
        <form
          className="border-t border-line bg-white p-3 sm:p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send(text);
          }}
        >
          {files.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-2">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`} className="inline-flex items-center gap-2 rounded-full bg-vault-50 px-3 py-1 text-xs text-vault-900">
                  <span dir="auto">{file.name}</span>
                  <button type="button" className="text-muted hover:text-vault-900" aria-label={t.removeFile[locale]} onClick={() => setFiles(files.filter((_, i) => i !== index))}>
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {fileError && <p className="mb-2 text-sm text-warn">{fileError}</p>}
          <div className="flex items-end gap-2">
            <label htmlFor={fileId} className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-vault-800 hover:border-molecule-500 hover:text-molecule-700 ${!configured || pending ? "pointer-events-none opacity-50" : ""}`}>
              <Paperclip className="size-5" aria-hidden="true" />
              <span className="sr-only">{t.attach[locale]}</span>
              <input
                id={fileId}
                type="file"
                accept={ACCEPT.join(",")}
                multiple
                className="sr-only"
                disabled={!configured || pending}
                onChange={(event) => {
                  onFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <textarea
              ref={boxRef}
              value={text}
              rows={3}
              disabled={!configured || pending}
              placeholder={t.placeholder[locale]}
              aria-label={t.placeholder[locale]}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(text);
                }
              }}
              className="min-h-11 flex-1 resize-y rounded-2xl border border-line bg-paper px-4 py-2 text-sm leading-7 outline-none focus:border-molecule-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!configured || pending}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-molecule-700 text-white hover:bg-molecule-800 disabled:opacity-50"
              aria-label={t.send[locale]}
            >
              <Send className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{left != null ? t.remaining[locale].replace("{n}", String(left)) : ""}</span>
            {turns.length > 0 && (
              <button type="button" className="inline-flex items-center gap-1 font-semibold text-molecule-700 hover:underline" onClick={() => { setTurns([]); setLeft(null); }}>
                <Sparkles className="size-3.5" aria-hidden="true" />
                {t.newChat[locale]}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
