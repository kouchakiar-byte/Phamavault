"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { SearchResult } from "@/lib/site-search";
import { LogoMark } from "./logo";
import { ArrowUp, History, Lock, Search, FileSpreadsheet, FileText, Mic, Paperclip, Send, Sparkles, Square, Volume2, X } from "lucide-react";
import { aiCopy } from "@/content/ai";
import type { Locale } from "@/i18n/config";
import { showMixed } from "@/lib/bidi";
import { parseMarkdown } from "@/lib/ai/markdown";
import { detectQuestionLanguage } from "@/lib/ai/language";
import { joinTranscript, pickVoiceForLang, plainSpeechText } from "@/lib/ai/speech";
import type { AnswerFile, FormulaCard, Slot } from "@/lib/ai/types";
import { MAX_AUDIO_BYTES, MAX_RECORD_MS } from "@/lib/ai/voice-limits";

type Source = { title: string; href: string; n?: number };
type Turn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentNames?: string[];
  slot?: Slot;
  fallback?: boolean;
  sources?: Source[];
  notice?: boolean;
  login?: boolean;
  guard?: boolean;
  direct?: boolean;
  truncated?: boolean;
  formula?: FormulaCard | null;
  files?: AnswerFile[];
  analysedColumns?: number;
  language?: Locale;
  question?: string;
  stats?: unknown;
  canExport?: { docx: boolean; xlsx: boolean };
  coa?: { source: string; rows: { name: string; spec: string; result: string; verdict: string }[]; oos: number; near: number }[];
};
type SavedChat = { id: string; title: string; updatedAt: string };
type ApiReply =
  | {
      ok: true;
      answer: string;
      slot: Slot;
      fallback: boolean;
      sources: Source[];
      remainingRequests: number;
      direct?: boolean;
      truncated?: boolean;
      formula?: FormulaCard | null;
      files?: AnswerFile[];
      analysedColumns?: number;
      stats?: unknown;
      question?: string;
      language?: Locale;
      canExport?: { docx: boolean; xlsx: boolean };
      coa?: Turn["coa"];
    }
  | { ok: false; code: string; message: string };

/** The three slots stay distinct in the API. The page shows one name for every answer. */
const SLOT_LABEL: Record<Slot, string> = {
  model1: "PharmaVault AI",
  model2: "PharmaVault AI",
  model3: "PharmaVault AI",
};

const ACCEPT = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  ".pdf", ".png", ".jpeg", ".jpg", ".gif", ".webp",
  ".docx",
  ".xlsx",
  ".csv",
];
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 3;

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
  return parseMarkdown(raw).map((block, i) => {
    if (block.kind === "h") {
      const Tag = block.level === 2 ? "h3" : "h4";
      return (
        <Tag key={i} className="mb-1 mt-3 text-sm font-bold text-vault-900">
          {renderInline(showMixed(block.text), `h-${i}`)}
        </Tag>
      );
    }
    if (block.kind === "ul" || block.kind === "ol") {
      const List = block.kind === "ul" ? "ul" : "ol";
      return (
        <List key={i} className={block.kind === "ul" ? "my-2 list-disc space-y-1 ps-5" : "my-2 list-decimal space-y-1 ps-5"}>
          {block.items.map((item, j) => (
            <li key={j}>{renderInline(showMixed(item), `${i}-${j}`)}</li>
          ))}
        </List>
      );
    }
    if (block.kind === "table") {
      return (
        <div key={i} className="my-3 overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr>
                {block.header.map((cell, j) => (
                  <th key={j} className="border border-line bg-vault-50 px-2 py-1 font-bold">
                    {renderInline(showMixed(cell), `th-${i}-${j}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} className="border border-line px-2 py-1 align-top">
                      {renderInline(showMixed(cell), `td-${i}-${r}-${c}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return (
      <p key={i} className="my-2 whitespace-pre-wrap">
        {block.text.split("\n").map((line, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {renderInline(showMixed(line), `${i}-${j}`)}
          </span>
        ))}
      </p>
    );
  });
}

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadExport(turn: Turn, format: "docx" | "xlsx", locale: Locale) {
  const res = await fetch("/api/ai/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      locale,
      language: turn.language ?? locale,
      format,
      question: turn.question ?? "",
      answer: turn.content,
      sources: turn.sources ?? [],
      stats: turn.stats ?? [],
      formula: turn.formula ?? null,
    }),
  });
  const data = (await res.json()) as { ok?: boolean; file?: AnswerFile };
  if (data.ok && data.file) downloadBase64(data.file);
}

/** A Word or Excel file the server built, saved from its base64 bytes. */
function downloadBase64(file: AnswerFile) {
  const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes as BlobPart], { type: file.mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openReport(html: string) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) downloadText("pharmavault-formula.html", html, "text/html;charset=utf-8");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function FormulaPanel({ formula, locale }: { formula: FormulaCard; locale: Locale }) {
  const t = aiCopy;
  return (
    <div className="mb-3 rounded-xl border border-line bg-white p-3 text-ink">
      <p className="text-sm leading-7">{showMixed(formula.sourceNote)}</p>
      <p className="mt-2 text-xs font-bold text-muted">{t.formulaInputs[locale]}</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {formula.inputs.map((row, index) => (
          <Fragment key={`${row.label}-${index}`}>
            <dt className="font-semibold text-muted">{showMixed(row.label)}</dt>
            <dd>{showMixed(row.value)}</dd>
          </Fragment>
        ))}
      </dl>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-start text-xs">
          <thead>
            <tr>
              {formula.columns.map((column) => (
                <th key={column} className="border border-line bg-vault-50 px-2 py-1 font-bold">
                  {showMixed(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {formula.rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="border border-line px-2 py-1">
                    {showMixed(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-6 text-muted">{showMixed(formula.disclaimer)}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="rounded-full bg-molecule-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-molecule-800" onClick={() => openReport(formula.html)}>
          {t.formulaReport[locale]}
        </button>
        <button
          type="button"
          className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-molecule-700 hover:border-molecule-500"
          onClick={() => downloadText("pharmavault-formula.csv", formula.csv, "text/csv;charset=utf-8")}
        >
          {t.formulaCsv[locale]}
        </button>
      </div>
    </div>
  );
}

const RECORDER_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"];

function preferredAudioMime(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
  return RECORDER_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

function clock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function micErrorText(error: unknown, locale: Locale): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return aiCopy.micDenied[locale];
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return aiCopy.micMissing[locale];
  return aiCopy.micFailed[locale];
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      const comma = value.indexOf(",");
      resolve(comma >= 0 ? value.slice(comma + 1) : value);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type Recording = {
  recorder: MediaRecorder;
  stream: MediaStream;
  commit: boolean;
  tick: number;
  limit: number;
};

function useSpeechVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const pick = () => setVoices(synth.getVoices());
    pick();
    const later = window.setTimeout(pick, 250);
    synth.addEventListener("voiceschanged", pick);
    return () => {
      window.clearTimeout(later);
      synth.removeEventListener("voiceschanged", pick);
    };
  }, []);
  return voices;
}

const CHAT_TIMEOUT_MS = 180_000;

/** Short reference and core-term tokens for the home search Matrix ring. Each is ≤ 4 characters. */
const HOME_RAIN_COLUMNS = [
  ["FDA", "EMC", "USP", "ICH", "WHO", "NCBI", "EDQM", "BNF", "GMP", "API"],
  ["EMA", "BP", "EP", "NIH", "PMC", "MHRA", "PDR", "SmPC", "HPLC", "QC"],
] as const;

async function readChatReply(
  res: Response,
  onDraft: (text: string) => void,
  onStatus: (phase: string) => void,
): Promise<ApiReply> {
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/event-stream") || !res.body) return (await res.json()) as ApiReply;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done: ApiReply | null = null;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const event = /^event:\s*(.+)$/m.exec(part)?.[1]?.trim() ?? "message";
      const dataLine = /^data:\s*(.+)$/m.exec(part)?.[1];
      if (!dataLine) continue;
      const data = JSON.parse(dataLine) as Record<string, unknown>;
      if (event === "draft" && typeof data.text === "string") onDraft(data.text);
      else if (event === "status" && typeof data.phase === "string") onStatus(data.phase);
      else if (event === "done" || event === "error") done = data as ApiReply;
    }
  }
  return done ?? { ok: false, code: "upstream", message: "" };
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
  return { name: file.name, mime: file.type === "application/octet-stream" ? "" : file.type, data };
}

function ResearchPanel({ locale, onInsert, disabled }: {
  locale: Locale;
  onInsert: (title: string) => void;
  disabled: boolean;
}) {
  const fa = locale === "fa";
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [failed, setFailed] = useState(false);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q, lang: locale, scope: "all", n: "3" });
        const response = await fetch(`/api/search?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const data: SearchResult = await response.json();
        if (!Array.isArray(data.groups)) throw new Error("Invalid results");
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, locale]);

  const label = fa ? "جست‌وجو در فارماوالت" : "Search PharmaVault";
  return (
    <section className="mb-3 rounded-xl border border-line bg-paper p-3" aria-label={label}>
      <input type="search" autoComplete="off" maxLength={160} aria-label={label} dir="auto"
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-molecule-500"
        placeholder={fa ? "نام ماده، برند یا موضوع را بنویسید" : "Enter a material, brand or topic"}
        value={query} onChange={(event) => {
          const value = event.target.value;
          if (value.trim() !== q) {
            setResult(null);
            setFailed(false);
          }
          setQuery(value);
        }} />
      <p role="status" className="mt-2 text-xs leading-6 text-muted">
        {q.length < 2 ? (fa ? "حداقل دو حرف وارد کنید." : "Enter at least two characters.")
          : failed ? (fa ? "جست‌وجو انجام نشد. دوباره تلاش کنید." : "Search failed. Try again.")
          : !result ? (fa ? "در حال جست‌وجو…" : "Searching…")
          : !result.groups.some(group => group.items.length) ? (fa ? "نتیجه‌ای پیدا نشد." : "No matches.")
          : (fa ? "با انتخاب «افزودن»، فقط عنوان به پرسش اضافه می‌شود." : "Add inserts the title into your question.")}
      </p>
      {result && <div className="max-h-64 overflow-y-auto">
        {result.fuzzy && <p className="text-xs text-muted">{fa ? "نتایج مشابه" : "Approximate matches"}</p>}
        {result.groups.map(group => group.items.length > 0 && (
          <section key={group.key} className="mt-2">
            <h3 className="text-xs font-bold text-molecule-700">{group.label} ({group.total})</h3>
            {group.items.map(hit => (
              <div key={hit.href + hit.title} className="flex items-center gap-2 border-b border-line py-2 text-sm">
                <Link href={hit.href} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 break-words hover:underline">
                  {hit.locked && <Lock className="me-1 inline size-3" aria-label={fa ? "اشتراکی" : "Subscription"} />}
                  <bdi>{hit.title}</bdi>
                  {hit.sub && <span className="block truncate text-xs text-muted">{hit.sub}</span>}
                </Link>
                <button type="button" disabled={disabled} onClick={() => onInsert(hit.title)}
                  aria-label={(fa ? "افزودن به پرسش " : "Add to question ") + hit.title}
                  className="shrink-0 rounded-full border border-line bg-white px-3 py-2 text-xs font-bold text-molecule-700 disabled:opacity-50">
                  {fa ? "افزودن" : "Add"}
                </button>
              </div>
            ))}
          </section>
        ))}
      </div>}
    </section>
  );
}

export function AiChat({
  locale,
  configured,
  requireAccount,
  signedIn,
  loginHref,
  home = false,
  upgrading = false,
}: {
  home?: boolean;
  upgrading?: boolean;
  locale: Locale;
  configured: boolean;
  requireAccount: boolean;
  signedIn: boolean;
  loginHref: string;
}) {
  const t = aiCopy;
  const fileId = useId();
  const [searchOpen, setSearchOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [pending, setPending] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [fileError, setFileError] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState("");
  const [voiceNote, setVoiceNote] = useState("");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const recordRef = useRef<Recording | null>(null);
  const aliveRef = useRef(true);
  const startingRef = useRef(false);
  const pendingRef = useRef(false);
  const speechVoices = useSpeechVoices();
  const [retryValue, setRetryValue] = useState("");
  const [streamPhase, setStreamPhase] = useState<"retrieving" | "reading" | "drafting" | "checking" | "">("");
  const [draftText, setDraftText] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saved, setSaved] = useState<SavedChat[]>([]);
  const [historyNote, setHistoryNote] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      const current = recordRef.current;
      if (current) {
        current.commit = false;
        window.clearInterval(current.tick);
        window.clearTimeout(current.limit);
        current.recorder.onstop = null;
        if (current.recorder.state !== "inactive") current.recorder.stop();
        for (const track of current.stream.getTracks()) track.stop();
        recordRef.current = null;
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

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

  const fa = locale === "fa";
  const busy = !configured || pending || recording || transcribing;

  const refreshHistory = () => {
    if (!signedIn || home) return;
    void fetch("/api/ai/conversations")
      .then(async (res) => {
        const data = (await res.json()) as { ok?: boolean; persisted?: boolean; conversations?: SavedChat[] };
        if (!data.ok) {
          setHistoryNote(t.historyUnavailable[locale]);
          return;
        }
        setSaved(Array.isArray(data.conversations) ? data.conversations : []);
        setHistoryNote(data.persisted === false ? t.historyUnavailable[locale] : "");
      })
      .catch(() => setHistoryNote(t.historyUnavailable[locale]));
  };

  useEffect(() => {
    if (!signedIn || home) return;
    let cancelled = false;
    void fetch("/api/ai/conversations")
      .then(async (res) => {
        const data = (await res.json()) as { ok?: boolean; persisted?: boolean; conversations?: SavedChat[] };
        if (cancelled) return;
        if (!data.ok) {
          setHistoryNote(aiCopy.historyUnavailable[locale]);
          return;
        }
        setSaved(Array.isArray(data.conversations) ? data.conversations : []);
        setHistoryNote(data.persisted === false ? aiCopy.historyUnavailable[locale] : "");
      })
      .catch(() => {
        if (!cancelled) setHistoryNote(aiCopy.historyUnavailable[locale]);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, home, locale]);

  const persistChat = async (nextTurns: Turn[]) => {
    if (!signedIn || home) return;
    const messages = nextTurns
      .filter((turn) => !turn.notice)
      .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 8000) }))
      .filter((turn) => turn.content.trim());
    if (!messages.length) return;
    try {
      const res = await fetch("/api/ai/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: conversationId, messages }),
      });
      const data = (await res.json()) as { ok?: boolean; persisted?: boolean; conversation?: { id: string } | null };
      if (data.persisted && data.conversation?.id) setConversationId(data.conversation.id);
      if (data.persisted === false) setHistoryNote(t.historyUnavailable[locale]);
      else void refreshHistory();
    } catch {
      setHistoryNote(t.historyUnavailable[locale]);
    }
  };
  const insert = (value: string) => {
    setText(current => current.trim() ? current.trimEnd() + "\n" + value : value);
    boxRef.current?.focus();
  };

  const onFiles = (list: FileList | null) => {
    if (!list?.length || busy) return;
    const next = [...files];
    const problems: string[] = [];
    for (const file of list) {
      if (next.length >= MAX_FILES) {
        problems.push(fa ? "حداکثر 3 فایل مجاز است." : "Maximum of 3 files reached.");
        break;
      }
      const ext = /\.[^.]+$/.exec(file.name.toLowerCase())?.[0] ?? "";
      let reason = "";
      if (file.size === 0) reason = fa ? "فایل خالی است" : "Empty file";
      else if (file.size > MAX_BYTES) reason = fa ? "بیشتر از 4 مگابایت" : "Exceeds 4 MB";
      else if (!ACCEPT.includes(file.type) && !ACCEPT.includes(ext)) reason = fa ? "فرمت پشتیبانی نمی‌شود" : "Unsupported format";
      else if (next.some(f => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified)) {
        reason = fa ? "قبلاً اضافه شده" : "Already attached";
      }
      if (reason) problems.push(file.name + " — " + reason);
      else next.push(file);
      if (problems.length >= 3 && next.length + problems.length < files.length + list.length) {
        problems.push(fa ? "فایل‌های بعدی بررسی نشدند." : "Remaining files were not checked.");
        break;
      }
    }
    setFileError(problems.join(" · "));
    setFiles(next);
  };

  const stopRecorder = (commit: boolean) => {
    const current = recordRef.current;
    if (!current) return;
    current.commit = commit;
    window.clearInterval(current.tick);
    window.clearTimeout(current.limit);
    if (current.recorder.state !== "inactive") current.recorder.stop();
  };

  const placeTranscript = (transcript: string) => {
    setText((current) => joinTranscript(current, transcript));
    setVoiceNote(t.transcriptReady[locale]);
    window.setTimeout(() => {
      const box = boxRef.current;
      if (!box || !aliveRef.current) return;
      box.focus();
      const end = box.value.length;
      box.setSelectionRange(end, end);
    }, 0);
  };

  const uploadRecording = async (blob: Blob) => {
    if (!aliveRef.current) return;
    if (blob.size <= 0) {
      setVoiceError(t.voiceEmpty[locale]);
      return;
    }
    if (blob.size > MAX_AUDIO_BYTES) {
      setVoiceError(t.voiceTooBig[locale]);
      return;
    }
    setTranscribing(true);
    setVoiceError("");
    setVoiceNote("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 50_000);
    try {
      const audio = await blobToBase64(blob);
      const spoken = text.trim() ? detectQuestionLanguage(text, locale) : undefined;
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, audio, language: spoken }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { ok?: boolean; text?: string; message?: string };
      if (!aliveRef.current) return;
      if (!data.ok || typeof data.text !== "string") {
        setVoiceError(data.message || t.voiceUpstream[locale]);
        return;
      }
      placeTranscript(data.text);
    } catch {
      if (aliveRef.current) setVoiceError(t.network[locale]);
    } finally {
      window.clearTimeout(timer);
      if (aliveRef.current) setTranscribing(false);
    }
  };

  const openMicrophone = async (): Promise<MediaStream> => {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name !== "OverconstrainedError" && name !== "ConstraintNotSatisfiedError") throw error;
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
  };

  const startRecording = async () => {
    if (startingRef.current || recordRef.current || transcribing || pending || pendingRef.current || !configured) return;
    setVoiceError("");
    setVoiceNote("");
    if (requireAccount && !signedIn) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.auth[locale], notice: true, login: true });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError(t.micUnsupported[locale]);
      return;
    }
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
    startingRef.current = true;
    let stream: MediaStream;
    try {
      stream = await openMicrophone();
    } catch (error) {
      startingRef.current = false;
      if (aliveRef.current) setVoiceError(micErrorText(error, locale));
      return;
    }
    if (!aliveRef.current || pendingRef.current) {
      for (const track of stream.getTracks()) track.stop();
      startingRef.current = false;
      return;
    }
    const mimeType = preferredAudioMime();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64_000 }) : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        for (const track of stream.getTracks()) track.stop();
        startingRef.current = false;
        setVoiceError(t.micFailed[locale]);
        return;
      }
    }
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      if (aliveRef.current) setSeconds(Math.min(60, Math.floor((Date.now() - startedAt) / 1000)));
    }, 250);
    const limit = window.setTimeout(() => {
      const current = recordRef.current;
      if (current?.recorder === recorder && recorder.state !== "inactive") {
        current.commit = true;
        recorder.stop();
      }
    }, MAX_RECORD_MS);
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      const current = recordRef.current;
      if (current?.recorder === recorder) current.commit = false;
      if (recorder.state !== "inactive") recorder.stop();
      if (aliveRef.current) setVoiceError(t.micFailed[locale]);
    };
    recorder.onstop = () => {
      window.clearInterval(tick);
      window.clearTimeout(limit);
      for (const track of stream.getTracks()) track.stop();
      const shouldCommit = recordRef.current?.recorder === recorder ? recordRef.current.commit : false;
      if (recordRef.current?.recorder === recorder) recordRef.current = null;
      if (!aliveRef.current) return;
      setRecording(false);
      setSeconds(0);
      if (!shouldCommit) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      void uploadRecording(blob);
    };
    recordRef.current = { recorder, stream, commit: true, tick, limit };
    try {
      recorder.start();
    } catch {
      window.clearInterval(tick);
      window.clearTimeout(limit);
      for (const track of stream.getTracks()) track.stop();
      recordRef.current = null;
      startingRef.current = false;
      setVoiceError(t.micFailed[locale]);
      return;
    }
    startingRef.current = false;
    setRecording(true);
    setSeconds(0);
  };

  const send = async (value: string) => {
    const question = value.trim();
    if (pendingRef.current || pending || transcribing) return;
    if (!question && files.length === 0) {
      if (!recordRef.current) push({ id: crypto.randomUUID(), role: "assistant", content: t.empty[locale], notice: true });
      return;
    }
    stopRecorder(false);
    if (!configured) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.unconfigured[locale], notice: true });
      return;
    }
    if (requireAccount && !signedIn) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.auth[locale], notice: true, login: true });
      return;
    }
    const userTurn: Turn = { attachmentNames: question ? files.map(file => file.name) : [], id: crypto.randomUUID(), role: "user", content: question || files.map((file) => file.name).join("، ") };
    const history = [...turns.filter((turn) => !turn.notice), userTurn].map((turn) => ({
      role: turn.role,
      content: turn.role === "assistant" && turn.formula?.brief ? `${turn.formula.brief}\n\n${turn.content}` : turn.content,
    }));
    setTurns((current) => [...current, userTurn]);
    setText("");
    setVoiceError("");
    setVoiceNote("");
    const sending = files;
    setFiles([]);
    setFileError("");
    const restoreDraft = () => {
      setTurns(current => current.filter(turn => turn.id !== userTurn.id));
      setFiles(sending);
      setText(value);
    };
    scrollDown();
    pendingRef.current = true;
    setPending(true);
    setRetryValue("");
    setDraftText("");
    setStreamPhase("retrieving");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
    try {
      const attachments = await Promise.all(sending.map(toAttachment));
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ locale, messages: history, attachments }),
        signal: controller.signal,
      });
      const data = await readChatReply(
        res,
        (draft) => {
          setDraftText(draft);
          scrollDown();
        },
        (phase) => {
          if (phase === "retrieving" || phase === "reading" || phase === "drafting" || phase === "checking") setStreamPhase(phase);
        },
      );
      if (data.ok) {
        setLeft(data.remainingRequests);
        const assistantTurn: Turn = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          slot: data.slot,
          fallback: data.fallback,
          sources: data.sources,
          direct: data.direct,
          truncated: data.truncated,
          formula: data.formula,
          files: data.files,
          analysedColumns: data.analysedColumns,
          language: data.language ?? detectQuestionLanguage(question, locale),
          question: data.question ?? question,
          stats: data.stats,
          canExport: data.canExport ?? { docx: true, xlsx: Boolean(data.analysedColumns) },
          coa: data.coa,
        };
        push(assistantTurn);
        void persistChat([...turns.filter((turn) => !turn.notice), userTurn, assistantTurn]);
      } else {
        restoreDraft();
        setRetryValue(value);
        push({
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.message || t.upstream[locale],
          notice: true,
          login: data.code === "auth",
          guard: data.code === "guard",
        });
      }
    } catch (error) {
      restoreDraft();
      setRetryValue(value);
      const timedOut = error instanceof DOMException && error.name === "AbortError";
      push({ id: crypto.randomUUID(), role: "assistant", content: timedOut ? t.timeout[locale] : t.network[locale], notice: true });
    } finally {
      window.clearTimeout(timer);
      pendingRef.current = false;
      setPending(false);
      setDraftText("");
      setStreamPhase("");
      scrollDown();
    }
  };

  const conversation = turns.map((turn) => (
    <article key={turn.id} className={turn.role === "user" ? "max-w-[42rem] self-start" : "max-w-[42rem] self-end"} dir="auto">
      <p className="mb-1 text-xs font-bold text-muted">
        {turn.role === "user" ? (
          t.you[locale]
        ) : (
          <span dir="ltr">{turn.direct ? t.nav.en : turn.slot ? SLOT_LABEL[turn.slot] : turn.guard || turn.login ? t.guardLabel.en : t.nav.en}</span>
        )}
      </p>
      <div className={turn.role === "user" ? "rounded-2xl rounded-ss-md bg-molecule-700 px-4 py-3 text-sm leading-7 text-white" : "rounded-2xl rounded-se-md border border-line bg-paper px-4 py-3 text-sm leading-7 text-ink"}>
        {turn.formula && <FormulaPanel formula={turn.formula} locale={locale} />}
        {!!turn.coa?.length && (
          <div className="mb-3 rounded-xl border border-line bg-white p-3 text-ink">
            <p className="text-xs font-bold text-muted">{t.coaTitle[locale]}</p>
            {turn.coa.map((check) => (
              <div key={check.source} className="mt-2 overflow-x-auto">
                <p className="text-xs text-muted">{check.source}</p>
                <table className="mt-1 w-full border-collapse text-start text-xs">
                  <thead>
                    <tr>
                      <th className="border border-line bg-vault-50 px-2 py-1">Test</th>
                      <th className="border border-line bg-vault-50 px-2 py-1">Specification</th>
                      <th className="border border-line bg-vault-50 px-2 py-1">Result</th>
                      <th className="border border-line bg-vault-50 px-2 py-1">Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {check.rows.map((row, index) => (
                      <tr key={`${row.name}-${index}`}>
                        <td className="border border-line px-2 py-1">{showMixed(row.name)}</td>
                        <td className="border border-line px-2 py-1">{showMixed(row.spec)}</td>
                        <td className="border border-line px-2 py-1">{showMixed(row.result)}</td>
                        <td className="border border-line px-2 py-1">
                          {row.verdict === "oos" ? t.coaOos[locale] : row.verdict === "near" ? t.coaNear[locale] : row.verdict === "pass" ? t.coaPass[locale] : t.coaOpen[locale]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
        {turn.role === "user" ? showMixed(turn.content) : renderAnswer(turn.content)}
        {!!turn.attachmentNames?.length && <p className="mt-2 break-all text-xs">{turn.attachmentNames.join(" · ")}</p>}
        {turn.login && (
          <Link href={loginHref} className="mt-3 inline-flex rounded-full bg-molecule-700 px-4 py-2 text-sm font-bold text-white hover:bg-molecule-800">
            {t.signIn[locale]}
          </Link>
        )}
      </div>
      {turn.role === "assistant" && !!turn.analysedColumns && (
        <p className="mt-2 text-xs text-muted">{t.analysed[locale].replace("{n}", String(turn.analysedColumns))}</p>
      )}
      {turn.role === "assistant" && !turn.notice && (turn.canExport?.docx || turn.canExport?.xlsx || !!turn.files?.length) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {(turn.files ?? []).map((file) => (
            <button
              key={file.name + file.mime}
              type="button"
              onClick={() => downloadBase64(file)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-vault-900 transition hover:border-capsule-400 hover:text-capsule-700"
            >
              {file.name.endsWith(".xlsx") ? <FileSpreadsheet className="size-3.5" aria-hidden="true" /> : <FileText className="size-3.5" aria-hidden="true" />}
              {(file.name.endsWith(".xlsx") ? t.download.xlsx : t.download.docx)[locale]}
            </button>
          ))}
          {!turn.files?.length && turn.canExport?.docx && (
            <button
              type="button"
              onClick={() => void downloadExport(turn, "docx", locale)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-vault-900 transition hover:border-capsule-400 hover:text-capsule-700"
            >
              <FileText className="size-3.5" aria-hidden="true" />
              {t.download.docx[locale]}
            </button>
          )}
          {!turn.files?.length && turn.canExport?.xlsx && (
            <button
              type="button"
              onClick={() => void downloadExport(turn, "xlsx", locale)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-vault-900 transition hover:border-capsule-400 hover:text-capsule-700"
            >
              <FileSpreadsheet className="size-3.5" aria-hidden="true" />
              {t.download.xlsx[locale]}
            </button>
          )}
          <span className="text-xs text-muted">{t.download.hint[locale]}</span>
        </div>
      )}
      {turn.role === "assistant" && !turn.notice && pickVoiceForLang(speechVoices, turn.language ?? detectQuestionLanguage(turn.content, locale)) && (
        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-molecule-700 hover:underline"
          aria-pressed={speakingId === turn.id}
          aria-label={speakingId === turn.id ? t.stopListen[locale] : t.listen[locale]}
          onClick={() => {
            const synth = window.speechSynthesis;
            if (!synth) return;
            if (speakingId === turn.id) {
              synth.cancel();
              setSpeakingId(null);
              return;
            }
            synth.cancel();
            const spoken = plainSpeechText(turn.content);
            if (!spoken) return;
            const lang = turn.language ?? detectQuestionLanguage(turn.content, locale);
            const voice = pickVoiceForLang(synth.getVoices(), lang);
            if (!voice) return;
            const utter = new SpeechSynthesisUtterance(spoken);
            utter.voice = voice;
            utter.lang = voice.lang || (lang === "en" ? "en-US" : "fa-IR");
            utter.onend = () => setSpeakingId((current) => (current === turn.id ? null : current));
            utter.onerror = () => setSpeakingId((current) => (current === turn.id ? null : current));
            setSpeakingId(turn.id);
            synth.speak(utter);
          }}
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
          {speakingId === turn.id ? t.stopListen[locale] : t.listen[locale]}
        </button>
      )}
      {turn.truncated && (
        <button
          type="button"
          disabled={pending}
          className="mt-2 text-sm font-bold text-molecule-700 hover:underline disabled:opacity-50"
          onClick={() => void send(t.continueAnswer[turn.language ?? locale])}
        >
          {t.continueAnswer[turn.language ?? locale]}
        </button>
      )}
      {turn.fallback && <p className="mt-1 text-xs text-muted">{t.fallback[locale]}</p>}
      {turn.sources && turn.sources.length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-bold text-muted">{t.sources[locale]}</p>
          <ul className="mt-1 space-y-1">
            {turn.sources.map((source) => (
              <li key={`${source.n ?? 0}-${source.href}`}>
                <Link href={source.href} className="text-sm font-semibold text-molecule-700 hover:underline">
                  {source.n ? <span dir="ltr">[{source.n}] </span> : null}
                  {showMixed(source.title)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  ));

  if (home) {
    const fa = locale === "fa";
    const prompts = fa
      ? ["چرا قرص لب‌پر می‌شود؟", "علت ترک روکش قرص"]
      : ["Why do tablets chip?", "What causes coating cracks?"];
    const label = fa ? "سؤال خود را بنویسید…" : "Enter your question…";
    return (
      <section id="home-ai" aria-label="PharmaVault AI" className="mt-6 max-w-2xl min-w-0 rounded-3xl bg-linear-to-br from-[#daf9f3] via-white to-[#fffae8] px-3 py-5 text-vault-900 shadow-xl sm:px-6">
        <style>{`
          @keyframes pvHomeShine { from { background-position: 100% } to { background-position: 0% } }
          @keyframes pvHomeRain { to { transform: translateY(-50%); } }
          #home-ai .pv-gold { background: linear-gradient(115deg,#a36400,#da9f22,#ab7009 42%,#ffe897 50%,#ad7214 58%,#dfa42e) 0 0/220% 100%; background-clip:text; -webkit-background-clip:text; color:transparent; }
          @media (prefers-reduced-motion:no-preference) {
            #home-ai .pv-gold { animation:pvHomeShine 4s infinite; }
            #home-ai .pv-code { animation:pvHomeRain 1s linear infinite; }
          }
        `}</style>
        <h2 dir="ltr" className="flex items-center justify-center text-[clamp(1.35rem,7.6vw,2.35rem)] leading-none font-extrabold tracking-tight" style={{ fontFamily: "var(--font-plex-sans), sans-serif" }}>
          <span className="relative me-2 w-[2.2em] shrink-0" aria-hidden="true">
            <LogoMark className="w-full" />
            {pending && (
              <span dir="ltr" className="absolute inset-0 flex items-start justify-center gap-[0.28em] overflow-hidden bg-vault-950/50 px-[0.18em] font-mono text-[.26em] leading-none tracking-tight whitespace-nowrap text-emerald-300" style={{ clipPath: "polygon(50% 9%,85% 29%,85% 71%,50% 91%,15% 71%,15% 29%)" }}>
                {HOME_RAIN_COLUMNS.map((words, i) => (
                  <span key={i} className="pv-code flex flex-col items-center" style={{ animationDelay: -i * .7 + "s", animationDuration: 2.4 + i * .35 + "s" }}>
                    {[0, 1].map((copy) => (
                      <span key={copy} className="flex flex-col items-center gap-[0.42em] py-[0.28em]">
                        {words.map((word, j) => (
                          <span key={word} className={j === 0 ? "text-white" : j % 3 === 0 ? "text-capsule-400" : undefined} style={j === 0 ? { textShadow: "0 0 6px #6ee7b7" } : undefined}>{word}</span>
                        ))}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            )}
          </span>
          <span className="text-[#008057]">Pharma</span><span className="pv-gold">Vault</span><span className="relative ms-1.5 text-[#0a2854]">AI<Sparkles aria-hidden="true" className="absolute -top-2 -right-2 size-3 text-amber-500" /></span>
        </h2>
        <p className="mx-auto my-3 max-w-sm text-center text-sm leading-6 font-semibold text-vault-800">
          {fa ? "از هوش مصنوعی تخصصی داروسازی فارماوالت سؤال خود را بپرسید." : "Ask PharmaVault’s specialised pharmaceutical AI your question."}
        </p>
        {!configured ? (
          <p className="text-center text-sm" role="status">{upgrading ? (fa ? "در حال ارتقا" : "Upgrade in progress") : t.unconfigured[locale]}</p>
        ) : (
          <>
            <form className="flex items-center gap-2 rounded-2xl border border-molecule-400 bg-white p-1.5 focus-within:ring-2 focus-within:ring-molecule-400" onSubmit={(event) => { event.preventDefault(); void send(text); }}>
              <Sparkles className="ms-1 size-5 shrink-0 text-molecule-700" aria-hidden="true" />
              <input dir="auto" required value={text} onChange={event => setText(event.target.value)} disabled={pending} placeholder={label} aria-label={label} className="pv-bare-input min-w-0 flex-1 text-base text-vault-900 outline-none placeholder:text-muted" />
              <button type="submit" disabled={pending || !text.trim()} aria-label={fa ? "ارسال سؤال" : "Send question"} className="grid size-11 shrink-0 place-items-center rounded-xl bg-vault-900 text-white hover:bg-vault-800 disabled:cursor-not-allowed">
                <ArrowUp aria-hidden="true" className="size-5" />
              </button>
            </form>
            {!turns.length && <div className="mt-3 flex flex-wrap justify-center gap-2">
              {prompts.map(prompt => <button type="button" key={prompt} onClick={() => void send(prompt)} className="rounded-full border border-molecule-500/30 bg-white px-3 py-2 text-xs text-molecule-800 hover:border-molecule-700">{prompt}</button>)}
            </div>}
            {turns.length > 0 && <div data-copy-ok>
              <p className="my-3 text-xs leading-6 text-vault-800">{t.disclaimer[locale]}</p>
              <div ref={listRef} aria-live="polite" aria-busy={pending} className="flex max-h-[60dvh] min-w-0 flex-col gap-4 overflow-auto overscroll-contain rounded-xl bg-white p-3 text-start wrap-anywhere [&_article]:max-w-full">
                {conversation}
                {pending && (
                  <article className="max-w-[42rem] self-end" dir="auto">
                    <p className="mb-1 text-xs font-bold text-muted"><span dir="ltr">PharmaVault AI</span></p>
                    <div className="rounded-2xl rounded-se-md border border-line bg-paper px-4 py-3 text-sm leading-7 text-ink">
                      {draftText ? renderAnswer(draftText) : <p className="text-muted">{t.sending[locale]}</p>}
                      {streamPhase === "reading" && <p className="mt-2 text-xs text-muted">{t.readingScan[locale]}</p>}
                      {streamPhase === "checking" && <p className="mt-2 text-xs text-muted">{t.checking[locale]}</p>}
                    </div>
                  </article>
                )}
              </div>
              {!pending && retryValue && (
                <button type="button" className="mt-2 text-sm font-bold text-molecule-700 hover:underline" onClick={() => void send(retryValue)}>
                  {t.retry[locale]}
                </button>
              )}
              <button type="button" className="mt-3 text-sm font-semibold text-molecule-700" disabled={pending} onClick={() => { setTurns([]); setText(""); setLeft(null); setRetryValue(""); setConversationId(null); window.speechSynthesis?.cancel(); setSpeakingId(null); }}>{fa ? "گفت‌وگوی جدید" : "New conversation"}</button>
            </div>}
          </>
        )}
      </section>
    );
  }

  const openSaved = async (id: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${id}`);
      const data = (await res.json()) as { ok?: boolean; conversation?: { id: string; messages: { role: "user" | "assistant"; content: string }[] } };
      if (!data.ok || !data.conversation) return;
      setConversationId(data.conversation.id);
      setTurns(data.conversation.messages.map((message) => ({ id: crypto.randomUUID(), role: message.role, content: message.content })));
      setHistoryOpen(false);
    } catch {
      setHistoryNote(t.historyUnavailable[locale]);
    }
  };

  const removeSaved = async (id: string) => {
    try {
      await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
      if (conversationId === id) {
        setConversationId(null);
        setTurns([]);
      }
      void refreshHistory();
    } catch {
      setHistoryNote(t.historyUnavailable[locale]);
    }
  };

  const renameSaved = async (id: string, current: string) => {
    const title = window.prompt(t.renameChat[locale], current)?.trim();
    if (!title) return;
    try {
      await fetch(`/api/ai/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      void refreshHistory();
    } catch {
      setHistoryNote(t.historyUnavailable[locale]);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl border border-capsule-400/60 bg-capsule-50 px-4 py-3 text-sm leading-7 text-vault-900">{t.disclaimer[locale]}</p>
      {!configured && <p className="rounded-xl border border-line bg-white px-4 py-3 text-sm leading-7 text-vault-900">{t.unconfigured[locale]}</p>}
      <div className="flex min-h-[32rem] flex-col overflow-hidden rounded-card border border-line bg-white shadow-sm lg:flex-row" data-copy-ok>
        <aside className={`border-b border-line bg-paper lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-e ${historyOpen ? "block" : "hidden lg:block"}`}>
          <div className="flex items-center justify-between gap-2 px-3 py-3">
            <p className="text-sm font-bold text-vault-900">{t.history[locale]}</p>
            <button
              type="button"
              className="text-xs font-semibold text-molecule-700"
              onClick={() => {
                setConversationId(null);
                setTurns([]);
                setText("");
                setLeft(null);
                setHistoryOpen(false);
              }}
            >
              {t.newChat[locale]}
            </button>
          </div>
          {!signedIn && <p className="px-3 pb-3 text-xs leading-6 text-muted">{t.historySignIn[locale]}</p>}
          {historyNote && <p className="px-3 pb-3 text-xs leading-6 text-muted">{historyNote}</p>}
          {signedIn && !saved.length && !historyNote && <p className="px-3 pb-3 text-xs leading-6 text-muted">{t.historyEmpty[locale]}</p>}
          <ul className="max-h-64 overflow-y-auto px-2 pb-3 lg:max-h-[28rem]">
            {saved.map((item) => (
              <li key={item.id} className={`mb-1 rounded-lg px-2 py-2 ${conversationId === item.id ? "bg-white" : ""}`}>
                <button type="button" className="w-full text-start text-sm text-vault-900" onClick={() => void openSaved(item.id)}>
                  {showMixed(item.title)}
                </button>
                <div className="mt-1 flex gap-2 text-xs">
                  <button type="button" className="font-semibold text-molecule-700" onClick={() => void renameSaved(item.id, item.title)}>
                    {t.renameChat[locale]}
                  </button>
                  <button type="button" className="font-semibold text-warn" onClick={() => void removeSaved(item.id)}>
                    {t.deleteChat[locale]}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-3 py-2 lg:hidden">
          <button type="button" className="inline-flex items-center gap-2 text-sm font-bold text-vault-900" onClick={() => setHistoryOpen((open) => !open)}>
            <History className="size-4" aria-hidden="true" />
            {t.history[locale]}
          </button>
        </div>
        <div ref={listRef} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
          {turns.length === 0 && (
            <div>
              <p className="text-sm font-bold text-vault-900">{t.examplesTitle[locale]}</p>
              <ul className="mt-3 space-y-2">
                {t.examples.map((example) => (
                  <li key={example.en}>
                    <button
                      type="button"
                      disabled={!configured || pending || recording || transcribing}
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
          {conversation}
          {pending && (
            <article className="max-w-[42rem] self-end" dir="auto">
              <p className="mb-1 text-xs font-bold text-muted"><span dir="ltr">PharmaVault AI</span></p>
              <div className="rounded-2xl rounded-se-md border border-line bg-paper px-4 py-3 text-sm leading-7 text-ink">
                      {draftText ? renderAnswer(draftText) : <p className="text-muted">{streamPhase === "reading" ? t.readingScan[locale] : t.sending[locale]}</p>}
                      {streamPhase === "checking" && <p className="mt-2 text-xs text-muted">{t.checking[locale]}</p>}
                    </div>
                  </article>
                )}
          {!pending && retryValue && (
            <button type="button" className="self-end text-sm font-bold text-molecule-700 hover:underline" onClick={() => void send(retryValue)}>
              {t.retry[locale]}
            </button>
          )}
        </div>
        <div className="border-t border-line px-3 pt-3 sm:px-4">
          <button type="button" aria-expanded={searchOpen} onClick={() => setSearchOpen(open => !open)}
            className="mb-2 inline-flex items-center gap-2 rounded-full bg-vault-50 px-3 py-2 text-sm font-bold text-vault-900">
            <Search className="size-4" aria-hidden="true" />
            {fa ? "جست‌وجو در فارماوالت" : "Search PharmaVault"}
          </button>
          {searchOpen && <ResearchPanel locale={locale} disabled={busy} onInsert={insert} />}
        </div>
        <form
          className="bg-white p-3 sm:p-4"
          onDragOver={event => {
            if (event.dataTransfer.types.includes("Files")) event.preventDefault();
          }}
          onDrop={event => {
            if (!event.dataTransfer.files.length) return;
            event.preventDefault();
            onFiles(event.dataTransfer.files);
          }}
          onPaste={event => {
            if (!event.clipboardData.files.length || event.clipboardData.getData("text/plain")) return;
            event.preventDefault();
            onFiles(event.clipboardData.files);
          }}
          onSubmit={(event) => {
            event.preventDefault();
            void send(text);
          }}
        >
          <p className="mb-2 text-xs leading-6 text-muted">
            {fa ? "پیوست، کشیدن فایل یا چسباندن تصویر · حداکثر 3 فایل، هرکدام 4 مگابایت" : "Attach, drop files or paste an image · Up to 3 files, 4 MB each"}
            <span dir="ltr"> · PDF, DOCX, XLSX, CSV, PNG, JPG, GIF, WebP</span>
          </p>
          {files.length > 0 && <>
          <div className="mb-2 flex flex-wrap gap-2">
            {[
              { label: fa ? "خلاصه مستند" : "Summarize", prompt: fa ? "هر فایل را جداگانه خلاصه کن. برای هر نکته نام فایل و در صورت دسترسی شماره صفحه یا نام شیت را بنویس. بخش‌های ناخوانا را مشخص کن." : "Summarize each file separately. Cite filenames and available pages or sheets. Flag unreadable sections." },
              { label: fa ? "جست‌وجو در فایل" : "Find in files", prompt: fa ? "در فایل‌های پیوست شواهد مرتبط را با نام فایل و محل دقیق در صورت دسترسی بیاور. موارد یافت‌نشده را مشخص کن. موضوع جست‌وجو: " : "Find matching evidence in the attachments. Cite filename and location where available. Flag missing evidence. Search topic: " },
              ...(files.length > 1 ? [{ label: fa ? "مقایسه" : "Compare", prompt: fa ? "فایل‌ها را در یک جدول با نام هر فایل مقایسه کن. تفاوت اعداد، واحدها و موارد فاقد داده را جداگانه بنویس." : "Compare files in a table by filename. Flag discrepancies, unit differences and missing values." }] : []),
              { label: fa ? "جدول Excel" : "Excel table", prompt: fa ? "داده‌های عددی را با نام فایل، عنوان، مقدار و واحد در فایل Excel ارائه کن. جای داده‌های ناموجود را خالی بگذار." : "Export numeric data to Excel with filename, parameter, value and unit. Leave missing values blank." },
            ].map(action => (
              <button type="button" key={action.label} disabled={busy} onClick={() => insert(action.prompt)}
                className="rounded-full border border-line px-3 py-2 text-xs font-semibold text-molecule-700 hover:bg-vault-50 disabled:opacity-50">
                {action.label}
              </button>
            ))}
          </div>
            <ul className="mb-2 flex flex-wrap gap-2">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`} className="inline-flex max-w-full items-center gap-2 rounded-full bg-vault-50 px-3 py-1 text-xs text-vault-900">
                  <span className="truncate" title={file.name} dir="auto">{file.name}</span>
                  <span dir="ltr" className="shrink-0">{Math.ceil(file.size / 1024)} KB</span>
                  <button type="button" className="text-muted hover:text-vault-900" aria-label={t.removeFile[locale] + " " + file.name} onClick={() => { setFileError(""); setFiles(files.filter((_, i) => i !== index)); }}>
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>}
          {fileError && <p role="alert" className="mb-2 break-words text-sm text-warn">{fileError}</p>}
          {(recording || transcribing) && (
            <p className="mb-2 text-sm text-vault-900" role="status">
              {transcribing ? t.transcribing[locale] : t.recording[locale].replace("{n}", clock(seconds))}
            </p>
          )}
          {voiceError && (
            <p className="mb-2 text-sm text-warn" role="alert">
              {voiceError}
            </p>
          )}
          {voiceNote && !voiceError && !recording && !transcribing && (
            <p className="mb-2 text-sm text-vault-900" role="status">
              {voiceNote}
            </p>
          )}
          <div className="flex items-end gap-2">
            <label htmlFor={fileId} className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-vault-800 hover:border-molecule-500 hover:text-molecule-700 ${!configured || pending || recording || transcribing ? "pointer-events-none opacity-50" : ""}`}>
              <Paperclip className="size-5" aria-hidden="true" />
              <span className="sr-only">{t.attach[locale]}</span>
              <input
                id={fileId}
                type="file"
                accept={ACCEPT.join(",")}
                multiple
                className="sr-only"
                disabled={!configured || pending || recording || transcribing}
                onChange={(event) => {
                  onFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              disabled={transcribing || (!recording && (!configured || pending))}
              aria-pressed={recording}
              aria-label={recording ? t.micStop[locale] : t.micStart[locale]}
              onClick={() => {
                if (recording) stopRecorder(true);
                else void startRecording();
              }}
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full border disabled:pointer-events-none disabled:opacity-50 ${recording ? "border-warn bg-warn text-white" : "border-line text-vault-800 hover:border-molecule-500 hover:text-molecule-700"}`}
            >
              {recording ? <Square className="size-3.5 fill-current" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
            </button>
            <textarea
              ref={boxRef}
              value={text}
              rows={3}
              disabled={!configured || pending || transcribing}
              placeholder={t.placeholder[locale]}
              aria-label={t.placeholder[locale]}
              onChange={(event) => {
                setText(event.target.value);
                if (voiceNote) setVoiceNote("");
                if (voiceError) setVoiceError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(text);
                }
              }}
              className="min-h-11 min-w-0 flex-1 resize-y rounded-2xl border border-line bg-paper px-4 py-2 text-sm leading-7 outline-none focus:border-molecule-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!configured || pending || transcribing}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-molecule-700 text-white hover:bg-molecule-800 disabled:opacity-50"
              aria-label={t.send[locale]}
            >
              <Send className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{left != null ? t.remaining[locale].replace("{n}", String(left)) : ""}</span>
            {turns.length > 0 && (
              <button type="button" className="inline-flex items-center gap-1 font-semibold text-molecule-700 hover:underline" disabled={pending || transcribing} onClick={() => { setSearchOpen(false); setText(""); setFiles([]); setFileError(""); stopRecorder(false); window.speechSynthesis?.cancel(); setSpeakingId(null); setVoiceError(""); setVoiceNote(""); setTurns([]); setLeft(null); setConversationId(null); }}>
                <Sparkles className="size-3.5" aria-hidden="true" />
                {t.newChat[locale]}
              </button>
            )}
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
