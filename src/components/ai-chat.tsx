"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText, Mic, Paperclip, Send, Sparkles, Square, Volume2, X } from "lucide-react";
import { aiCopy } from "@/content/ai";
import type { Locale } from "@/i18n/config";
import { showMixed } from "@/lib/bidi";
import { parseMarkdown } from "@/lib/ai/markdown";
import { joinTranscript, pickPersianVoice, plainSpeechText } from "@/lib/ai/speech";
import type { AnswerFile, FormulaCard, Slot } from "@/lib/ai/types";
import { MAX_AUDIO_BYTES, MAX_RECORD_MS } from "@/lib/ai/voice-limits";

type Source = { title: string; href: string; n?: number };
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
  direct?: boolean;
  truncated?: boolean;
  formula?: FormulaCard | null;
  files?: AnswerFile[];
  analysedColumns?: number;
};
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

function usePersianVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const pick = () => {
      const found = pickPersianVoice(synth.getVoices());
      setVoice((current) => (current && found && current.voiceURI === found.voiceURI && current.lang === found.lang ? current : found));
    };
    pick();
    const later = window.setTimeout(pick, 250);
    synth.addEventListener("voiceschanged", pick);
    return () => {
      window.clearTimeout(later);
      synth.removeEventListener("voiceschanged", pick);
    };
  }, []);
  return voice;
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
  const persianVoice = usePersianVoice();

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

  const onFiles = (list: FileList | null) => {
    setFileError("");
    if (!list?.length) return;
    const next = [...files];
    for (const file of list) {
      if (next.length >= MAX_FILES) {
        setFileError(t.badFile[locale]);
        break;
      }
      // Some browsers send no type for .docx, .xlsx and .csv, so the extension decides.
      const name = file.name.toLowerCase();
      const byExtension = /\.(pdf|docx|xlsx|csv|png|jpe?g|webp|gif)$/.exec(name)?.[0] ?? "";
      const mime = file.type || "";
      if ((!ACCEPT.includes(mime) && !ACCEPT.includes(byExtension)) || file.size <= 0 || file.size > MAX_BYTES) {
        setFileError(t.badFile[locale]);
        continue;
      }
      next.push(file);
    }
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
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, audio }),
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
    if (pending || transcribing) return;
    if (!question && files.length === 0) {
      if (!recordRef.current) push({ id: crypto.randomUUID(), role: "assistant", content: t.empty[locale], notice: true });
      return;
    }
    stopRecorder(false);
    const userTurn: Turn = { id: crypto.randomUUID(), role: "user", content: question || files.map((file) => file.name).join("، ") };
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
    scrollDown();
    if (!configured) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.unconfigured[locale], notice: true });
      return;
    }
    if (requireAccount && !signedIn) {
      push({ id: crypto.randomUUID(), role: "assistant", content: t.auth[locale], notice: true, login: true });
      return;
    }
    pendingRef.current = true;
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
          direct: data.direct,
          truncated: data.truncated,
          formula: data.formula,
          files: data.files,
          analysedColumns: data.analysedColumns,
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
      pendingRef.current = false;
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
          {turns.map((turn) => (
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
                {turn.role === "user" ? showMixed(turn.content) : renderAnswer(turn.content)}
                {turn.login && (
                  <Link href={loginHref} className="mt-3 inline-flex rounded-full bg-molecule-700 px-4 py-2 text-sm font-bold text-white hover:bg-molecule-800">
                    {t.signIn[locale]}
                  </Link>
                )}
              </div>
              {turn.role === "assistant" && !!turn.analysedColumns && (
                <p className="mt-2 text-xs text-muted">{t.analysed[locale].replace("{n}", String(turn.analysedColumns))}</p>
              )}
              {turn.role === "assistant" && !!turn.files?.length && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {turn.files.map((file) => (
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
                  <span className="text-xs text-muted">{t.download.hint[locale]}</span>
                </div>
              )}
              {turn.role === "assistant" && !turn.notice && persianVoice && (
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
                    const utter = new SpeechSynthesisUtterance(spoken);
                    utter.voice = persianVoice;
                    utter.lang = persianVoice.lang || "fa-IR";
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
                  onClick={() => void send(t.continueAnswer[locale])}
                >
                  {t.continueAnswer[locale]}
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
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(text);
                }
              }}
              className="min-h-11 flex-1 resize-y rounded-2xl border border-line bg-paper px-4 py-2 text-sm leading-7 outline-none focus:border-molecule-500 disabled:opacity-60"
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
              <button type="button" className="inline-flex items-center gap-1 font-semibold text-molecule-700 hover:underline" onClick={() => { stopRecorder(false); window.speechSynthesis?.cancel(); setSpeakingId(null); setVoiceError(""); setVoiceNote(""); setTurns([]); setLeft(null); }}>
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
