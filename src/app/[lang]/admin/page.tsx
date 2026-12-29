import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AddUserForm, DeleteOrderButton, DeleteUserButton, GrantForm, SubscriptionMemberForm, MailTestForm, ResetPasswordForm, SendInvoiceButton, TestPaymentForm, TraceForm } from "@/components/account/admin-forms";
import { invoiceNumber } from "@/lib/invoice";
import { Loading, accountMetadata } from "@/components/account/shell";
import { BiTitle, Container } from "@/components/ui";
import { account } from "@/content/account";
import { copy } from "@/content/site";
import type { Bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/locale";
import { getUser } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { daysUntil, formatDate, formatNumber } from "@/lib/format";
import { planName, periodLabel, sectionsLabel } from "@/lib/labels";
import { recentOrders, recentUsers, stats } from "@/lib/orders";
import { href } from "@/lib/paths";
import { namesForMobiles, paywallEnabled, recentSubscriptions, subscriptionStatus } from "@/lib/subscriptions";
import { mailConfigured } from "@/lib/mail";
import { recentMailLog } from "@/lib/mail-log";
import { downloadStats } from "@/lib/handbook-downloads";
import { freeHandbooks, featuredHandbookSlugs } from "@/content/free-handbooks";
import { onlinePaymentEnabled } from "@/lib/zarinpal";
import { recentTestPayments } from "@/lib/test-payments";
import { FREE_DAYS, SOP_COPIES, meteringThisMonth } from "@/lib/metering";
import { recentServiceRequests } from "@/lib/service-requests";
import { alertDemand } from "@/lib/supplier-alerts";
import { recentRewards } from "@/lib/referrals";
import { guestStatsThisMonth } from "@/lib/guest-meter";
import { iranDrugStats } from "@/lib/iran-drugs";
import { isPaidSection } from "@/lib/pricing";
import { getSection } from "@/content/sections";
import { referralCopy } from "@/content/referrals";
import { alertCopy } from "@/content/supplier-alerts";
import { bi } from "@/i18n/bi";
import { cancelOrder, changeSeats, extend, markOrderPaid, removeSubscriptionMember, setBlocked, setEnd, startIranDrugSync, toggleRequestHandled, toggleRevoked } from "./actions";
import { toJalali } from "@/lib/rnd/jalali";

/** The last day a subscription is valid, Tehran time, as a Solar Hijri date. */
const lastDay = (ends: Date) => toJalali(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date(ends.getTime() - 1)));

const { admin: t, dashboard: d, invoice: inv } = account;
const copyToman = copy.plans.currency;

const guestCopy = {
  title: bi("Guests this month (free uses without an account)", "مهمان‌های این ماه (استفاده رایگان بدون ثبت‌نام)"),
  empty: bi("No guest uses this month yet.", "هنوز در این ماه استفاده مهمانی ثبت نشده است."),
  section: bi("Section", "بخش"),
  visitors: bi("Visitors (IP)", "بازدیدکننده (IP)"),
  uses: bi("Uses", "تعداد استفاده"),
  exhausted: bi("Used all 3", "هر 3 بار را استفاده کرده"),
};

const iranCopy = {
  title: bi("Iranian medicines: snapshot on this site", "داروهای ایران: نسخه ذخیره‌شده روی سایت"),
  lead: bi(
    "Search reads this snapshot and does not call the register. Start asks the Iran FDA register from this server: an empty listing first, then the generic names the site knows if that listing does not page. One request every 4 seconds. A failed run keeps the previous rows; Resume continues it. A product is marked withdrawn only after a run finishes without seeing its IRC.",
    "جستجو فقط از همین نسخه پاسخ می‌گیرد و به سامانه سازمان غذا و دارو وصل نمی‌شود. شروع، روی همین سرور نخست فهرست بدون نام را می‌خواند؛ اگر آن فهرست صفحه‌بندی نشود، نام‌های ژنریک شناخته‌شده یکی‌یکی پرسیده می‌شوند. فاصله هر درخواست \u20664\u2069 ثانیه است. اگر اجرا قطع شود، ردیف‌های قبلی می‌مانند و ادامه از همان نقطه است. فرآورده فقط وقتی از فهرست فعال خارج می‌شود که یک اجرای کامل تمام شود و \u2066IRC\u2069 آن را ندیده باشد.",
  ),
  products: bi("Active products", "فرآورده فعال"),
  generics: bi("Generics", "ژنریک"),
  withdrawn: bi("Withdrawn", "خارج از فهرست فعال"),
  status: bi("Sync", "همگام‌سازی"),
  snapshot: bi("Snapshot", "تاریخ نسخه"),
  seen: bi("Seen in this run", "دیده در این اجرا"),
  error: bi("Last diagnostic error", "آخرین خطای تشخیص"),
  note: bi("Note", "یادداشت"),
  start: bi("Start sync", "شروع همگام‌سازی"),
  resume: bi("Resume sync", "ادامه همگام‌سازی"),
  busy: bi("Sync is running.", "همگام‌سازی در حال اجراست."),
  stale: bi("No snapshot yet, or the latest one is older than 7 days.", "هنوز نسخه‌ای نیست، یا بیش از \u20667\u2069 روز از آخرین نسخه گذشته است."),
  discover: bi("Checking whether the register can list every product", "در حال بررسی فهرست کامل"),
  list: bi("Full list, page {n}", "فهرست کامل، صفحه {n}"),
  names: bi("Generic name {i} of {n}, page {p}", "نام ژنریک {i} از {n}، صفحه {p}"),
  states: {
    running: bi("Running", "در حال اجرا"),
    completed: bi("Completed", "تمام‌شده"),
    failed: bi("Stopped", "متوقف‌شده"),
    none: bi("Not started", "هنوز اجرا نشده"),
  },
};

const iranStamp = (date: Date | null, locale: Locale) =>
  date
    ? date.toLocaleString(locale === "fa" ? "fa-IR-u-ca-persian-nu-latn" : "en-GB", {
        timeZone: "Asia/Tehran",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const requestLabels = {
  title: bi("Service requests (CTD compilation, price quotes)", "درخواست‌های خدمات (تدوین CTD و استعلام قیمت)"),
  kinds: { ctd: bi("CTD", "تدوین CTD"), quote: bi("Price quote", "استعلام قیمت") },
  none: bi("No requests yet.", "هنوز درخواستی ثبت نشده است."),
  who: bi("Requester", "درخواست‌کننده"),
  product: bi("Product", "فرآورده"),
  message: bi("Details", "توضیحات"),
  done: bi("Mark handled", "پیگیری شد"),
  reopen: bi("Reopen", "بازگشایی"),
};

export const generateMetadata = () => accountMetadata(t.title);

function Panel({ title, locale, children }: { title: Bi; locale: Locale; children: ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-6">
      <BiTitle as="h2" text={title} locale={locale} className="mb-5 text-lg font-bold text-vault-900" />
      {children}
    </section>
  );
}

const smallButton = "rounded-md px-2.5 py-1 text-xs font-semibold";

async function Admin({ locale, searchParams }: { locale: Locale; searchParams: Promise<{ test?: string }> }) {
  await connection(); // settings and data are read per request, never at build time
  if (!databaseConfigured()) return <p className="rounded-card bg-red-50 px-5 py-4 text-red-700">{t.noDatabase[locale]}</p>;
  const user = await getUser();
  if (!user) redirect(`${href(locale, "account/login")}?next=${encodeURIComponent(href(locale, "admin"))}`);
  if (!user.isAdmin) notFound();

  const [numbers, orders, subscriptions, requests, users, mailLog, downloads, testPayments, query, meter, demand, rewards, guests, iranStore] = await Promise.all([stats(), recentOrders(), recentSubscriptions(), recentServiceRequests(), recentUsers(), recentMailLog(), downloadStats(), recentTestPayments(), searchParams, meteringThisMonth(), alertDemand().catch(() => []), recentRewards().catch(() => []), guestStatsThisMonth().catch(() => []), iranDrugStats().catch(() => null)]);
  const names = await namesForMobiles([...new Set(subscriptions.flatMap((s) => s.members))]).catch(() => new Map<string, string>());
  const mt = t.metering;
  const tp = t.testPayment;
  const u = t.usersList;
  const gateway = onlinePaymentEnabled()
    ? `${t.on[locale]}${process.env.ZARINPAL_SANDBOX === "1" ? ` (${t.sandbox[locale]})` : ""}`
    : t.off[locale];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <BiTitle as="h1" text={t.title} locale={locale} className="text-3xl font-bold text-vault-900" />
        <Link href={href(locale, "admin/visits")} className="rounded-full border border-molecule-600 px-4 py-2 text-sm font-semibold text-molecule-700 hover:bg-molecule-50">
          {t.visits.link[locale]}
        </Link>
        <Link href={href(locale, "admin/catalog")} className="rounded-full bg-molecule-600 px-4 py-2 text-sm font-semibold text-white hover:bg-molecule-700">
          {t.catalog.link[locale]}
        </Link>
        <p className="text-sm text-muted">
          {t.paywall[locale]}: <b className="text-vault-900">{paywallEnabled() ? t.on[locale] : t.off[locale]}</b> · {t.gateway[locale]}:{" "}
          <b className="text-vault-900">{gateway}</b> · {t.mail[locale]}: <b className="text-vault-900">{mailConfigured() ? t.on[locale] : t.off[locale]}</b>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            [t.stats.users, numbers.users],
            [t.stats.active, numbers.active],
            [t.stats.revenue, numbers.revenue30],
            [t.stats.pending, numbers.pending],
          ] as const
        ).map(([label, value]) => (
          <div key={label.en} className="rounded-card border border-line bg-white p-5">
            <p className="text-sm text-muted">{label[locale]}</p>
            <p className="mt-1 text-2xl font-bold text-vault-900">{formatNumber(value, locale)}</p>
          </div>
        ))}
      </div>

      <Panel title={t.downloads.title} locale={locale}>
        <p className="-mt-2 mb-4 text-sm text-muted">{t.downloads.lead[locale]}</p>
        <div className="overflow-x-auto">
          <table className="db">
            <thead>
              <tr>
                <th>{t.downloads.issue[locale]}</th>
                <th>{t.downloads.handbook[locale]}</th>
                <th>{t.downloads.total[locale]}</th>
                <th>{t.downloads.unique[locale]}</th>
                <th>{t.downloads.week[locale]}</th>
                <th>{t.downloads.today[locale]}</th>
                <th>{t.downloads.last[locale]}</th>
              </tr>
            </thead>
            <tbody>
              {freeHandbooks.map((h) => {
                const d = downloads.get(h.slug);
                return (
                  <tr key={h.slug}>
                    <td className="num">
                      {h.issue}
                      {featuredHandbookSlugs.includes(h.slug) && <span className="ms-2 rounded-full bg-capsule-400/20 px-2 text-xs text-capsule-700">{t.downloads.free[locale]}</span>}
                    </td>
                    <td>{h.title[locale]}</td>
                    <td className="num font-bold text-vault-900">{formatNumber(d?.total ?? 0, locale)}</td>
                    <td className="num">{formatNumber(d?.unique ?? 0, locale)}</td>
                    <td className="num">{formatNumber(d?.week ?? 0, locale)}</td>
                    <td className="num">{formatNumber(d?.today ?? 0, locale)}</td>
                    <td className="whitespace-nowrap">{d?.last ? formatDate(d.last, locale) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={mt.title} locale={locale}>
        <p className="-mt-2 mb-4 text-sm leading-7 text-muted">{mt.lead[locale]}</p>
        {meter.length === 0 ? (
          <p className="text-sm text-muted">{mt.empty[locale]}</p>
        ) : (
          <div className="max-h-[24rem] overflow-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{mt.user[locale]}</th>
                  <th>{mt.days[locale]}</th>
                  <th>{mt.qa[locale]}</th>
                  <th>{mt.qc[locale]}</th>
                  <th>{mt.ips[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {meter.map((m) => (
                  <tr key={m.userId}>
                    <td>
                      <span className="block">{m.name}</span>
                      <span dir="ltr" className="font-mono text-xs text-muted">{m.mobile}</span>
                    </td>
                    <td className="num">{formatNumber(m.trialDays, locale)} / {formatNumber(FREE_DAYS, locale)}</td>
                    <td className="num">{formatNumber(m.qa, locale)} / {formatNumber(SOP_COPIES, locale)}</td>
                    <td className="num">{formatNumber(m.qc, locale)} / {formatNumber(SOP_COPIES, locale)}</td>
                    <td className={`num ${m.ips > 1 ? "font-semibold text-capsule-700" : ""}`}>{formatNumber(m.ips, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={u.title} locale={locale}>
        {users.length === 0 ? (
          <p className="text-sm text-muted">{u.none[locale]}</p>
        ) : (
          <div className="max-h-[32rem] overflow-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{u.name[locale]}</th>
                  <th>{u.mobile[locale]}</th>
                  <th>{u.email[locale]}</th>
                  <th>{u.joined[locale]}</th>
                  <th>{u.lastSeen[locale]}</th>
                  <th>{u.subscription[locale]}</th>
                  <th>{u.status[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((x) => (
                  <tr key={x.id} className={x.blocked ? "bg-red-50/60" : undefined}>
                    <td>
                      {x.name}
                      <span className="block text-xs text-muted">
                        {account.auth.kinds[x.kind as keyof typeof account.auth.kinds]?.[locale] ?? x.kind}
                        {x.org ? ` · ${x.org}` : ""}
                      </span>
                    </td>
                    <td>
                      <a href={`tel:${x.mobile}`} className="font-mono text-molecule-700 hover:underline" dir="ltr">
                        {x.mobile}
                      </a>
                    </td>
                    <td className="font-mono text-xs" dir="ltr">{x.email ?? "—"}</td>
                    <td className="whitespace-nowrap">{formatDate(x.createdAt, locale)}</td>
                    <td className="whitespace-nowrap">{x.lastSeen ? formatDate(x.lastSeen, locale) : "—"}</td>
                    <td className={x.activeSubscriptions ? "font-semibold text-molecule-700" : "text-muted"}>
                      {x.activeSubscriptions ? u.active[locale] : u.none2[locale]}
                    </td>
                    <td>
                      {x.mobile !== user.mobile && (
                      <div className="flex flex-wrap items-center gap-1">
                        {x.blocked && <span className="text-xs font-semibold text-red-700">{u.blocked[locale]}</span>}
                        <form action={setBlocked}>
                          <input type="hidden" name="id" value={x.id} />
                          <input type="hidden" name="blocked" value={x.blocked ? "0" : "1"} />
                          <button type="submit" className={`${smallButton} border border-line hover:border-molecule-500`}>
                            {x.blocked ? u.unblock[locale] : u.block[locale]}
                          </button>
                        </form>
                        <DeleteUserButton id={x.id} locale={locale} />
                      </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="-mt-4 text-xs text-muted">{u.blockNote[locale]}</p>

      <Panel title={u.addTitle} locale={locale}>
        <p className="mb-4 text-sm text-muted">{u.addLead[locale]}</p>
        <AddUserForm locale={locale} />
      </Panel>

      <Panel title={t.trace.title} locale={locale}>
        <p className="mb-3 text-sm text-muted">{t.trace.lead[locale]}</p>
        <TraceForm locale={locale} />
      </Panel>

      <Panel title={guestCopy.title} locale={locale}>
        {guests.length === 0 ? (
          <p className="text-sm text-muted">{guestCopy.empty[locale]}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{guestCopy.section[locale]}</th>
                  <th>{guestCopy.visitors[locale]}</th>
                  <th>{guestCopy.uses[locale]}</th>
                  <th>{guestCopy.exhausted[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.section}>
                    <td className="font-semibold">{isPaidSection(g.section) ? getSection(g.section).title[locale] : g.section}</td>
                    <td className="font-mono">{g.visitors}</td>
                    <td className="font-mono">{g.uses}</td>
                    <td className="font-mono">{g.exhausted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {iranStore && (
        <Panel title={iranCopy.title} locale={locale}>
          <form method="get" action="/api/admin/nfi-import" className="mb-4">
            <button type="submit" className="rounded-full bg-molecule-600 px-4 py-2 text-sm font-semibold text-white hover:bg-molecule-700">
              {locale === "fa" ? "ورود نتایج TTAC با گوشی" : "Import TTAC results from mobile"}
            </button>
          </form>
          <p className="mb-4 text-sm leading-relaxed text-muted">{iranCopy.lead[locale]}</p>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            {(
              [
                [iranCopy.products, formatNumber(iranStore.products, locale)],
                [iranCopy.generics, formatNumber(iranStore.generics, locale)],
                [iranCopy.withdrawn, formatNumber(iranStore.withdrawn, locale)],
                [iranCopy.status, iranCopy.states[iranStore.sync.status ?? "none"][locale]],
                [iranCopy.snapshot, iranStamp(iranStore.sync.snapshotAt, locale)],
                [iranCopy.seen, formatNumber(iranStore.sync.seen, locale)],
              ] as const
            ).map(([label, value]) => (
              <div key={label.en} className="rounded-xl border border-line bg-paper p-3">
                <dt className="text-xs text-muted">{label[locale]}</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-vault-900" dir="ltr">{value}</dd>
              </div>
            ))}
          </dl>
          {(iranStore.sync.busy || iranStore.sync.canResume) && iranStore.sync.strategy && (
            <p className="mt-4 text-sm text-muted">
              {iranStore.sync.strategy === "list"
                ? iranCopy.list[locale].replace("{n}", locale === "fa" ? `\u2066${iranStore.sync.listPage}\u2069` : String(iranStore.sync.listPage))
                : iranStore.sync.strategy === "names"
                  ? iranCopy.names[locale]
                      .replace("{i}", locale === "fa" ? `\u2066${iranStore.sync.nameIndex + 1}\u2069` : String(iranStore.sync.nameIndex + 1))
                      .replace("{n}", locale === "fa" ? `\u2066${iranStore.sync.seedTotal}\u2069` : String(iranStore.sync.seedTotal))
                      .replace("{p}", locale === "fa" ? `\u2066${iranStore.sync.namePage}\u2069` : String(iranStore.sync.namePage))
                  : iranCopy.discover[locale]}
            </p>
          )}
          {iranStore.sync.stale && <p className="mt-4 rounded-xl bg-capsule-400/10 px-4 py-3 text-sm text-vault-900">{iranCopy.stale[locale]}</p>}
          <div className="mt-4 rounded-xl border border-molecule-600/25 p-4">
            <form action="/api/admin/iran-home" method="get">
              <button type="submit" className="font-bold text-molecule-700 underline underline-offset-4">
                {locale === "fa" ? "همگام‌سازی از کامپیوتر و دانلود ابزار" : "Sync from your computer and download the helper"}
              </button>
            </form>
            <p className="mt-1 text-sm text-ink">{locale === "fa" ? "اگر سرور به سازمان غذا و دارو وصل نمی‌شود، از دکمه بالا برای شروع و ادامه استفاده کنید. دکمه سرور می‌تواند اجرای محلی متوقف‌شده را جایگزین کند." : "Use this button to start or resume local sync when the server cannot reach the register. Server sync can replace an idle local run."}</p>
          </div>
          {iranStore.sync.busy ? (
            <p className="mt-4 text-sm font-semibold text-vault-900">{iranCopy.busy[locale]}</p>
          ) : (
            <form action={startIranDrugSync} className="mt-4">
              <button type="submit" className="rounded-full bg-molecule-600 px-4 py-2 text-sm font-semibold text-white hover:bg-molecule-700">
                {iranStore.sync.canResume ? iranCopy.resume[locale] : iranCopy.start[locale]}
              </button>
            </form>
          )}
          {iranStore.sync.error && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-vault-900">{iranCopy.error[locale]}</p>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-paper p-3 text-xs text-ink" dir="ltr">{iranStore.sync.error}</pre>
            </div>
          )}
          {iranStore.sync.note && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-vault-900">{iranCopy.note[locale]}</p>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-paper p-3 text-xs text-ink" dir="ltr">{iranStore.sync.note}</pre>
            </div>
          )}
        </Panel>
      )}

      <Panel title={referralCopy.adminTitle} locale={locale}>
        {rewards.length === 0 ? (
          <p className="text-sm text-muted">{referralCopy.adminEmpty[locale]}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{d.orderCols.date[locale]}</th>
                  <th>{referralCopy.adminReferrer[locale]}</th>
                  <th>{referralCopy.adminReferee[locale]}</th>
                  <th>{referralCopy.adminDays[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{formatDate(r.createdAt, locale)}</td>
                    <td>
                      {r.referrer}
                      <span className="block font-mono text-xs text-muted" dir="ltr">
                        {r.referrerMobile}
                      </span>
                    </td>
                    <td>{r.referee}</td>
                    <td>
                      <span className="font-mono">{r.days}</span>
                      <span className={`block text-xs ${r.status === "granted" ? "text-molecule-700" : "text-capsule-700"}`}>{referralCopy.statuses[r.status]?.[locale] ?? r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={alertCopy.adminTitle} locale={locale}>
        {demand.length === 0 ? (
          <p className="text-sm text-muted">{alertCopy.adminEmpty[locale]}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{alertCopy.adminQuery[locale]}</th>
                  <th>{alertCopy.adminReaders[locale]}</th>
                  <th>{alertCopy.adminState[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {demand.map((a) => (
                  <tr key={a.query}>
                    <td className="font-semibold">{a.query}</td>
                    <td className="font-mono">{a.readers}</td>
                    <td className={a.open ? "text-capsule-700" : "text-molecule-700"}>
                      {a.open ? `${alertCopy.adminOpen[locale]} (${a.open})` : `${alertCopy.adminFound[locale]} (${a.found})`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={requestLabels.title} locale={locale}>
        {requests.length === 0 ? (
          <p className="text-sm text-muted">{requestLabels.none[locale]}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{d.orderCols.date[locale]}</th>
                  <th>{requestLabels.who[locale]}</th>
                  <th>{requestLabels.product[locale]}</th>
                  <th>{requestLabels.message[locale]}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className={r.handled ? "opacity-60" : undefined}>
                    <td className="whitespace-nowrap">
                      {formatDate(r.createdAt, locale)}
                      <span className="block text-xs font-semibold text-capsule-600">{requestLabels.kinds[r.kind]?.[locale] ?? r.kind}</span>
                    </td>
                    <td>
                      {r.name}
                      {r.company && <span className="block text-xs text-muted">{r.company}</span>}
                      <a href={`tel:${r.phone}`} className="block font-mono text-xs text-molecule-700" dir="ltr">
                        {r.phone}
                      </a>
                      {r.email && (
                        <span className="block font-mono text-xs text-muted" dir="ltr">
                          {r.email}
                        </span>
                      )}
                    </td>
                    <td>{r.product ?? "—"}</td>
                    <td className="max-w-sm whitespace-pre-line text-sm">{r.message ?? "—"}</td>
                    <td>
                      <form action={toggleRequestHandled}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="handled" value={r.handled ? "0" : "1"} />
                        <button type="submit" className={`${smallButton} border border-line hover:border-molecule-500`}>
                          {r.handled ? requestLabels.reopen[locale] : requestLabels.done[locale]}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={t.orders} locale={locale}>
        {orders.some((o) => o.status === "pending" && o.method === "invoice") && (
          <div className="mb-6 space-y-3">
            <h3 className="font-bold text-vault-900">{inv.pendingTitle[locale]}</h3>
            <p className="text-sm text-muted">{inv.pendingLead[locale]}</p>
            {orders
              .filter((o) => o.status === "pending" && o.method === "invoice")
              .map((o) => (
                <div key={o.id} className="rounded-lg border border-capsule-500/40 bg-capsule-400/10 p-4 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-vault-900">
                      {inv.title[locale]} {invoiceNumber(o)}
                    </p>
                    <p className="text-xs text-muted">{formatDate(o.createdAt, locale)}</p>
                  </div>
                  <p className="mt-1">
                    {o.org ? `${o.org} · ` : ""}
                    {o.name} ·{" "}
                    <a href={`tel:${o.mobile}`} dir="ltr" className="font-mono text-molecule-700">
                      {o.mobile}
                    </a>
                    {o.email && (
                      <>
                        {" "}·{" "}
                        <span dir="ltr" className="font-mono text-xs">
                          {o.email}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-muted">
                    {planName(o.plan, locale)} ·{" "}
                    {o.plan === "team" ? d.users[locale].replace("{n}", formatNumber(o.seats, locale)) : sectionsLabel(o.sections, locale)} ·{" "}
                    {periodLabel(o.months, locale)} · <b className="text-vault-900">{formatNumber(o.amount, locale)}</b> {copyToman[locale]}
                  </p>
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    <Link
                      href={`${href(locale, "account/invoice")}?id=${o.id}`}
                      className={`${smallButton} bg-vault-900 text-white hover:bg-vault-800`}
                    >
                      {inv.open[locale]} / {inv.print[locale]}
                    </Link>
                    <SendInvoiceButton locale={locale} id={o.id} disabled={!o.email} />
                    <form action={markOrderPaid}>
                      <input type="hidden" name="id" value={o.id} />
                      <button type="submit" className={`${smallButton} bg-molecule-600 text-white hover:bg-molecule-700`}>
                        {t.markPaid[locale]}
                      </button>
                    </form>
                    <form action={cancelOrder}>
                      <input type="hidden" name="id" value={o.id} />
                      <button type="submit" className={`${smallButton} text-red-700 hover:bg-red-50`}>
                        {t.cancel[locale]}
                      </button>
                    </form>
                  </div>
                </div>
              ))}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="db">
            <thead>
              <tr>
                <th>{d.orderCols.id[locale]}</th>
                <th>{d.orderCols.date[locale]}</th>
                <th>{t.buyer[locale]}</th>
                <th>{d.orderCols.plan[locale]}</th>
                <th>{d.orderCols.period[locale]}</th>
                <th>{d.orderCols.amount[locale]}</th>
                <th>{d.orderCols.status[locale]}</th>
                <th>{d.orderCols.ref[locale]}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="num">{o.id}</td>
                  <td className="whitespace-nowrap">{formatDate(o.createdAt, locale)}</td>
                  <td>
                    {o.name}
                    <span className="block font-mono text-xs text-muted" dir="ltr">
                      {o.mobile}
                    </span>
                  </td>
                  <td>
                    {planName(o.plan, locale)}
                    <span className="block text-xs text-muted">
                      {o.plan === "team" ? d.users[locale].replace("{n}", formatNumber(o.seats, locale)) : sectionsLabel(o.sections, locale)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">{periodLabel(o.months, locale)}</td>
                  <td className="num">{formatNumber(o.amount, locale)}</td>
                  <td className="whitespace-nowrap">
                    {d.orderStatus[o.status][locale]}
                    <span className="block text-xs text-muted">{t.method[o.method][locale]}</span>
                  </td>
                  <td className="num">{o.refId ?? "—"}</td>
                  <td>
                    {o.method === "invoice" && (
                      <Link href={`${href(locale, "account/invoice")}?id=${o.id}`} className="mb-1.5 block text-xs font-semibold text-molecule-700 hover:underline">
                        {inv.open[locale]}
                      </Link>
                    )}
                    {o.status === "pending" && (
                      <div className="flex flex-col gap-1.5">
                        <form action={markOrderPaid}>
                          <input type="hidden" name="id" value={o.id} />
                          <button type="submit" className={`${smallButton} bg-molecule-600 text-white hover:bg-molecule-700`}>
                            {t.markPaid[locale]}
                          </button>
                        </form>
                        <form action={cancelOrder}>
                          <input type="hidden" name="id" value={o.id} />
                          <button type="submit" className={`${smallButton} text-red-700 hover:bg-red-50`}>
                            {t.cancel[locale]}
                          </button>
                        </form>
                      </div>
                    )}
                    <div className="mt-1.5">
                      <DeleteOrderButton id={o.id} locale={locale} hasSubscription={Boolean(o.subscriptionId)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t.subscriptions} locale={locale}>
        <p className="-mt-2 mb-4 text-sm text-muted">{t.endHint[locale]}</p>
        <div className="overflow-x-auto">
          <table className="db">
            <thead>
              <tr>
                <th>{d.orderCols.id[locale]}</th>
                <th>{t.owner[locale]}</th>
                <th>{t.plan[locale]}</th>
                <th>{t.ends[locale]}</th>
                <th>{t.members[locale]}</th>
                <th>{t.extend[locale]}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => {
                const state = subscriptionStatus(s);
                return (
                  <tr key={s.id}>
                    <td className="num">{s.id}</td>
                    <td>
                      {s.ownerName}
                      <span className="block font-mono text-xs text-muted" dir="ltr">
                        {s.ownerMobile}
                      </span>
                    </td>
                    <td>
                      {planName(s.plan, locale)}
                      <span className="block text-xs text-muted">{sectionsLabel(s.sections, locale)}</span>
                    </td>
                    <td className="whitespace-nowrap">
                      {formatDate(s.endsAt, locale)}
                      <span className="block text-xs text-muted">{d.status[state][locale]}</span>
                      <span className="block text-xs text-muted">{t.started[locale]}: {formatDate(s.startsAt, locale)}</span>
                      {state === "active" && <span className="block text-xs font-semibold text-molecule-700">{t.left[locale].replace("{n}", formatNumber(daysUntil(s.endsAt), locale))}</span>}
                    </td>
                    <td>
                      <span className="num">
                        {formatNumber(s.members.length, locale)} / {formatNumber(s.seats, locale)}
                      </span>
                      {s.plan === "team" && (
                        <ul className="mt-1.5 flex flex-col gap-1">
                          {s.members.map((m) => (
                            <li key={m} className="flex items-center gap-1.5 text-xs">
                              <span className="font-mono" dir="ltr">{m}</span>
                              <span className={names.has(m) ? "text-ink" : "text-amber-700"}>{names.get(m) ?? t.notSignedUp[locale]}</span>
                              {m === s.ownerMobile && <span className="rounded-full bg-capsule-50 px-1.5 text-xs font-bold text-capsule-700">{t.ownerTag[locale]}</span>}
                              <form action={removeSubscriptionMember}>
                                <input type="hidden" name="id" value={s.id} />
                                <input type="hidden" name="mobile" value={m} />
                                <button type="submit" className="text-xs text-red-700 hover:underline">{t.removeFromTeam[locale]}</button>
                              </form>
                            </li>
                          ))}
                        </ul>
                      )}
                      {s.plan === "team" && s.members.length < s.seats && <SubscriptionMemberForm locale={locale} subscription={s.id} />}
                      {s.plan === "team" && (
                        <form action={changeSeats} className="mt-1.5 flex gap-1">
                          <input type="hidden" name="id" value={s.id} />
                          <input name="seats" type="number" min={1} defaultValue={s.seats} dir="ltr" aria-label={t.seats[locale]} className="field-input !w-20 !py-1 text-xs" />
                          <button type="submit" className={`${smallButton} border border-line hover:border-molecule-500`}>
                            {t.setSeats[locale]}
                          </button>
                        </form>
                      )}
                    </td>
                    <td>
                      <form action={extend} className="flex flex-wrap items-center gap-1">
                        <input type="hidden" name="id" value={s.id} />
                        <input name="days" type="number" min={1} defaultValue={30} dir="ltr" aria-label={t.days[locale]} className="field-input !w-16 !py-1 text-xs" />
                        <span className="text-xs text-muted">{t.days[locale]}</span>
                        <button type="submit" name="dir" value="add" className={`${smallButton} border border-line text-molecule-700 hover:border-molecule-500`}>
                          + {t.addDays[locale]}
                        </button>
                        <button type="submit" name="dir" value="sub" className={`${smallButton} border border-line text-red-700 hover:border-red-400`}>
                          − {t.subDays[locale]}
                        </button>
                      </form>
                      <form action={setEnd} className="mt-1.5 flex items-center gap-1">
                        <input type="hidden" name="id" value={s.id} />
                        <span className="text-xs text-muted">{t.endOn[locale]}</span>
                        <input name="end" required inputMode="numeric" dir="ltr" defaultValue={lastDay(s.endsAt)} aria-label={t.endOn[locale]} placeholder="1405/09/30" className="field-input !w-28 !py-1 font-mono text-xs" />
                        <button type="submit" className={`${smallButton} border border-line hover:border-molecule-500`}>{t.setEnd[locale]}</button>
                      </form>
                    </td>
                    <td>
                      <form action={toggleRevoked}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="revoked" value={s.revoked ? "0" : "1"} />
                        <button
                          type="submit"
                          className={`${smallButton} ${s.revoked ? "text-molecule-700 hover:bg-molecule-50" : "text-red-700 hover:bg-red-50"}`}
                        >
                          {s.revoked ? t.restore[locale] : t.revoke[locale]}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t.grant} locale={locale}>
        <p className="-mt-2 mb-5 text-sm text-muted">{t.grantHint[locale]}</p>
        <GrantForm locale={locale} />
      </Panel>

      <section id="test-payment" className="scroll-mt-24">
        <Panel title={tp.title} locale={locale}>
          <p className="-mt-2 mb-5 text-sm leading-7 text-muted">{tp.lead[locale]}</p>
          {query.test === "paid" && <p className="mb-4 rounded-xl bg-molecule-50 px-4 py-3 text-sm font-semibold text-molecule-700">{tp.paidNote[locale]}</p>}
          {query.test === "failed" && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{tp.failedNote[locale]}</p>}
          <TestPaymentForm locale={locale} />
          {testPayments.length === 0 ? (
            <p className="mt-5 text-sm text-muted">{tp.empty[locale]}</p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="db">
                <thead>
                  <tr>
                    <th>{tp.when[locale]}</th>
                    <th>{tp.amount[locale]}</th>
                    <th>{tp.result[locale]}</th>
                    <th>{tp.ref[locale]}</th>
                  </tr>
                </thead>
                <tbody>
                  {testPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap">
                        {formatDate(p.createdAt, locale)}{" "}
                        <span dir="ltr">{p.createdAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tehran" })}</span>
                      </td>
                      <td className="num">{formatNumber(p.amount, locale)}</td>
                      <td className={`min-w-40 ${p.status === "paid" ? "font-semibold text-molecule-700" : p.status === "failed" ? "text-red-700" : "text-muted"}`}>
                        {tp.status[p.status][locale]}
                        {p.detail && (
                          p.detail in tp.details ? (
                            <span className="block text-xs">{tp.details[p.detail as keyof typeof tp.details][locale]}</span>
                          ) : (
                            <span dir="ltr" className="block max-w-56 break-all font-mono text-xs">
                              {p.detail}
                            </span>
                          )
                        )}
                      </td>
                      <td dir="ltr" className="font-mono text-xs">
                        {p.refId ?? "—"}
                        {p.cardPan && <span className="block">{p.cardPan}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </section>

      <Panel title={t.mailLog.title} locale={locale}>
        <p className="-mt-2 mb-5 text-sm text-muted">{t.mailLog.lead[locale]}</p>
        <MailTestForm locale={locale} defaultTo={users.find((x) => x.mobile === user.mobile)?.email ?? ""} />
        {mailLog.length === 0 ? (
          <p className="mt-5 text-sm text-muted">{t.mailLog.empty[locale]}</p>
        ) : (
          <div className="mt-5 max-h-[24rem] overflow-auto">
            <table className="db">
              <thead>
                <tr>
                  <th>{t.mailLog.when[locale]}</th>
                  <th>{t.mailLog.kind[locale]}</th>
                  <th>{t.mailLog.recipient[locale]}</th>
                  <th>{t.mailLog.result[locale]}</th>
                </tr>
              </thead>
              <tbody>
                {mailLog.map((m) => {
                  const known = t.mailLog.details[m.detail as keyof typeof t.mailLog.details];
                  return (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap">{formatDate(m.createdAt, locale)} <span dir="ltr">{m.createdAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tehran" })}</span></td>
                      <td className="whitespace-nowrap">{t.mailLog.kinds[m.kind as keyof typeof t.mailLog.kinds]?.[locale] ?? m.kind}</td>
                      <td>
                        {m.name && <span className="block">{m.name}</span>}
                        <span dir="ltr" className="font-mono text-xs">{m.recipient ?? "—"}</span>
                      </td>
                      <td className={m.ok ? "text-molecule-700" : "text-red-700"}>
                        {known ? known[locale] : <span dir="ltr" className="font-mono text-xs">{m.detail}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={t.reset} locale={locale}>
        <p className="-mt-2 mb-5 text-sm text-muted">{t.resetHint[locale]}</p>
        <ResetPasswordForm locale={locale} />
      </Panel>
    </div>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const locale = await getLocale();
  return (
    <div className="bg-paper py-12">
      <Container>
        <Suspense fallback={<Loading label="…" />}>
          <Admin locale={locale} searchParams={searchParams} />
        </Suspense>
      </Container>
    </div>
  );
}
