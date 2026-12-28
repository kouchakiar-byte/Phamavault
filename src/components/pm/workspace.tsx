"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import "./pm.css";
import type { Locale } from "@/i18n/config";
import { isolateLatin } from "@/lib/bidi";
import { pmCreate, pmDelete, pmSave, pmShare } from "@/lib/pm/actions";
import {
  dissolutionFactors,
  gregorianToJalali,
  isoOf,
  latinDigits,
  parseISO,
  parseJalali,
  parseNumber,
  percentWw,
  pullKey,
  rpn,
  rpnBand,
  stabilitySchedule,
  sumMg,
  toJalaliString,
} from "@/lib/pm/calc";
import {
  CC_STATUSES,
  COLS,
  DOC_SECTIONS,
  LEVELS,
  RAGS,
  STAGES,
  blankDoc,
  changeCounts,
  docsPercent,
  percentOf,
  projectPercent,
  upcomingOf,
  type Change,
  type ClientProject,
  type Col,
  type Level,
  type ProjectDoc,
  type Rag,
  type Trial,
} from "@/lib/pm/model";
import { sampleProjects } from "@/lib/pm/sample";

const MONTHS = {
  fa: ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"],
  en: ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"],
};
const WEEK = {
  fa: ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

const ragHex = (rag: Rag) => (rag === "green" ? "#34d399" : rag === "amber" ? "#fbbf24" : "#f87171");
const levelHex = (level: Level) => (level === "high" ? "#f87171" : level === "mid" ? "#fbbf24" : "#34d399");
const colHex = (col: Col) => (col === "todo" ? "#60a5fa" : col === "doing" ? "#fbbf24" : "#34d399");
const ccHex = (status: Change["status"]) => (status === "approved" || status === "done" ? "#34d399" : status === "rejected" ? "#f87171" : status === "assessing" ? "#fbbf24" : "#60a5fa");
const compatHex = ["#6f87a0", "#34d399", "#fbbf24", "#f87171"];

type Tab = "dash" | "life" | "gantt" | "qbd" | "trials" | "f2" | "compat" | "risk" | "stab" | "kanban" | "cc" | "docs";

function Card({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div className={`pm-card ${onClick ? "pm-hover" : ""} ${className}`} onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => { if (e.key === "Enter") onClick(); } : undefined}>
      {children}
    </div>
  );
}
function Pill({ color, children }: { color: string; children: ReactNode }) {
  return <span className="pm-pill" style={{ color, background: `${color}22`, borderColor: `${color}55` }}>{children}</span>;
}
function Btn({ on, primary, children, onClick, disabled, type = "button" }: { on?: boolean; primary?: boolean; children: ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  return (
    <button type={type} disabled={disabled} data-on={on ? "1" : "0"} className={primary ? "pm-btn pm-btn-primary" : "pm-btn"} onClick={onClick}>
      {children}
    </button>
  );
}
function Bar({ pct }: { pct: number }) {
  return <div className="pm-bar"><span style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}
function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <label className="block text-[12.5px] text-[#9fb3c8]">{label}<div className="mt-1">{children}</div></label>;
}

export function Workspace({
  locale, today, persist, signedIn, initial, teams, loginHref, registerHref, buyHref,
}: {
  locale: Locale;
  today: string;
  persist: boolean;
  signedIn: boolean;
  initial: ClientProject[];
  teams: { id: string; label: string }[];
  loginHref: string;
  registerHref: string;
  buyHref: string;
}) {
  const fa = locale === "fa";
  const tx = (a: string, b: string) => (fa ? isolateLatin(a) : b);
  const show = (s: string) => (fa ? isolateLatin(s) : s);
  const [live, setLive] = useState(initial);
  const [demo, setDemo] = useState<ClientProject[] | null>(persist ? null : initial);
  const projects = demo ?? live;
  const [pid, setPid] = useState(projects[0]?.id ?? "");
  const [tab, setTab] = useState<Tab>("dash");
  const [notice, setNotice] = useState("");
  const [ragFilter, setRagFilter] = useState<"all" | Rag>("all");
  const [taskScope, setTaskScope] = useState<"project" | "all">("project");
  const [ccScope, setCcScope] = useState<"project" | "all">("all");
  const [openStage, setOpenStage] = useState(0);
  const [sortKey, setSortKey] = useState<"rpn" | "s" | "o" | "d" | "id">("rpn");
  const [riskEdit, setRiskEdit] = useState<string | null>(null);
  const [ccEdit, setCcEdit] = useState<string | null>(null);
  const [trialView, setTrialView] = useState("");
  const [cell, setCell] = useState<{ a: number; e: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const liveRef = useRef(live);
  const locks = useRef<Record<string, boolean>>({});
  const again = useRef<Record<string, boolean>>({});

  const activeId = projects.some((p) => p.id === pid) ? pid : (projects[0]?.id ?? "");
  const project = projects.find((p) => p.id === activeId);
  const doc = project?.doc;

  async function flush(id: string) {
    if (!persist || demo) return;
    if (locks.current[id]) {
      again.current[id] = true;
      return;
    }
    locks.current[id] = true;
    const current = liveRef.current.find((p) => p.id === id);
    if (current) {
      const res = await pmSave(id, current.doc, current.version);
      if (res.ok) {
        const bump = (list: ClientProject[]) => list.map((p) => (p.id === id ? { ...p, version: res.version } : p));
        liveRef.current = bump(liveRef.current);
        setLive(bump);
      }
      else if (res.error === "conflict") setNotice(tx("نسخه جدیدتری ذخیره شده است. صفحه را تازه کنید.", "A newer copy was saved. Reload the page."));
      else setNotice(tx("ذخیره انجام نشد.", "The project was not saved."));
    }
    locks.current[id] = false;
    if (again.current[id]) {
      again.current[id] = false;
      void flush(id);
    }
  }

  const timers = useRef<Record<string, number>>({});
  function patchId(id: string, fn: (d: ProjectDoc) => ProjectDoc) {
    const apply = (list: ClientProject[]) => list.map((p) => (p.id === id ? { ...p, doc: fn(p.doc) } : p));
    if (demo) setDemo((list) => (list ? apply(list) : list));
    else {
      const next = apply(liveRef.current);
      liveRef.current = next;
      setLive(next);
      window.clearTimeout(timers.current[id]);
      timers.current[id] = window.setTimeout(() => void flush(id), 700);
    }
  }
  const patch = (fn: (d: ProjectDoc) => ProjectDoc) => { if (project) patchId(project.id, fn); };

  const openTasks = projects.reduce((n, p) => n + p.doc.tasks.filter((task) => task.col !== "done").length, 0);
  const avgProgress = projects.length ? Math.round(projects.reduce((n, p) => n + projectPercent(p.doc.done), 0) / projects.length) : 0;
  const kpis = [
    { label: tx("پروژه‌های فعال", "Active projects"), value: String(projects.length), color: "#2dd4bf" },
    { label: tx("میانگین پیشرفت", "Mean progress"), value: `${avgProgress}%`, color: "#60a5fa" },
    { label: tx("پروژه در وضعیت قرمز", "Red projects"), value: String(projects.filter((p) => p.doc.rag === "red").length), color: "#f87171" },
    { label: tx("وظایف باز", "Open tasks"), value: String(openTasks), color: "#fbbf24" },
  ];

  const dues = useMemo(() => upcomingOf(projects, today), [projects, today]);
  const counts = useMemo(() => changeCounts(projects), [projects]);

  const tabs: { key: Tab; fa: string; en: string }[] = [
    { key: "dash", fa: "داشبورد پروژه‌ها", en: "Dashboard" },
    { key: "life", fa: "چرخه توسعه", en: "Lifecycle" },
    { key: "gantt", fa: "زمان‌بندی", en: "Timeline" },
    { key: "qbd", fa: "QbD", en: "QbD" },
    { key: "trials", fa: "دفتر آزمایش‌های فرمولاسیون", en: "Formulation trials" },
    { key: "f2", fa: "محاسبه‌گر f2", en: "f2 calculator" },
    { key: "compat", fa: "ماتریس سازگاری", en: "Compatibility" },
    { key: "risk", fa: "ارزیابی ریسک FMEA", en: "FMEA" },
    { key: "stab", fa: "تقویم پایداری", en: "Stability" },
    { key: "kanban", fa: "وظایف تیم", en: "Team tasks" },
    { key: "cc", fa: "Change Control", en: "Change control" },
    { key: "docs", fa: "مدارک CTD", en: "CTD documents" },
  ];

  const ragLabel = (rag: Rag) => tx(rag === "green" ? "سبز" : rag === "amber" ? "زرد" : "قرمز", rag === "green" ? "Green" : rag === "amber" ? "Amber" : "Red");
  const levelLabel = (level: Level) => tx(level === "high" ? "بالا" : level === "mid" ? "متوسط" : "پایین", level === "high" ? "High" : level === "mid" ? "Medium" : "Low");
  const colLabel = (col: Col) => tx(col === "todo" ? "برای انجام" : col === "doing" ? "در حال انجام" : "انجام‌شده", col === "todo" ? "To do" : col === "doing" ? "In progress" : "Done");
  const ccLabel = (status: Change["status"]) => tx(
    status === "proposed" ? "پیشنهادشده" : status === "assessing" ? "در حال ارزیابی" : status === "approved" ? "تأییدشده" : status === "rejected" ? "ردشده" : "اجراشده",
    status === "proposed" ? "Proposed" : status === "assessing" ? "Under assessment" : status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Implemented",
  );
  const compatLabel = (n: number) => tx(["ثبت‌نشده", "سازگار", "نیازمند بررسی", "ناسازگار"][n] ?? "ثبت‌نشده", ["Not recorded", "Compatible", "Needs review", "Incompatible"][n] ?? "Not recorded");
  const kindLabel = (kind: "milestone" | "pull" | "task") => tx(kind === "milestone" ? "نقطه عطف" : kind === "pull" ? "برداشت پایداری" : "وظیفه", kind === "milestone" ? "Milestone" : kind === "pull" ? "Stability pull" : "Task");

  function jalaliLong(iso: string) {
    const g = parseISO(iso);
    if (!g) return iso;
    const j = gregorianToJalali(g.y, g.m, g.d);
    return `${j.d} ${MONTHS[locale][j.m - 1]} ${j.y}`;
  }
  function weekday(iso: string) {
    const g = parseISO(iso);
    if (!g) return "";
    return WEEK[locale][new Date(Date.UTC(g.y, g.m - 1, g.d)).getUTCDay()];
  }
  function pullLabel(kind: "long" | "acc", month: number) {
    const cond = kind === "long" ? "Long-term" : "Accelerated";
    return tx(`برداشت ${cond}، ماه ${month}`, `${cond} pull, month ${month}`);
  }

  async function onCreate(form: FormData) {
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    setBusy(true);
    const doc = blankDoc({ name, form: String(form.get("form") ?? ""), kind: String(form.get("kind") ?? ""), owner: String(form.get("owner") ?? "") });
    const res = await pmCreate(doc);
    setBusy(false);
    if (!res.ok || !("project" in res)) {
      setNotice(tx("پروژه ساخته نشد.", "The project was not created."));
      return;
    }
    liveRef.current = [res.project, ...liveRef.current];
    setLive(liveRef.current);
    setPid(res.project.id);
    setDemo(null);
  }

  async function onDelete(id: string) {
    setBusy(true);
    const res = await pmDelete(id);
    setBusy(false);
    if (!res.ok) {
      setNotice(tx("حذف انجام نشد.", "The project was not deleted."));
      return;
    }
    liveRef.current = liveRef.current.filter((p) => p.id !== id);
    setLive(liveRef.current);
  }

  async function onShare(id: string, shareSub: string | null) {
    const res = await pmShare(id, shareSub);
    if (!res.ok) {
      setNotice(tx("اشتراک‌گذاری انجام نشد. فقط اعضای یک اشتراک تیمی فعال می‌توانند به پروژه دسترسی داشته باشند.", "Sharing did not change. Only members of an active team subscription can be given access."));
      return;
    }
    liveRef.current = liveRef.current.map((p) => (p.id === id ? { ...p, shareSub: res.shareSub } : p));
    setLive(liveRef.current);
  }

  const writing = persist && !demo;

  return (
    <div className="pm-app px-3 py-4 pb-10 sm:px-6">
      <div className="mx-auto max-w-[1180px]">
        {demo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#fbbf24] bg-[#fbbf24]/10 px-4 py-3">
            <p className="text-sm leading-7">{signedIn ? tx("این داده نمونه است و در حساب شما ذخیره نمی‌شود.", "This is sample data and it is not saved to your account.") : tx("این داده‌ها نمونه‌اند و ذخیره نمی‌شوند. برای ساخت پروژه خود وارد شوید.", "This is sample data and it is not saved. Sign in to create your own project.")}</p>
            <span className="flex flex-wrap gap-2">
              <Link href={registerHref} className="pm-btn pm-btn-primary">{tx("ثبت‌نام", "Register")}</Link>
              <Link href={loginHref} className="pm-btn">{tx("ورود", "Sign in")}</Link>
              <Link href={buyHref} className="pm-btn">{tx("اشتراک", "Subscribe")}</Link>
              {persist && <Btn onClick={() => setDemo(null)}>{tx("بازگشت به پروژه‌های من", "Back to my projects")}</Btn>}
            </span>
          </div>
        )}
        {notice && <p className="mb-3 text-sm text-[#fbbf24]" role="status">{notice}</p>}

        <header className="relative isolate mb-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl bg-[#07111f] px-5 py-8">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[url('/pv-projects.webp')] bg-cover bg-[position:32%_center] opacity-35 ltr:-scale-x-100" />
          <div>
            <p className="text-xs font-bold text-[#2dd4bf]" dir="ltr">PharmaVault · R&D</p>
            <h1 className="text-2xl font-extrabold">{tx("مدیریت پروژه", "Project management")}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill color="#2dd4bf">ICH Q8 · Q9 · Q10</Pill>
            <Pill color="#60a5fa">CTD Module 3</Pill>
          </div>
        </header>

        <div className="pm-grid4 mb-4">
          {kpis.map((k) => (
            <div key={k.label} className="pm-card relative overflow-hidden !p-3.5">
              <span className="absolute inset-y-0 start-0 w-1" style={{ background: k.color }} />
              <div className="text-xs text-[#9fb3c8]">{k.label}</div>
              <div className="mt-1 text-2xl font-extrabold">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="pm-tabs mb-3" role="tablist">
          {tabs.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} data-on={tab === item.key ? "1" : "0"} className="pm-btn shrink-0 rounded-full" onClick={() => setTab(item.key)}>
              {tx(item.fa, item.en)}
            </button>
          ))}
        </div>

        {tab !== "dash" && tab !== "f2" && projects.length > 0 && (
          <Card className="mb-3 !p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[#9fb3c8]">{tx("پروژه فعال", "Active project")}</span>
              {projects.map((p) => (
                <Btn key={p.id} on={p.id === project?.id} onClick={() => { setPid(p.id); setOpenStage(p.doc.stage); }}>{show(shortName(p.doc.name))}</Btn>
              ))}
            </div>
          </Card>
        )}

        {tab === "dash" && (
          <div className="pm-dash pm-fade">
            <div>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-lg font-bold">{tx("داشبورد پروژه‌ها", "Project dashboard")}</h2>
                <div className="flex flex-wrap gap-1">
                  {(["all", ...RAGS] as const).map((f) => (
                    <Btn key={f} on={ragFilter === f} onClick={() => setRagFilter(f)}>{f === "all" ? tx("همه", "All") : ragLabel(f)}</Btn>
                  ))}
                </div>
              </div>
              <div className="pm-cards">
                {projects.filter((p) => ragFilter === "all" || p.doc.rag === ragFilter).map((p) => {
                  const pct = projectPercent(p.doc.done);
                  return (
                    <Card key={p.id} onClick={() => { setPid(p.id); setOpenStage(p.doc.stage); setTab("life"); }}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold leading-7">{show(p.doc.name)}</div>
                        <Pill color={ragHex(p.doc.rag)}>{ragLabel(p.doc.rag)}</Pill>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {p.doc.form && <Pill color="#60a5fa">{show(p.doc.form)}</Pill>}
                        {p.doc.kind && <Pill color="#a78bfa">{show(p.doc.kind)}</Pill>}
                        {p.shareSub && <Pill color="#2dd4bf">{tx("مشترک با تیم", "Shared with team")}</Pill>}
                      </div>
                      <div className="mt-3 flex justify-between text-sm">
                        <span className="text-[#9fb3c8]">{tx("مرحله فعلی", "Current stage")}: {tx(STAGES[p.doc.stage].fa, STAGES[p.doc.stage].en)}</span>
                        <span className="font-bold text-[#2dd4bf]">{pct}%</span>
                      </div>
                      <div className="mt-1"><Bar pct={pct} /></div>
                      <div className="mt-2 flex gap-1">
                        {STAGES.map((s, i) => {
                          const sp = percentOf(p.doc.done[i] ?? []);
                          return <span key={s.en} title={tx(s.fa, s.en)} className="h-1.5 flex-1 rounded" style={{ background: sp === 100 ? "#14b8a6" : sp > 0 ? "#14b8a666" : "#0a1828" }} />;
                        })}
                      </div>
                      <div className="mt-3 space-y-1 text-sm text-[#9fb3c8]">
                        <div>{tx("مسئول", "Owner")}: <span className="text-[#e6eef7]">{show(p.doc.owner) || "—"}</span></div>
                        <div>{tx("نقطه عطف بعدی", "Next milestone")}: <span className="text-[#e6eef7]">{show(p.doc.milestone) || "—"}</span> {p.doc.due && <span className="text-[#6f87a0]">· {jalaliLong(p.doc.due)} · <span dir="ltr">{p.doc.due}</span></span>}</div>
                      </div>
                    </Card>
                  );
                })}
              </div>
              {writing && project?.role === "owner" && (
                <Card className="mt-3">
                  <h3 className="mb-2 font-bold">{tx("شناسنامه پروژه فعال", "Active project record")}</h3>
                  <Identity doc={project.doc} tx={tx} onChange={(fn) => patch(fn)} />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {teams.length > 0 && (
                      <label className="text-xs text-[#9fb3c8]">
                        {tx("اشتراک با تیم", "Share with team")}
                        <select className="pm-input mt-1" value={project.shareSub ?? ""} onChange={(e) => void onShare(project.id, e.target.value || null)}>
                          <option value="">{tx("فقط خودم", "Only me")}</option>
                          {teams.map((t) => <option key={t.id} value={t.id}>{tx(`تیم ${t.label || t.id}`, `Team of ${t.label || t.id}`)}</option>)}
                        </select>
                      </label>
                    )}
                    <Btn onClick={() => void onDelete(project.id)} disabled={busy}>{tx("حذف پروژه", "Delete project")}</Btn>
                  </div>
                </Card>
              )}
              {writing && (
                <Card className="mt-3">
                  <h3 className="mb-2 font-bold">{tx("پروژه جدید", "New project")}</h3>
                  <form className="pm-2" action={(fd) => void onCreate(fd)}>
                    <Field label={tx("نام پروژه", "Project name")}><input name="name" required className="pm-input" /></Field>
                    <Field label={tx("شکل دارویی", "Dosage form")}><input name="form" className="pm-input" /></Field>
                    <Field label={tx("نوع", "Type")}><input name="kind" className="pm-input" /></Field>
                    <Field label={tx("مسئول", "Owner")}><input name="owner" className="pm-input" /></Field>
                    <Btn primary type="submit" disabled={busy}>{tx("ساخت پروژه", "Create project")}</Btn>
                  </form>
                </Card>
              )}
              {persist && !demo && (
                <div className="mt-3">
                  <Btn onClick={() => { setDemo(sampleProjects(today, locale)); setTab("dash"); }}>{tx("مشاهده داده نمونه", "View sample data")}</Btn>
                </div>
              )}
            </div>
            <div className="grid content-start gap-3">
              <Card>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-bold">{tx("سررسیدهای نزدیک", "Upcoming deadlines")}</h3>
                  <Pill color="#2dd4bf">{tx(`${dues.length} مورد`, `${dues.length} items`)}</Pill>
                </div>
                <p className="mb-2 text-xs leading-6 text-[#9fb3c8]">{tx(`30 روز آینده از ${jalaliLong(today)}`, `Next 30 days from ${today}`)}</p>
                <div className="grid gap-2">
                  {dues.map((d) => {
                    const pr = projects.find((p) => p.id === d.projectId);
                    const title = d.kind === "pull" && d.pull && d.month !== undefined ? pullLabel(d.pull, d.month) : show(d.title);
                    return (
                      <div key={`${d.projectId}-${d.kind}-${d.date}-${d.title}`} className="flex gap-2 rounded-xl border border-white/10 bg-white/5 p-2">
                        <span className="w-1 rounded" style={{ background: d.kind === "milestone" ? "#fbbf24" : d.kind === "pull" ? "#2dd4bf" : "#60a5fa" }} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold leading-6">{title}</div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <Pill color={d.kind === "milestone" ? "#fbbf24" : d.kind === "pull" ? "#2dd4bf" : "#60a5fa"}>{kindLabel(d.kind)}</Pill>
                            <span className="text-xs text-[#6f87a0]">{pr ? show(shortName(pr.doc.name)) : ""}</span>
                          </div>
                          <div className="mt-1 text-xs text-[#9fb3c8]">{jalaliLong(d.date)} · <span dir="ltr">{d.date}</span></div>
                        </div>
                        <div className="text-center text-lg font-extrabold text-[#2dd4bf]">{d.days === 0 ? tx("امروز", "Today") : d.days}</div>
                      </div>
                    );
                  })}
                  {dues.length === 0 && <p className="text-sm text-[#9fb3c8]">{tx("در 30 روز آینده سررسیدی ثبت نشده است.", "No deadline falls in the next 30 days.")}</p>}
                </div>
              </Card>
              <Card>
                <h3 className="mb-2 font-bold">{tx("وضعیت Change Control", "Change control status")}</h3>
                <div className="grid gap-1">
                  {CC_STATUSES.map((s) => (
                    <div key={s} className="flex justify-between rounded-lg bg-white/5 px-2 py-1.5 text-sm">
                      <span className="text-[#9fb3c8]">{ccLabel(s)}</span>
                      <span className="font-bold" style={{ color: ccHex(s) }}>{counts[s]}</span>
                    </div>
                  ))}
                </div>
                <Btn onClick={() => setTab("cc")}>{tx("مشاهده دفتر Change Control", "Open the change-control log")}</Btn>
              </Card>
            </div>
          </div>
        )}

        {tab === "life" && doc && (
          <div className="pm-fade">
            <h2 className="mb-1 text-lg font-bold">{tx("چرخه توسعه فرآورده", "Product development lifecycle")}</h2>
            <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{show(doc.name)}</p>
            <Card className="mb-3">
              <div className="mb-1 flex justify-between text-sm"><span>{tx("پیشرفت کل پروژه", "Overall progress")}</span><span className="font-bold text-[#2dd4bf]">{projectPercent(doc.done)}%</span></div>
              <Bar pct={projectPercent(doc.done)} />
              <div className="pm-scroll mt-4">
                <div className="flex min-w-[760px] gap-1.5">
                  {STAGES.map((s, i) => {
                    const sp = percentOf(doc.done[i] ?? []);
                    return (
                      <button key={s.en} type="button" onClick={() => setOpenStage(i)} className="flex-1 rounded-xl border px-1 py-2 text-center" style={{ borderColor: i === openStage ? "#14b8a6" : "#1d3550", background: i === openStage ? "rgba(20,184,166,0.14)" : "#0f2034" }}>
                        <div className="mx-auto mb-1 flex size-7 items-center justify-center rounded-full text-xs font-extrabold" style={{ background: sp === 100 ? "#14b8a6" : "#0a1828", color: sp === 100 ? "#04211d" : "#9fb3c8" }}>{sp === 100 ? "✓" : i + 1}</div>
                        <div className="text-xs font-semibold leading-5">{tx(s.fa, s.en)}</div>
                        <div className="text-[11px] text-[#2dd4bf]">{sp}%</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">{openStage + 1}. {tx(STAGES[openStage].fa, STAGES[openStage].en)}</div>
                  <div className="text-xs text-[#6f87a0]" dir="ltr">{STAGES[openStage].en}</div>
                </div>
                <Pill color="#2dd4bf">{(doc.done[openStage] ?? []).filter(Boolean).length} / {STAGES[openStage].items.length}</Pill>
              </div>
              <div className="grid gap-2">
                {STAGES[openStage].items.map((item, i) => {
                  const on = Boolean(doc.done[openStage]?.[i]);
                  return (
                    <button key={item.en} type="button" className="pm-check" data-on={on ? "1" : "0"} onClick={() => patch((d) => ({ ...d, done: d.done.map((row, si) => (si === openStage ? row.map((v, ii) => (ii === i ? !v : v)) : row)) }))}>
                      <span className="pm-box">{on ? "✓" : ""}</span>
                      <span className={on ? "text-[#9fb3c8] line-through" : ""}>{tx(item.fa, item.en)}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {tab === "gantt" && doc && <Gantt doc={doc} tx={tx} />}
        {tab === "qbd" && doc && <Qbd doc={doc} tx={tx} show={show} levelLabel={levelLabel} patch={patch} />}
        {tab === "trials" && doc && <Trials doc={doc} tx={tx} show={show} trialView={trialView || doc.trials[0]?.id || ""} setTrialView={setTrialView} patch={patch} />}
        {tab === "f2" && doc && <F2Panel doc={doc} tx={tx} patch={patch} />}
        {tab === "compat" && doc && <Compat doc={doc} tx={tx} show={show} cell={cell} setCell={setCell} compatLabel={compatLabel} patch={patch} />}
        {tab === "risk" && doc && <Risks doc={doc} tx={tx} show={show} sortKey={sortKey} setSortKey={setSortKey} edit={riskEdit} setEdit={setRiskEdit} levelLabel={levelLabel} patch={patch} />}
        {tab === "stab" && doc && project && <Stability key={`${project.id}:${doc.stabStart}`} doc={doc} tx={tx} locale={locale} jalaliLong={jalaliLong} weekday={weekday} patch={patch} />}
        {tab === "kanban" && (
          <Kanban projects={projects} pid={project?.id ?? ""} scope={taskScope} setScope={setTaskScope} tx={tx} show={show} colLabel={colLabel} patchId={patchId} today={today} />
        )}
        {tab === "cc" && (
          <ChangeLog projects={projects} pid={project?.id ?? ""} scope={ccScope} setScope={setCcScope} tx={tx} show={show} ccLabel={ccLabel} levelLabel={levelLabel} edit={ccEdit} setEdit={setCcEdit} patchId={patchId} today={today} />
        )}
        {tab === "docs" && doc && <Docs doc={doc} tx={tx} patch={patch} />}

        {!doc && tab !== "dash" && <p className="text-sm text-[#9fb3c8]">{tx("هنوز پروژه‌ای نیست. از داشبورد یک پروژه بسازید.", "There is no project yet. Create one from the dashboard.")}</p>}

        <footer className="mt-8 border-t border-[#1d3550] pt-4 text-xs leading-7 text-[#9fb3c8]">
          <div className="font-bold text-[#e6eef7]">{tx("مبانی", "Basis")}</div>
          <p dir="ltr">
            ICH Q8(R2) Pharmaceutical Development · ICH Q9(R1) Quality Risk Management · ICH Q10 Pharmaceutical Quality System · ICH Q1A(R2) Stability Testing of New Drug Substances and Products (legacy calendar template) · ICH Q1 (2026, Step 4; regional implementation applies) · ICH M4Q · FDA Guidance for Industry: Dissolution Testing of Immediate Release Solid Oral Dosage Forms (1997) · EMA CPMP/EWP/QWP/1401/98 Rev. 1 Guideline on the Investigation of Bioequivalence
          </p>
          <p>{tx("آستانه‌های رنگی RPN، قرارداد همین فضای کار هستند و حد رگولاتوری نیستند. وضعیت خانه‌های ماتریس سازگاری فقط داده ثبت‌شده توسط کاربر است.", "RPN colour thresholds belong to this workspace and are not regulatory limits. Compatibility-matrix cells show only what the user recorded.")}</p>
        </footer>
      </div>
    </div>
  );
}

function shortName(name: string) {
  return name.replace(/^توسعه /, "").replace(/ – نمونه$/, "").replace(/ – sample$/, "");
}

function Identity({ doc, tx, onChange }: { doc: ProjectDoc; tx: (a: string, b: string) => string; onChange: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const set = <K extends keyof ProjectDoc>(key: K, value: ProjectDoc[K]) => onChange((d) => ({ ...d, [key]: value }));
  return (
    <div className="pm-2">
      <Field label={tx("نام", "Name")}><input className="pm-input" value={doc.name} onChange={(e) => set("name", e.target.value)} /></Field>
      <Field label={tx("شکل دارویی", "Dosage form")}><input className="pm-input" value={doc.form} onChange={(e) => set("form", e.target.value)} /></Field>
      <Field label={tx("نوع", "Type")}><input className="pm-input" value={doc.kind} onChange={(e) => set("kind", e.target.value)} /></Field>
      <Field label={tx("مسئول", "Owner")}><input className="pm-input" value={doc.owner} onChange={(e) => set("owner", e.target.value)} /></Field>
      <Field label={tx("نقطه عطف بعدی", "Next milestone")}><input className="pm-input" value={doc.milestone} onChange={(e) => set("milestone", e.target.value)} /></Field>
      <Field label={tx("تاریخ نقطه عطف", "Milestone date")}><input type="date" className="pm-input" value={doc.due} onChange={(e) => set("due", e.target.value)} /></Field>
      <Field label={tx("وضعیت RAG", "RAG status")}>
        <select className="pm-input" value={doc.rag} onChange={(e) => set("rag", e.target.value as Rag)}>
          {RAGS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </Field>
      <Field label={tx("مرحله فعلی", "Current stage")}>
        <select className="pm-input" value={doc.stage} onChange={(e) => set("stage", Number(e.target.value))}>
          {STAGES.map((s, i) => <option key={s.en} value={i}>{tx(s.fa, s.en)}</option>)}
        </select>
      </Field>
      <Field label={tx("شروع پروژه", "Project start")}><input type="date" className="pm-input" value={doc.start} onChange={(e) => set("start", e.target.value)} /></Field>
      <Field label={tx("طول زمان‌بندی (ماه)", "Timeline length (months)")}><input type="number" min={6} max={48} className="pm-input" value={doc.span} onChange={(e) => set("span", Number(e.target.value) || 20)} /></Field>
    </div>
  );
}

function Gantt({ doc, tx }: { doc: ProjectDoc; tx: (a: string, b: string) => string }) {
  const span = doc.span || 20;
  const milestones = doc.milestones.length ? doc.milestones : [];
  return (
    <div>
      <h2 className="mb-1 text-lg font-bold">{tx("نمودار زمان‌بندی (Gantt)", "Gantt timeline")}</h2>
      <p className="mb-3 text-sm text-[#9fb3c8]">{showStart(doc, tx)}</p>
      <Card>
        <div className="pm-scroll">
          <div className="min-w-[720px]">
            <div className="mb-1 flex">
              <div className="w-48 shrink-0" />
              <div className="flex flex-1">
                {Array.from({ length: span }, (_, i) => <div key={i} className="flex-1 text-center text-[10px] text-[#6f87a0]">{i + 1}</div>)}
              </div>
            </div>
            {STAGES.map((s, i) => {
              const scale = span / 20;
              const a = s.months[0] * scale;
              const b = s.months[1] * scale;
              const sp = percentOf(doc.done[i] ?? []);
              return (
                <div key={s.en} className="flex items-center border-t border-[#173049] py-1">
                  <div className="w-48 shrink-0 pe-2 text-xs">{tx(s.fa, s.en)}</div>
                  <div className="relative h-6 flex-1">
                    <div className="absolute inset-y-1 overflow-hidden rounded-md border border-[#14b8a666] bg-[#0a1828]" style={{ insetInlineStart: `${(a / span) * 100}%`, width: `${((b - a) / span) * 100}%` }}>
                      <div className="h-full bg-gradient-to-r from-[#14b8a6] to-[#2dd4bf]" style={{ width: `${sp}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center border-t border-[#173049] py-2">
              <div className="w-48 shrink-0 text-xs text-[#9fb3c8]">{tx("نقاط عطف", "Milestones")}</div>
              <div className="relative h-6 flex-1">
                {milestones.map((ms) => (
                  <span key={`${ms.month}-${ms.label}`} title={ms.label} className="absolute top-1.5 size-3 rotate-45 rounded-sm bg-[#fbbf24]" style={{ insetInlineStart: `calc(${(ms.month / span) * 100}% - 6px)` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 grid gap-1">
          {milestones.map((ms) => (
            <div key={`${ms.month}-${ms.label}`} className="flex justify-between rounded-lg border border-[#173049] bg-[#0f2034] px-2 py-1.5 text-sm">
              <span>{ms.label}</span>
              <span className="text-[#fbbf24]">{tx(`ماه ${Math.round(ms.month)}`, `Month ${Math.round(ms.month)}`)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
function showStart(doc: ProjectDoc, tx: (a: string, b: string) => string) {
  if (!doc.start) return tx("تاریخ شروع پروژه را در شناسنامه وارد کنید.", "Enter the project start on the project record.");
  return tx(`شروع ${toJalaliString(doc.start)} (${doc.start})`, `Start ${doc.start} (${toJalaliString(doc.start)})`);
}

function Qbd({ doc, tx, show, levelLabel, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; show: (s: string) => string; levelLabel: (l: Level) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  return (
    <div>
      <h2 className="mb-1 text-lg font-bold">Quality by Design (QbD)</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("جدول‌ها متعلق به همین پروژه هستند. مقادیر نمونه باید با داده توسعه همان فرآورده جایگزین شوند.", "These tables belong to this project. Sample values must be replaced with this product's development data.")}</p>
      <Card className="mb-3">
        <h3 className="mb-2 font-bold" dir="ltr">QTPP — Quality Target Product Profile</h3>
        <div className="pm-scroll">
          <table className="pm-table min-w-[560px]">
            <thead><tr><th>{tx("عنصر", "Element")}</th><th>{tx("هدف", "Target")}</th><th>{tx("توجیه", "Justification")}</th><th /></tr></thead>
            <tbody>
              {doc.qtpp.map((row, i) => (
                <tr key={i}>
                  <td><input className="pm-input" dir="ltr" value={row.el} onChange={(e) => patch((d) => ({ ...d, qtpp: d.qtpp.map((r, j) => (j === i ? { ...r, el: e.target.value } : r)) }))} /></td>
                  <td><input className="pm-input" value={row.target} onChange={(e) => patch((d) => ({ ...d, qtpp: d.qtpp.map((r, j) => (j === i ? { ...r, target: e.target.value } : r)) }))} /></td>
                  <td><input className="pm-input" value={row.why} onChange={(e) => patch((d) => ({ ...d, qtpp: d.qtpp.map((r, j) => (j === i ? { ...r, why: e.target.value } : r)) }))} /></td>
                  <td><Btn onClick={() => patch((d) => ({ ...d, qtpp: d.qtpp.filter((_, j) => j !== i) }))}>×</Btn></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Btn onClick={() => patch((d) => ({ ...d, qtpp: [...d.qtpp, { el: "QTPP", target: "", why: "" }] }))}>{tx("افزودن ردیف", "Add row")}</Btn>
      </Card>
      <div className="pm-2">
        <Card>
          <h3 className="mb-2 font-bold" dir="ltr">CQA — Critical Quality Attributes</h3>
          <div className="grid gap-2">
            {doc.cqas.map((row, i) => (
              <div key={i} className="rounded-xl border border-[#173049] bg-[#0f2034] p-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <input className="pm-input" dir="ltr" value={row.name} onChange={(e) => patch((d) => ({ ...d, cqas: d.cqas.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)) }))} />
                  <select className="pm-input max-w-40" value={row.level} onChange={(e) => patch((d) => ({ ...d, cqas: d.cqas.map((r, j) => (j === i ? { ...r, level: e.target.value as Level } : r)) }))}>
                    {LEVELS.map((l) => <option key={l} value={l}>{levelLabel(l)}</option>)}
                  </select>
                </div>
                <input className="pm-input mt-2" value={row.note} onChange={(e) => patch((d) => ({ ...d, cqas: d.cqas.map((r, j) => (j === i ? { ...r, note: e.target.value } : r)) }))} />
                <p className="mt-1 text-xs text-[#9fb3c8]">{show(row.note)}</p>
              </div>
            ))}
          </div>
          <Btn onClick={() => patch((d) => ({ ...d, cqas: [...d.cqas, { name: "CQA", level: "mid", note: "" }] }))}>{tx("افزودن CQA", "Add CQA")}</Btn>
        </Card>
        <Card>
          <h3 className="mb-2 font-bold">CPP — Critical Process Parameters</h3>
          <div className="grid gap-2">
            {doc.cpps.map((row, i) => (
              <div key={i} className="rounded-xl border border-[#173049] bg-[#0f2034] p-2">
                <input className="pm-input" value={row.cpp} onChange={(e) => patch((d) => ({ ...d, cpps: d.cpps.map((r, j) => (j === i ? { ...r, cpp: e.target.value } : r)) }))} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <input className="pm-input" dir="ltr" placeholder="Step" value={row.step} onChange={(e) => patch((d) => ({ ...d, cpps: d.cpps.map((r, j) => (j === i ? { ...r, step: e.target.value } : r)) }))} />
                  <input className="pm-input" dir="ltr" placeholder="CQA" value={row.cqa} onChange={(e) => patch((d) => ({ ...d, cpps: d.cpps.map((r, j) => (j === i ? { ...r, cqa: e.target.value } : r)) }))} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-6 text-[#6f87a0]">{tx("پیوند هر CPP با CQA مربوط، برای همین پروژه ثبت می‌شود.", "Each CPP is linked to a CQA of this project.")}</p>
          <Btn onClick={() => patch((d) => ({ ...d, cpps: [...d.cpps, { cpp: "", step: "", cqa: "" }] }))}>{tx("افزودن CPP", "Add CPP")}</Btn>
        </Card>
      </div>
    </div>
  );
}

function Trials({ doc, tx, show, trialView, setTrialView, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; show: (s: string) => string; trialView: string; setTrialView: (id: string) => void; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const trial = doc.trials.find((t) => t.id === trialView) ?? doc.trials[0];
  const compared = doc.trials.filter((t) => doc.compare.includes(t.id));
  const names: string[] = [];
  for (const t of compared) for (const g of t.ings) if (g.name && !names.includes(g.name)) names.push(g.name);
  const setTrial = (id: string, fn: (t: Trial) => Trial) => patch((d) => ({ ...d, trials: d.trials.map((t) => (t.id === id ? fn(t) : t)) }));
  return (
    <div className="pm-fade">
      <h2 className="mb-3 text-lg font-bold">{tx("دفتر آزمایش‌های فرمولاسیون", "Formulation trial log")}</h2>
      <div className="mb-3 flex flex-wrap gap-2">
        {doc.trials.map((t) => <Btn key={t.id} on={trial?.id === t.id} onClick={() => setTrialView(t.id)}>{t.id}</Btn>)}
        <Btn onClick={() => {
          const n = Math.max(0, ...doc.trials.map((t) => Number(t.id.replace(/\D/g, "")) || 0)) + 1;
          const id = `F${n}`;
          const src = doc.trials[doc.trials.length - 1];
          patch((d) => ({ ...d, trials: [...d.trials, { id, date: "", note: "", ings: src ? src.ings.map((g) => ({ ...g })) : [{ name: "", fn: "", mg: "" }], hardness: "", friability: "", disintegration: "", assay: "", diss: "" }], compare: [...d.compare, id] }));
          setTrialView(id);
        }}>{tx("افزودن آزمایش", "Add trial")}</Btn>
      </div>
      {trial && (
        <div className="pm-2 mb-3">
          <Card>
            <h3 className="mb-2 font-bold">{tx("ترکیب", "Composition")} <span dir="ltr">{trial.id}</span></h3>
            <div className="pm-scroll">
              <table className="pm-table min-w-[440px]">
                <thead><tr><th>{tx("ماده", "Ingredient")}</th><th>{tx("نقش", "Function")}</th><th>mg/unit</th><th>% w/w</th></tr></thead>
                <tbody>
                  {trial.ings.map((g, i) => {
                    const total = sumMg(trial.ings.map((x) => parseNumber(x.mg)));
                    const pct = percentWw(parseNumber(g.mg), total);
                    return (
                      <tr key={i}>
                        <td><input className="pm-input" value={g.name} onChange={(e) => setTrial(trial.id, (t) => ({ ...t, ings: t.ings.map((row, j) => (j === i ? { ...row, name: e.target.value } : row)) }))} /></td>
                        <td><input className="pm-input" dir="ltr" value={g.fn} onChange={(e) => setTrial(trial.id, (t) => ({ ...t, ings: t.ings.map((row, j) => (j === i ? { ...row, fn: e.target.value } : row)) }))} /></td>
                        <td><input className="pm-input" dir="ltr" value={g.mg} onChange={(e) => setTrial(trial.id, (t) => ({ ...t, ings: t.ings.map((row, j) => (j === i ? { ...row, mg: e.target.value } : row)) }))} /></td>
                        <td className="font-semibold text-[#2dd4bf]">{Number.isFinite(pct) ? pct.toFixed(2) : "—"}</td>
                      </tr>
                    );
                  })}
                  <tr>
                    <td colSpan={2} className="font-bold">{tx("جمع", "Total")}</td>
                    <td className="font-bold">{sumMg(trial.ings.map((x) => parseNumber(x.mg))) || "—"}</td>
                    <td className="font-bold text-[#2dd4bf]">100.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <Btn onClick={() => setTrial(trial.id, (t) => ({ ...t, ings: [...t.ings, { name: "", fn: "", mg: "" }] }))}>{tx("افزودن ماده", "Add ingredient")}</Btn>
            <Field label={tx("یادداشت", "Note")}><input className="pm-input" value={trial.note} onChange={(e) => setTrial(trial.id, (t) => ({ ...t, note: e.target.value }))} /></Field>
          </Card>
          <Card>
            <h3 className="mb-2 font-bold">{tx("نتایج کلیدی", "Key results")} <span dir="ltr">{trial.id}</span></h3>
            <div className="grid grid-cols-2 gap-2">
              {([
                ["hardness", tx("سختی (kp)", "Hardness (kp)")],
                ["friability", tx("Friability (%)", "Friability (%)")],
                ["disintegration", tx("زمان باز شدن (min)", "Disintegration (min)")],
                ["assay", tx("Assay (%)", "Assay (%)")],
                ["diss", tx("Dissolution در 30 min (%)", "Dissolution at 30 min (%)")],
              ] as const).map(([key, label]) => (
                <Field key={key} label={label}><input className="pm-input text-base font-bold" value={trial[key]} onChange={(e) => setTrial(trial.id, (t) => ({ ...t, [key]: e.target.value }))} /></Field>
              ))}
            </div>
            <p className="mt-2 text-xs leading-6 text-[#6f87a0]">{tx("حدود پذیرش از مونوگراف، QTPP و مشخصات داخلی همان فرآورده می‌آیند و اینجا ارزیابی نمی‌شوند.", "Acceptance criteria come from the monograph, the QTPP and the product specification. They are not judged here.")}</p>
          </Card>
        </div>
      )}
      <Card>
        <h3 className="mb-2 font-bold">{tx("مقایسه آزمایش‌ها", "Side-by-side comparison")}</h3>
        <div className="mb-2 flex flex-wrap gap-2">
          {doc.trials.map((t) => (
            <Btn key={t.id} on={doc.compare.includes(t.id)} onClick={() => patch((d) => ({ ...d, compare: d.compare.includes(t.id) ? d.compare.filter((x) => x !== t.id) : [...d.compare, t.id] }))}>{t.id}</Btn>
          ))}
        </div>
        {compared.length > 0 && (
          <div className="pm-scroll">
            <table className="pm-table min-w-[420px]">
              <thead><tr><th>{tx("پارامتر", "Parameter")}</th>{compared.map((t) => <th key={t.id} dir="ltr">{t.id}</th>)}</tr></thead>
              <tbody>
                {names.map((name) => (
                  <tr key={name}>
                    <td>{show(name)} (mg)</td>
                    {compared.map((t) => <td key={t.id}>{t.ings.find((g) => g.name === name)?.mg || "—"}</td>)}
                  </tr>
                ))}
                <tr>
                  <td className="font-bold">{tx("وزن واحد (mg)", "Unit weight (mg)")}</td>
                  {compared.map((t) => <td key={t.id} className="font-bold">{sumMg(t.ings.map((g) => parseNumber(g.mg))) || "—"}</td>)}
                </tr>
                {(["hardness", "friability", "disintegration", "assay", "diss"] as const).map((key) => (
                  <tr key={key}><td className="text-[#9fb3c8]">{key}</td>{compared.map((t) => <td key={t.id}>{t[key] || "—"}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function F2Panel({ doc, tx, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const points = doc.f2.map((r) => ({ t: parseNumber(r.t), r: parseNumber(r.r), x: parseNumber(r.x) })).filter((r) => Number.isFinite(r.t) && Number.isFinite(r.r) && Number.isFinite(r.x));
  const calc = dissolutionFactors(points);
  const setRow = (i: number, key: "t" | "r" | "x", value: string) => patch((d) => ({ ...d, f2: d.f2.map((row, j) => (j === i ? { ...row, [key]: value } : row)) }));
  return (
    <div className="pm-fade">
      <h2 className="mb-1 text-lg font-bold">{tx("محاسبه‌گر فاکتور تشابه (f2)", "Similarity factor (f2)")}</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("میانگین درصد انحلال فرآورده مرجع (R) و آزمون (T) را در زمان‌های یکسان وارد کنید.", "Enter the mean percent dissolved of the reference (R) and the test (T) at the same times.")}</p>
      <div className="pm-2">
        <Card>
          <table className="pm-table">
            <thead><tr><th>{tx("زمان (min)", "Time (min)")}</th><th>R (%)</th><th>T (%)</th><th /></tr></thead>
            <tbody>
              {doc.f2.map((row, i) => (
                <tr key={i}>
                  <td><input className="pm-input" dir="ltr" value={row.t} onChange={(e) => setRow(i, "t", e.target.value)} /></td>
                  <td><input className="pm-input" dir="ltr" value={row.r} onChange={(e) => setRow(i, "r", e.target.value)} /></td>
                  <td><input className="pm-input" dir="ltr" value={row.x} onChange={(e) => setRow(i, "x", e.target.value)} /></td>
                  <td><Btn onClick={() => patch((d) => ({ ...d, f2: d.f2.filter((_, j) => j !== i) }))}>×</Btn></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex gap-2">
            <Btn onClick={() => patch((d) => ({ ...d, f2: [...d.f2, { t: "", r: "", x: "" }] }))}>{tx("افزودن نقطه", "Add point")}</Btn>
          </div>
        </Card>
        <div className="grid content-start gap-3">
          <Card>
            {calc ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl border p-3" style={{ borderColor: calc.f2 >= 50 ? "#34d39988" : "#f8717188" }}>
                    <div className="text-xs text-[#9fb3c8]">f2</div>
                    <div className="text-3xl font-extrabold" style={{ color: calc.f2 >= 50 ? "#34d399" : "#f87171" }}>{calc.f2.toFixed(1)}</div>
                    <Pill color={calc.f2 >= 50 ? "#34d399" : "#f87171"}>{calc.f2 >= 50 ? tx("در محدوده راهنما، 50 تا 100", "Inside the guidance range, 50 to 100") : tx("کمتر از 50", "Below 50")}</Pill>
                  </div>
                  <div className="rounded-2xl border border-white/10 p-3">
                    <div className="text-xs text-[#9fb3c8]">f1</div>
                    <div className="text-3xl font-extrabold">{Number.isFinite(calc.f1) ? calc.f1.toFixed(1) : "—"}</div>
                    <Pill color={calc.f1 <= 15 ? "#34d399" : "#fbbf24"}>{calc.f1 <= 15 ? tx("در محدوده راهنما، 0 تا 15", "Inside the guidance range, 0 to 15") : tx("بیش از 15", "Above 15")}</Pill>
                  </div>
                </div>
                <p dir="ltr" className="mt-2 font-mono text-[11px] text-[#6f87a0]">f2 = 50·log10([1 + (1/n)·Σ(R − T)²]^(−0.5)·100) · n = {calc.n}</p>
              </>
            ) : <p className="text-sm text-[#9fb3c8]">{tx("حداقل یک نقطه با زمان بزرگ‌تر از صفر وارد کنید.", "Enter at least one point with time greater than zero.")}</p>}
          </Card>
          <Card>
            <h3 className="mb-2 font-bold">{tx("پروفایل انحلال", "Dissolution profile")}</h3>
            <Profile rows={points.slice().sort((a, b) => a.t - b.t)} />
            <div className="mt-1 flex gap-3 text-xs text-[#9fb3c8]">
              <span className="text-[#2dd4bf]">R</span>
              <span className="text-[#fbbf24]">T</span>
              <span>{tx("خط 85%", "85% line")}</span>
            </div>
          </Card>
        </div>
      </div>
      <Card className="mt-3">
        <h3 className="mb-2 font-bold">{tx("شرایط استفاده از f2", "Conditions for using f2")}</h3>
        <ul className="grid gap-1 text-sm leading-7">
          <li>{calc?.atLeast3 ? "✓" : "!"} {tx(`حداقل 3 نقطه زمانی، بدون زمان صفر: ${calc?.n ?? 0} نقطه.`, `At least 3 time points, excluding zero: ${calc?.n ?? 0} entered.`)}</li>
          <li>{calc?.singlePointAbove85 ? "✓" : "!"} {tx(`فقط یک نقطه با انحلال بیش از 85% در هر دو پروفایل: ${calc?.above85 ?? 0} نقطه.`, `Only one point above 85% dissolved for both profiles: ${calc?.above85 ?? 0}.`)}</li>
          <li>{tx("ضریب تغییرات (CV) در نقاط اولیه نباید بیش از 20% و در نقاط بعدی بیش از 10% باشد. این شرط با میانگین قابل بررسی نیست و باید از داده‌های تک‌واحدی کنترل شود.", "The coefficient of variation should not exceed 20% at the early points or 10% at the later points. Means cannot show this; it has to be checked from the individual units.")}</li>
          <li>{tx("نقاط زمانی دو فرآورده یکسان باشد و برای هر پروفایل حداقل 12 واحد استفاده شود.", "Time points should be the same for both products, with at least 12 units for each profile.")}</li>
          <li>{tx("اگر هر دو فرآورده در 15 min یا کمتر به بیش از 85% انحلال برسند، پروفایل‌ها بدون محاسبه f2 مشابه در نظر گرفته می‌شوند.", "If both products reach more than 85% dissolved in 15 min or less, the profiles are taken as similar without an f2 calculation.")}</li>
        </ul>
      </Card>
    </div>
  );
}

function Profile({ rows }: { rows: { t: number; r: number; x: number }[] }) {
  const W = 440;
  const H = 240;
  const L = 36;
  const R = 12;
  const T = 12;
  const B = 28;
  const tmax = Math.max(10, ...rows.map((p) => p.t));
  const X = (t: number) => L + (t / tmax) * (W - L - R);
  const Y = (v: number) => T + (1 - Math.max(0, Math.min(110, v)) / 110) * (H - T - B);
  const path = (k: "r" | "x") => rows.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Dissolution profile">
      {[0, 25, 50, 85, 100].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={v === 85 ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.08)"} strokeDasharray={v === 85 ? "4 4" : undefined} />
          <text x={L - 4} y={Y(v) + 3} textAnchor="end" fontSize="10" fill="#9fb3c8">{v}</text>
        </g>
      ))}
      {rows.map((p) => <text key={p.t} x={X(p.t)} y={H - 8} textAnchor="middle" fontSize="10" fill="#9fb3c8">{p.t}</text>)}
      <path d={path("r")} fill="none" stroke="#2dd4bf" strokeWidth="2.5" />
      <path d={path("x")} fill="none" stroke="#fbbf24" strokeWidth="2.5" />
      {rows.map((p) => <circle key={`r${p.t}`} cx={X(p.t)} cy={Y(p.r)} r="3.5" fill="#2dd4bf" />)}
      {rows.map((p) => <circle key={`x${p.t}`} cx={X(p.t)} cy={Y(p.x)} r="3.5" fill="#fbbf24" />)}
    </svg>
  );
}

function Compat({ doc, tx, show, cell, setCell, compatLabel, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; show: (s: string) => string; cell: { a: number; e: number } | null; setCell: (c: { a: number; e: number } | null) => void; compatLabel: (n: number) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const resize = (apis: string[], excs: string[], prev: number[][]) => apis.map((_, i) => excs.map((_, j) => prev[i]?.[j] ?? 0));
  return (
    <div className="pm-fade">
      <h2 className="mb-1 text-lg font-bold">{tx("ماتریس سازگاری API و Excipient", "API–excipient compatibility matrix")}</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("با زدن هر خانه، وضعیت بین ثبت‌نشده، سازگار، نیازمند بررسی و ناسازگار عوض می‌شود. هیچ خانه‌ای از قبل پر نشده است.", "Each cell cycles through not recorded, compatible, needs review and incompatible. No cell is filled in advance.")}</p>
      <Card>
        <div className="pm-scroll">
          <table className="border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="p-1 text-start text-[#9fb3c8]">API \ Excipient</th>
                {doc.excs.map((name, e) => (
                  <th key={e} className="min-w-24 p-1">
                    <input className="pm-input" dir="ltr" value={name} onChange={(ev) => patch((d) => ({ ...d, excs: d.excs.map((x, j) => (j === e ? ev.target.value : x)) }))} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {doc.apis.map((api, a) => (
                <tr key={a}>
                  <td className="p-1"><input className="pm-input" value={api} onChange={(ev) => patch((d) => ({ ...d, apis: d.apis.map((x, i) => (i === a ? ev.target.value : x)) }))} /></td>
                  {doc.excs.map((_, e) => {
                    const st = doc.compat[a]?.[e] ?? 0;
                    const on = cell?.a === a && cell?.e === e;
                    return (
                      <td key={e}>
                        <button type="button" className="w-full rounded-lg px-1 py-2 text-[11px] font-semibold" style={{ color: compatHex[st], background: st ? `${compatHex[st]}22` : "rgba(255,255,255,0.03)", border: `${on ? 2 : 1}px solid ${on ? "#2dd4bf" : "rgba(255,255,255,0.12)"}` }} onClick={() => { patch((d) => ({ ...d, compat: d.compat.map((row, i) => (i === a ? row.map((v, j) => (j === e ? (v + 1) % 4 : v)) : row)) })); setCell({ a, e }); }}>
                          {st === 0 ? "—" : compatLabel(st)}{doc.cnotes[`${a}-${e}`] ? " ✎" : ""}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Btn onClick={() => patch((d) => { const apis = [...d.apis, ""]; return { ...d, apis, compat: resize(apis, d.excs, d.compat) }; })}>{tx("افزودن API", "Add API")}</Btn>
          <Btn onClick={() => patch((d) => { const excs = [...d.excs, ""]; return { ...d, excs, compat: resize(d.apis, excs, d.compat) }; })}>{tx("افزودن Excipient", "Add excipient")}</Btn>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">{[0, 1, 2, 3].map((n) => <Pill key={n} color={compatHex[n]}>{compatLabel(n)}</Pill>)}</div>
        {cell && (
          <Field label={tx(`یادداشت ${doc.apis[cell.a] || "API"} + ${doc.excs[cell.e] || "Excipient"}`, `Note for ${doc.apis[cell.a] || "API"} + ${doc.excs[cell.e] || "excipient"}`)}>
            <input className="pm-input" value={doc.cnotes[`${cell.a}-${cell.e}`] ?? ""} placeholder={tx("شرایط آزمون، نسبت، دما و نتیجه", "Test conditions, ratio, temperature and result")} onChange={(e) => patch((d) => ({ ...d, cnotes: { ...d.cnotes, [`${cell.a}-${cell.e}`]: e.target.value } }))} />
          </Field>
        )}
      </Card>
      <Card className="mt-3">
        <h3 className="mb-1 font-bold">{tx("نکته عمومی", "General note")}</h3>
        <p className="text-sm leading-7 text-[#9fb3c8]">{show(tx("واکنش Maillard میان APIهای دارای آمین نوع اول یا دوم و قندهای احیاکننده مانند لاکتوز باید در مطالعه سازگاری بررسی شود. نتیجه هر زوج فقط با داده آزمایشگاهی، مانند مطالعه دوتایی در شرایط تنش، ثبت می‌شود.", "A Maillard reaction between an API with a primary or secondary amine and a reducing sugar such as lactose should be checked in the compatibility study. Each pair is recorded only from laboratory data, such as a binary stress study."))}</p>
      </Card>
    </div>
  );
}

function Risks({ doc, tx, show, sortKey, setSortKey, edit, setEdit, levelLabel, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; show: (s: string) => string; sortKey: "rpn" | "s" | "o" | "d" | "id"; setSortKey: (k: "rpn" | "s" | "o" | "d" | "id") => void; edit: string | null; setEdit: (id: string | null) => void; levelLabel: (l: Level) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const rows = doc.risks.slice().sort((a, b) => {
    const ar = rpn(a.s, a.o, a.d) ?? 0;
    const br = rpn(b.s, b.o, b.d) ?? 0;
    if (sortKey === "id") return a.id.localeCompare(b.id);
    if (sortKey === "rpn") return br - ar;
    return b[sortKey] - a[sortKey];
  });
  const [draft, setDraft] = useState({ mode: "", effect: "", cause: "", s: "5", o: "3", d: "3", action: "", owner: "" });
  const preview = (Number(latinDigits(draft.s)) || 0) * (Number(latinDigits(draft.o)) || 0) * (Number(latinDigits(draft.d)) || 0);
  return (
    <div>
      <h2 className="mb-1 text-lg font-bold">{tx("ثبت ریسک به روش FMEA (ICH Q9)", "FMEA risk register (ICH Q9)")}</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("RPN = Severity × Occurrence × Detection. آستانه‌های رنگی زیر، قرارداد این پروژه هستند و حد رگولاتوری نیستند.", "RPN = Severity × Occurrence × Detection. The colour thresholds below are this project's convention, not a regulatory limit.")}</p>
      <Card className="mb-3">
        <div className="flex flex-wrap gap-2 text-sm">
          <Field label={tx("آستانه متوسط", "Medium from")}>
            <input type="number" className="pm-input w-24" value={doc.rpnMid} onChange={(e) => patch((d) => ({ ...d, rpnMid: Number(e.target.value) }))} />
          </Field>
          <Field label={tx("آستانه بالا", "High from")}>
            <input type="number" className="pm-input w-24" value={doc.rpnHigh} onChange={(e) => patch((d) => ({ ...d, rpnHigh: Number(e.target.value) }))} />
          </Field>
        </div>
      </Card>
      <Card className="mb-3">
        <div className="pm-scroll">
          <table className="pm-table min-w-[860px]">
            <thead>
              <tr>
                <th>#</th>
                <th>{tx("حالت شکست", "Failure mode")}</th>
                <th>{tx("اثر", "Effect")}</th>
                <th>{tx("علت", "Cause")}</th>
                {(["s", "o", "d"] as const).map((k) => <th key={k}><button type="button" className="font-semibold" onClick={() => setSortKey(k)}>{k.toUpperCase()}{sortKey === k ? " ↓" : ""}</button></th>)}
                <th><button type="button" className="font-semibold" onClick={() => setSortKey("rpn")}>RPN{sortKey === "rpn" ? " ↓" : ""}</button></th>
                <th>{tx("اقدام", "Action")}</th>
                <th>{tx("مسئول", "Owner")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const value = rpn(r.s, r.o, r.d) ?? 0;
                const band = rpnBand(value, doc.rpnMid, doc.rpnHigh);
                const color = levelHex(band);
                const open = edit === r.id;
                return (
                  <tr key={r.id} onClick={() => setEdit(open ? null : r.id)}>
                    <td>{r.id.slice(0, 4)}</td>
                    <td className="font-semibold">{open ? <input className="pm-input" value={r.mode} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, mode: e.target.value } : x)) }))} /> : show(r.mode)}</td>
                    <td>{open ? <input className="pm-input" value={r.effect} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, effect: e.target.value } : x)) }))} /> : show(r.effect)}</td>
                    <td>{open ? <input className="pm-input" value={r.cause} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, cause: e.target.value } : x)) }))} /> : show(r.cause)}</td>
                    {(["s", "o", "d"] as const).map((k) => <td key={k} className="text-center">{open ? <input className="pm-input w-16" type="number" min={1} max={10} value={r[k]} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, [k]: Number(e.target.value) } : x)) }))} /> : r[k]}</td>)}
                    <td className="text-center">
                      <span className="inline-block rounded-lg px-2 font-extrabold" style={{ color, background: `${color}22` }}>{value}</span>
                      <div className="text-[10px]" style={{ color }}>{levelLabel(band)}</div>
                    </td>
                    <td>{open ? <input className="pm-input" value={r.action} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, action: e.target.value } : x)) }))} /> : show(r.action)}</td>
                    <td>{open ? <input className="pm-input" value={r.owner} onClick={(e) => e.stopPropagation()} onChange={(e) => patch((d) => ({ ...d, risks: d.risks.map((x) => (x.id === r.id ? { ...x, owner: e.target.value } : x)) }))} /> : show(r.owner)}{open && <Btn onClick={() => patch((d) => ({ ...d, risks: d.risks.filter((x) => x.id !== r.id) }))}>{tx("حذف", "Delete")}</Btn>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <h3 className="mb-2 font-bold">{tx("افزودن ریسک", "Add a risk")}</h3>
        <div className="pm-3">
          <Field label={tx("حالت شکست", "Failure mode")}><input className="pm-input" value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value })} /></Field>
          <Field label={tx("اثر", "Effect")}><input className="pm-input" value={draft.effect} onChange={(e) => setDraft({ ...draft, effect: e.target.value })} /></Field>
          <Field label={tx("علت", "Cause")}><input className="pm-input" value={draft.cause} onChange={(e) => setDraft({ ...draft, cause: e.target.value })} /></Field>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          {(["s", "o", "d"] as const).map((k) => (
            <Field key={k} label={k === "s" ? "Severity" : k === "o" ? "Occurrence" : "Detection"}>
              <input type="number" min={1} max={10} className="pm-input w-24" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </Field>
          ))}
          <Field label={tx("اقدام", "Action")}><input className="pm-input" value={draft.action} onChange={(e) => setDraft({ ...draft, action: e.target.value })} /></Field>
          <Field label={tx("مسئول", "Owner")}><input className="pm-input" value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })} /></Field>
          <p className="pb-2 text-sm">RPN: <b className="text-[#2dd4bf]">{preview}</b></p>
          <Btn primary onClick={() => {
            if (!draft.mode.trim()) return;
            const clamp = (v: string) => Math.max(1, Math.min(10, Math.round(Number(latinDigits(v)) || 1)));
            patch((d) => ({ ...d, risks: [...d.risks, { id: crypto.randomUUID(), mode: draft.mode.trim(), effect: draft.effect.trim(), cause: draft.cause.trim(), s: clamp(draft.s), o: clamp(draft.o), d: clamp(draft.d), action: draft.action.trim(), owner: draft.owner.trim() }] }));
            setDraft({ mode: "", effect: "", cause: "", s: "5", o: "3", d: "3", action: "", owner: "" });
          }}>{tx("افزودن ریسک", "Add risk")}</Btn>
        </div>
      </Card>
    </div>
  );
}

function Stability({ doc, tx, locale, jalaliLong, weekday, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; locale: Locale; jalaliLong: (iso: string) => string; weekday: (iso: string) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const [text, setText] = useState(doc.stabStart ? toJalaliString(doc.stabStart) : "");
  const rows = stabilitySchedule(doc.stabStart, doc.stabLong, doc.stabAcc);
  const parsed = parseJalali(text);
  return (
    <div>
      <h2 className="mb-1 text-lg font-bold">{tx("تقویم پایداری", "Stability calendar")}</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("تاریخ شروع مطالعه را وارد کنید. نقاط برداشت نمونه بر اساس الگوی برنامه‌ریزی پیشین ICH Q1A(R2) ساخته می‌شوند. ICH Q1 جدید در سال 2026 در Step 4 پذیرفته شده است؛ اجرای منطقه‌ای Step 5 و الزامات مرجع ثبت باید جداگانه بررسی شوند. برنامه ثابت این تقویم جایگزین پروتکل مصوب مطالعه نیست و نباید موجب تغییر خودکار مطالعات جاری شود.", "Enter the study start. Example pull points use the ICH Q1A(R2) legacy planning template. The consolidated ICH Q1 reached Step 4 in 2026; regional Step 5 implementation and the filing authority’s requirements must be checked separately. This fixed calendar is not a substitute for the approved study protocol and must not automatically change ongoing studies.")}</p>
      <div className="pm-2">
        <Card>
          <div className="mb-3 flex gap-2">
            <Btn on={doc.stabCal === "jalali"} onClick={() => patch((d) => ({ ...d, stabCal: "jalali" }))}>{tx("تاریخ شمسی", "Jalali date")}</Btn>
            <Btn on={doc.stabCal === "gregorian"} onClick={() => patch((d) => ({ ...d, stabCal: "gregorian" }))}>{tx("تاریخ میلادی", "Gregorian date")}</Btn>
          </div>
          {doc.stabCal === "jalali" ? (
            <Field label={tx("شروع مطالعه (سال/ماه/روز)", "Study start (year/month/day)")}>
              <input className="pm-input" dir="ltr" value={text} placeholder="1405/10/01" onChange={(e) => {
                setText(e.target.value);
                const g = parseJalali(e.target.value);
                if (g) patch((d) => ({ ...d, stabStart: isoOf(g) }));
              }} />
            </Field>
          ) : (
            <Field label={tx("شروع مطالعه", "Study start")}>
              <input type="date" className="pm-input" value={doc.stabStart} onChange={(e) => patch((d) => ({ ...d, stabStart: e.target.value }))} />
            </Field>
          )}
          <p className={`mt-2 text-sm ${doc.stabStart ? "text-[#2dd4bf]" : "text-[#f87171]"}`}>
            {doc.stabStart ? tx(`شروع: ${jalaliLong(doc.stabStart)} (${doc.stabStart})`, `Start: ${jalaliLong(doc.stabStart)} (${doc.stabStart})`) : tx("تاریخ معتبر نیست.", "The date is not valid.")}
            {doc.stabCal === "jalali" && text && !parsed ? ` ${tx("در حال ورود", "Still typing")}` : ""}
          </p>
          <div className="mt-3 grid gap-2">
            <CheckRow on={doc.stabLong} label={tx("Long-term: 25 °C / 60% RH", "Long-term: 25 °C / 60% RH")} meta="0, 3, 6, 9, 12, 18, 24, 36" onClick={() => patch((d) => ({ ...d, stabLong: !d.stabLong }))} />
            <CheckRow on={doc.stabAcc} label={tx("Accelerated: 40 °C / 75% RH", "Accelerated: 40 °C / 75% RH")} meta="0, 3, 6" onClick={() => patch((d) => ({ ...d, stabAcc: !d.stabAcc }))} />
          </div>
          <p className="mt-3 text-xs leading-6 text-[#6f87a0]">{tx("در الگوی پیشین Q1A(R2)، برای Long-term با Shelf life حداقل 12 ماه، تناوب معمول آزمون هر 3 ماه در سال اول، هر 6 ماه در سال دوم و سپس سالانه بود؛ گزینه 30 °C / 65% RH نیز برای شرایط عمومی Long-term مطرح بود. این ابزار فقط نقاط و دو شرط ثابت بالا را نمایش می‌دهد؛ شرایط دیگر، آزمون‌های اضافی و مدت مطالعه باید طبق پروتکل مصوب و الزامات جاری تعیین شوند.", "Under the legacy Q1A(R2) template, for a long-term shelf life of at least 12 months, the usual test frequency was every 3 months in the first year, every 6 months in the second year, and annually after that; 30 °C / 65% RH was also a general long-term option. This tool displays only the fixed points and two conditions above; other conditions, extra tests and study duration must follow the approved protocol and applicable requirements.")}</p>
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold">{tx("برنامه برداشت", "Pull schedule")}</h3>
            <Pill color="#2dd4bf">{rows.length}</Pill>
          </div>
          {rows.length > 0 ? (
            <div className="pm-scroll">
              <table className="pm-table min-w-[520px]">
                <thead><tr><th>{tx("شرط", "Condition")}</th><th>{tx("ماه", "Month")}</th><th>{tx("شمسی", "Jalali")}</th><th>{tx("میلادی", "Gregorian")}</th><th>{tx("انجام شد", "Pulled")}</th></tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const key = pullKey(r.kind, r.month);
                    const on = Boolean(doc.pulls[key]);
                    return (
                      <tr key={key} className={on ? "opacity-60" : ""}>
                        <td><Pill color={r.kind === "long" ? "#2dd4bf" : "#fbbf24"}>{r.kind === "long" ? "Long-term 25 °C / 60% RH" : "Accelerated 40 °C / 75% RH"}</Pill></td>
                        <td>{r.month}</td>
                        <td>{weekday(r.date)} {locale === "fa" ? jalaliLong(r.date) : toJalaliString(r.date)}</td>
                        <td dir="ltr">{r.date}</td>
                        <td><button type="button" className="pm-box" style={{ background: on ? "#14b8a6" : "transparent", borderColor: on ? "#14b8a6" : "#6f87a0" }} onClick={() => patch((d) => ({ ...d, pulls: { ...d.pulls, [key]: !on } }))}>{on ? "✓" : ""}</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-[#9fb3c8]">{tx("یک تاریخ شروع معتبر وارد کنید و حداقل یک شرط را انتخاب کنید.", "Enter a valid start date and select at least one condition.")}</p>}
        </Card>
      </div>
    </div>
  );
}

function CheckRow({ on, label, meta, onClick }: { on: boolean; label: string; meta?: string; onClick: () => void }) {
  return (
    <button type="button" className="pm-check" data-on={on ? "1" : "0"} onClick={onClick}>
      <span className="pm-box">{on ? "✓" : ""}</span>
      <span className="flex-1">{label}</span>
      {meta && <span className="text-xs text-[#6f87a0]" dir="ltr">{meta}</span>}
    </button>
  );
}

function Kanban({ projects, pid, scope, setScope, tx, show, colLabel, patchId, today }: { projects: ClientProject[]; pid: string; scope: "project" | "all"; setScope: (s: "project" | "all") => void; tx: (a: string, b: string) => string; show: (s: string) => string; colLabel: (c: Col) => string; patchId: (id: string, fn: (d: ProjectDoc) => ProjectDoc) => void; today: string }) {
  const [title, setTitle] = useState("");
  const [who, setWho] = useState("");
  const [due, setDue] = useState("");
  const cards = projects.flatMap((p) => p.doc.tasks.filter(() => scope === "all" || p.id === pid).map((t) => ({ ...t, projectId: p.id, form: p.doc.form })));
  const move = (projectId: string, taskId: string, col: Col) => patchId(projectId, (d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, col } : t)) }));
  return (
    <div>
      <h2 className="mb-3 text-lg font-bold">{tx("وظایف تیم", "Team tasks")}</h2>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <Btn on={scope === "project"} onClick={() => setScope("project")}>{tx("فقط پروژه فعال", "Active project")}</Btn>
        <Btn on={scope === "all"} onClick={() => setScope("all")}>{tx("همه پروژه‌ها", "All projects")}</Btn>
        <input className="pm-input min-w-40 flex-1" value={title} placeholder={tx("عنوان وظیفه", "Task title")} onChange={(e) => setTitle(e.target.value)} />
        <input className="pm-input w-36" value={who} placeholder={tx("مسئول", "Assignee")} onChange={(e) => setWho(e.target.value)} />
        <input type="date" className="pm-input w-40" value={due} onChange={(e) => setDue(e.target.value)} />
        <Btn primary onClick={() => {
          if (!title.trim() || !pid) return;
          patchId(pid, (d) => ({ ...d, tasks: [...d.tasks, { id: crypto.randomUUID(), title: title.trim(), who: who.trim(), due, tag: "", col: "todo" }] }));
          setTitle(""); setWho(""); setDue("");
        }}>{tx("افزودن", "Add")}</Btn>
      </div>
      <div className="pm-kan">
        {COLS.map((col) => (
          <div key={col} className="pm-card" onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
            const raw = e.dataTransfer.getData("text/plain");
            const [projectId, taskId] = raw.split("|");
            if (projectId && taskId) move(projectId, taskId, col);
          }}>
            <div className="mb-2 flex items-center justify-between font-bold"><span>{colLabel(col)}</span><Pill color={colHex(col)}>{cards.filter((t) => t.col === col).length}</Pill></div>
            <div className="grid gap-2">
              {cards.filter((t) => t.col === col).map((t) => {
                const i = COLS.indexOf(t.col);
                return (
                  <div key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", `${t.projectId}|${t.id}`)} className="rounded-xl border border-[#1d3550] bg-[#112338] p-2">
                    <div className={t.col === "done" ? "text-sm font-semibold text-[#9fb3c8] line-through" : "text-sm font-semibold"}>{show(t.title)}</div>
                    <div className="mt-1 text-xs text-[#9fb3c8]">{show(t.who) || tx("تعیین‌نشده", "Unassigned")}{t.due ? ` · ${t.due}` : ""}</div>
                    {scope === "all" && t.form && <div className="mt-1"><Pill color="#60a5fa">{show(t.form)}</Pill></div>}
                    <div className="mt-2 flex gap-1">
                      <Btn disabled={i === 0} onClick={() => move(t.projectId, t.id, COLS[i - 1])}>{tx("قبلی", "Back")}</Btn>
                      <Btn disabled={i === 2} onClick={() => move(t.projectId, t.id, COLS[i + 1])}>{tx("بعدی", "Next")}</Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-[#6f87a0]">{tx(`وظیفه را بکشید یا با دکمه‌ها جابه‌جا کنید. امروز ${today} است.`, `Drag a task, or move it with the buttons. Today is ${today}.`)}</p>
    </div>
  );
}

function ChangeLog({ projects, pid, scope, setScope, tx, show, ccLabel, levelLabel, edit, setEdit, patchId, today }: { projects: ClientProject[]; pid: string; scope: "project" | "all"; setScope: (s: "project" | "all") => void; tx: (a: string, b: string) => string; show: (s: string) => string; ccLabel: (s: Change["status"]) => string; levelLabel: (l: Level) => string; edit: string | null; setEdit: (id: string | null) => void; patchId: (id: string, fn: (d: ProjectDoc) => ProjectDoc) => void; today: string }) {
  const rows = projects.flatMap((p) => (scope === "all" || p.id === pid ? p.doc.changes.map((c) => ({ ...c, projectId: p.id, project: p.doc.name })) : []));
  const [draft, setDraft] = useState({ desc: "", reason: "", impact: "", level: "mid" as Level });
  const update = (projectId: string, id: string, fn: (c: Change) => Change) => patchId(projectId, (d) => ({ ...d, changes: d.changes.map((c) => (c.id === id ? fn(c) : c)) }));
  return (
    <div className="pm-fade">
      <h2 className="mb-1 text-lg font-bold">Change Control (ICH Q10)</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("ثبت و پیگیری تغییر مطابق سیستم مدیریت تغییر در ICH Q10.", "Record and follow the change under the change-management system in ICH Q10.")}</p>
      <div className="mb-3 flex gap-2">
        <Btn on={scope === "all"} onClick={() => setScope("all")}>{tx("همه پروژه‌ها", "All projects")}</Btn>
        <Btn on={scope === "project"} onClick={() => setScope("project")}>{tx("فقط پروژه فعال", "Active project")}</Btn>
      </div>
      <div className="mb-3 grid gap-2">
        {rows.map((c) => {
          const open = edit === c.id;
          return (
            <Card key={c.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-[#2dd4bf]" dir="ltr">{c.id}</span>
                  <Pill color={levelHex(c.level)}>{tx("ریسک", "Risk")}: {levelLabel(c.level)}</Pill>
                  <Pill color={ccHex(c.status)}>{ccLabel(c.status)}</Pill>
                </div>
                <span className="text-xs text-[#6f87a0]" dir="ltr">{c.date}</span>
              </div>
              <div className="mt-2 font-semibold leading-7">{show(c.desc)}</div>
              <div className="text-xs text-[#6f87a0]">{show(shortName(c.project))}</div>
              <div className="mt-2 text-sm leading-7 text-[#9fb3c8]">
                <div>{tx("دلیل", "Reason")}: <span className="text-[#e6eef7]">{show(c.reason)}</span></div>
                <div>{tx("ارزیابی اثر", "Impact assessment")}: <span className="text-[#e6eef7]">{show(c.impact)}</span></div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Btn onClick={() => setEdit(open ? null : c.id)}>{open ? tx("بستن", "Close") : tx("ویرایش", "Edit")}</Btn>
                {open && (
                  <>
                    <select className="pm-input w-auto" value={c.status} onChange={(e) => update(c.projectId, c.id, (x) => ({ ...x, status: e.target.value as Change["status"] }))}>{CC_STATUSES.map((s) => <option key={s} value={s}>{ccLabel(s)}</option>)}</select>
                    <select className="pm-input w-auto" value={c.level} onChange={(e) => update(c.projectId, c.id, (x) => ({ ...x, level: e.target.value as Level }))}>{LEVELS.map((s) => <option key={s} value={s}>{levelLabel(s)}</option>)}</select>
                  </>
                )}
              </div>
              {open && (
                <div className="mt-2 grid gap-2">
                  <Field label={tx("شرح", "Description")}><input className="pm-input" value={c.desc} onChange={(e) => update(c.projectId, c.id, (x) => ({ ...x, desc: e.target.value }))} /></Field>
                  <Field label={tx("دلیل", "Reason")}><input className="pm-input" value={c.reason} onChange={(e) => update(c.projectId, c.id, (x) => ({ ...x, reason: e.target.value }))} /></Field>
                  <Field label={tx("ارزیابی اثر", "Impact assessment")}><input className="pm-input" value={c.impact} onChange={(e) => update(c.projectId, c.id, (x) => ({ ...x, impact: e.target.value }))} /></Field>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <Card>
        <h3 className="mb-2 font-bold">{tx("ثبت تغییر برای پروژه فعال", "Record a change for the active project")}</h3>
        <div className="pm-2">
          <Field label={tx("شرح تغییر", "Description")}><input className="pm-input" value={draft.desc} onChange={(e) => setDraft({ ...draft, desc: e.target.value })} /></Field>
          <Field label={tx("دلیل", "Reason")}><input className="pm-input" value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} /></Field>
          <Field label={tx("ارزیابی اثر", "Impact assessment")}><input className="pm-input" value={draft.impact} onChange={(e) => setDraft({ ...draft, impact: e.target.value })} /></Field>
          <Field label={tx("سطح ریسک", "Risk level")}>
            <select className="pm-input" value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value as Level })}>{LEVELS.map((s) => <option key={s} value={s}>{levelLabel(s)}</option>)}</select>
          </Field>
        </div>
        <Btn primary onClick={() => {
          if (!draft.desc.trim() || !pid) return;
          const n = rows.length + 1;
          patchId(pid, (d) => ({ ...d, changes: [...d.changes, { id: `CC-${String(n).padStart(3, "0")}`, desc: draft.desc.trim(), reason: draft.reason.trim(), impact: draft.impact.trim(), level: draft.level, status: "proposed", date: today }] }));
          setDraft({ desc: "", reason: "", impact: "", level: "mid" });
        }}>{tx("ثبت تغییر", "Record change")}</Btn>
      </Card>
    </div>
  );
}

function Docs({ doc, tx, patch }: { doc: ProjectDoc; tx: (a: string, b: string) => string; patch: (fn: (d: ProjectDoc) => ProjectDoc) => void }) {
  const pct = docsPercent(doc.docsDone);
  const done = doc.docsDone.flat().filter(Boolean).length;
  const total = doc.docsDone.flat().length;
  return (
    <div>
      <h2 className="mb-1 text-lg font-bold">{tx("مدارک پرونده CTD", "CTD dossier documents")}</h2>
      <p className="mb-3 text-sm leading-7 text-[#9fb3c8]">{tx("چک‌لیست بخش‌های 3.2.P.1 تا 3.2.P.8 در Module 3 (ICH M4Q).", "Checklist of 3.2.P.1 to 3.2.P.8 in Module 3 (ICH M4Q).")}</p>
      <Card className="mb-3">
        <div className="mb-1 flex justify-between text-sm"><span>{tx("تکمیل 3.2.P", "3.2.P completion")}</span><span className="font-bold text-[#2dd4bf]">{done} / {total} · {pct}%</span></div>
        <Bar pct={pct} />
      </Card>
      <div className="pm-2">
        {DOC_SECTIONS.map((section, si) => {
          const flags = doc.docsDone[si] ?? [];
          const sp = percentOf(flags);
          return (
            <Card key={section.code}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <div className="font-extrabold text-[#2dd4bf]" dir="ltr">{section.code}</div>
                  <div className="font-semibold">{tx(section.fa, section.en)}</div>
                  <div className="text-xs text-[#6f87a0]" dir="ltr">{section.en}</div>
                </div>
                <Pill color={sp === 100 ? "#34d399" : sp > 0 ? "#fbbf24" : "#6f87a0"}>{sp}%</Pill>
              </div>
              <Bar pct={sp} />
              <div className="mt-2 grid gap-1">
                {section.items.map((item, ii) => {
                  const on = Boolean(flags[ii]);
                  return (
                    <button key={item.en} type="button" className="pm-check" data-on={on ? "1" : "0"} onClick={() => patch((d) => ({ ...d, docsDone: d.docsDone.map((row, i) => (i === si ? row.map((v, j) => (j === ii ? !v : v)) : row)) }))}>
                      <span className="pm-box">{on ? "✓" : ""}</span>
                      <span className={on ? "line-through text-[#9fb3c8]" : ""}>{tx(item.fa, item.en)}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
