import { createHash, randomBytes } from "node:crypto";
import { getUser } from "@/lib/auth";
import { db, transaction } from "@/lib/db";
import { seedTerms } from "@/lib/drug-names";
import { IRC_PAGE_SIZE, parseIrc, saveIranProducts, textLines } from "@/lib/iran-drugs";
import { decidePage, emptyListRejects, initialCheckpoint, LIST_PAGE_CAP, NAME_PAGE_CAP, type SyncCheckpoint } from "@/lib/iran-drug-sync-logic";

// Home imports may add/update products, never infer withdrawals from missing pages.
const path = "/api/admin/iran-home";
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const json = (data: object, status = 200) => Response.json(data, { status, headers });
const reject = (status: number) => json({ error: status }, status);
const admin = async () => (await getUser().catch(() => null))?.isAdmin === true;

type Home = SyncCheckpoint & { home: string; expires: number; step: number; previous: string };
type Row = { id: string; checkpoint: Home; status: string; product_count: number; fresh: boolean };
const latest = "select id::text, checkpoint, status, product_count, heartbeat_at > now() - interval '90 seconds' as fresh from iran_drug_sync where kind='full' order by iran_drug_sync.id desc limit 1";

function screen(body: string) {
  return new Response(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>همگام‌سازی از کامپیوتر | PharmaVault</title>
  <style>body{background:#eff6f7;color:#112d43;max-width:42rem;margin:5vh auto;padding:1rem;font:16px/2 Tahoma,sans-serif}main{background:white;padding:6%;border-radius:20px}a{color:#006b68}button{cursor:pointer;background:#087d78;border:0;padding:.7rem 1rem;border-radius:20px;color:white;font:inherit}code{display:block;overflow-wrap:anywhere;background:#edf5fa;padding:.6rem;user-select:all}</style>
  <main><h2>همگام‌سازی داروها از کامپیوتر</h2>${body}
  <p><a href="${path}">بررسی وضعیت</a> · <a href="/fa/admin">بازگشت به مدیریت</a></p></main></html>`,
  { headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
}

export async function GET(request: Request) {
  if (!(await admin())) return reject(403);
  if (new URL(request.url).searchParams.has("download")) {
    return new Response(helper, { headers: { ...headers, "Content-Type": "application/octet-stream", "Content-Disposition": 'attachment; filename="PharmaVault-Sync.py"' } });
  }
  const row = (await (await db()).query<Row>(latest)).rows[0];
  const state = row?.checkpoint?.home ? `<p>${row.status === "completed" ? "پایان اجرا" : "اجرای ناتمام"} · ${row.product_count} فرآورده ذخیره شده · ${row.checkpoint.step} صفحه بررسی شده</p>` : "";
  return screen(`${state}<ol><li>روی کامپیوتری که سایت سازمان غذا و دارو را باز می‌کند، پایتون ۳٫۹ یا جدیدتر داشته باشید.</li>
  <li><a href="?download=1">دانلود ابزار فارماوالت</a> و اجرای آن در پوشه دانلود با دستور <code dir="ltr">py PharmaVault-Sync.py</code> در مک یا لینوکس به جای py از python3 استفاده کنید.</li>
  <li>کد زیر را بسازید و در ابزار وارد کنید. تا پایان، کامپیوتر روشن و متصل بماند. برای توقف از Ctrl+C استفاده کنید. با اجرای مجدد از صفحه ذخیره‌شده ادامه می‌دهید.</li></ol>
  <p>صدور کد جدید، کد قبلی را باطل می‌کند. فقط یک نسخه از ابزار را اجرا کنید. در حالت جست‌وجوی نام‌ها پوشش کامل فهرست تضمین نمی‌شود. فرآورده‌های غایب حذف نمی‌شوند.</p>
  <form method="post" action="${path}"><button>صدور کد ۱۲ ساعته و شروع یا ادامه</button></form>`);
}

async function issue() {
  const token = randomBytes(32).toString("hex");
  return transaction(async client => {
    await client.query("select pg_advisory_xact_lock(hashtext('iran-drug-full-sync'))");
    const row = (await client.query<Row>(latest + " for update")).rows[0];
    const resume = row?.checkpoint?.home && row.status === "running";
    if (!resume && row?.status === "running" && row.fresh) return screen("اجرای سرور هنوز تمام نشده است. کمی بعد تلاش کنید.");
    const cp: Home = { ...(resume ? row.checkpoint : { ...initialCheckpoint(), step: 0, previous: "" }), home: digest(token), expires: Date.now() + 43_200_000 };
    if (resume) {
      await client.query("update iran_drug_sync set checkpoint=$1, heartbeat_at=now() where id=$2", [cp, row.id]);
    } else {
      await client.query("insert into iran_drug_sync(status,kind,strategy,checkpoint) values ('running','full',$1,$2)", [cp.strategy, cp]);
    }
    return screen(`<p>کد خصوصی را در ابزار وارد کنید و Enter بزنید. هنگام ورود چیزی نمایش داده نمی‌شود. کد را به اشتراک نگذارید و این صفحه را پس از استفاده ببندید.</p><code dir="ltr">${token}</code><a href="?download=1">دانلود ابزار</a>`);
  });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 3 * 1024 * 1024) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : null;
}

export async function POST(request: Request) {
  const auth = request.headers.get("authorization");
  if (!auth) {
    if (request.headers.get("origin") !== "https://pharmavault.ir" || !(await admin())) return reject(403);
    return issue();
  }
  if (!/^Bearer [a-f0-9]{64}$/.test(auth)) return reject(401);
  const hash = digest(auth.slice(7));
  const valid = (cp?: Home) => cp?.home === hash && cp.expires > Date.now();
  if (!valid((await (await db()).query<Row>(latest)).rows[0]?.checkpoint)) return reject(401);
  const data = await readBody(request).catch(() => null);
  if (!data) return reject(400);
  return transaction(async client => {
    await client.query("select pg_advisory_xact_lock(hashtext('iran-drug-full-sync'))");
    const row = (await client.query<Row>(latest + " for update")).rows[0];
    if (!valid(row?.checkpoint)) return reject(401);
    const cp = row.checkpoint;
    const names = cp.strategy === "names";
    const terms = seedTerms();
    const page = names ? cp.namePage : cp.listPage;
    if (!Object.keys(data).length) {
      return json({ done: row.status === "completed", count: row.product_count, step: cp.step,
        term: names ? terms[cp.nameIndex] : "", page, size: IRC_PAGE_SIZE });
    }
    if (row.status !== "running" || data.step !== cp.step) return reject(409);
    const { html, status } = data;
    if (typeof html !== "string" || typeof status !== "number") return reject(400);
    const refused = !names && page === 1 && emptyListRejects(status);
    if (!refused && (status !== 200 || !html.trim())) return reject(422);
    const drugs = refused ? [] : parseIrc(html);
    const codes = drugs.map(d => d.productCode);
    if (drugs.length > IRC_PAGE_SIZE || new Set(codes).size !== codes.length ||
        drugs.some(d => !/^\d{16}$/.test(d.productCode) || !/^\d{1,12}$/.test(d.genericCode) ||
          !(d.titleEn || d.titleFa) || !d.brandOwner || !d.licenseHolder ||
          (d.priceRial !== null && !Number.isSafeInteger(d.priceRial)))) return reject(422);
    // A login page, error document or challenge is never evidence of an empty result.
    if (!refused && !codes.length && !/(یافت نشد|موردی یافت نگردید|نتیجه‌ای وجود ندارد|no results?|no records?)/i.test(textLines(html).join(" "))) return reject(422);
    const fingerprint = digest(codes.join(","));
    const repeated = !!codes.length && cp.previous === fingerprint;
    const decision = decidePage(drugs, IRC_PAGE_SIZE, new Set<string>());
    let done = false;
    cp.previous = fingerprint;
    if (names) {
      if (repeated) return reject(422);
      if (decision === "next") {
        if (page >= NAME_PAGE_CAP) return reject(422);
        cp.namePage++;
      } else {
        cp.nameIndex++;
        cp.namePage = 1;
        cp.previous = "";
        done = cp.nameIndex >= terms.length;
      }
    } else if (page <= 2 && (repeated || (page === 1 && !codes.length))) {
      if (!terms.length) return reject(422);
      cp.strategy = "names";
      cp.previous = "";
    } else {
      if (repeated || (decision === "next" && page >= LIST_PAGE_CAP)) return reject(422);
      cp.strategy = "list";
      done = decision !== "next";
      if (!done) cp.listPage++;
    }
    await saveIranProducts(client, drugs, { syncId: row.id, seenAt: null });
    cp.step++;
    const result = await client.query<{product_count: number}>(`update iran_drug_sync set checkpoint=$2, strategy=$3, heartbeat_at=now(),
      status=case when $4 then 'completed' else 'running' end,
      finished_at=case when $4 then now() else null end,
      product_count=(select count(*) from iran_drug_products where last_sync_id=$1)
      where id=$1 returning product_count`, [row.id, cp, cp.strategy, done]);
    return json({ done, count: result.rows[0].product_count });
  });
}

const helper = String.raw`# PharmaVault home sync | Python 3.9+ | no external packages
import getpass, http.cookiejar, json, time, urllib.error, urllib.parse, urllib.request

SITE = 'https://pharmavault.ir/api/admin/iran-home'
IRC = 'https://irc.fda.gov.ir/nfi/Search'
LIMIT = 2 * 1024 * 1024

class RegisterRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, url):
        if urllib.parse.urlsplit(url)[:2] != ('https', 'irc.fda.gov.ir'):
            raise ValueError('Unexpected register redirect. Check your connection.')
        return super().redirect_request(req, fp, code, msg, headers, url)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

register = urllib.request.build_opener(RegisterRedirect(), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
site = urllib.request.build_opener(NoRedirect())

def page(job):
    query = urllib.parse.urlencode(dict(Term=job['term'], PageNumber=job['page'], PageSize=job['size']))
    req = urllib.request.Request(IRC + '?' + query, headers={'User-Agent':'PharmaVault/1.0', 'Accept':'text/html'})
    try:
        with register.open(req, timeout=35) as res:
            raw = res.read(LIMIT + 1)
            if res.status != 200 or not raw or len(raw) > LIMIT:
                raise ValueError('Invalid register page size or status')
            return raw.decode('utf-8-sig'), 200
    except urllib.error.HTTPError as e:
        if not job['term'] and job['page'] == 1 and e.code in (400, 404, 422):
            return '', e.code
        raise

def send(token, payload):
    req = urllib.request.Request(SITE, data=json.dumps(payload, ensure_ascii=False).encode(),
        headers={'Authorization':'Bearer ' + token, 'Content-Type':'application/json'})
    try:
        with site.open(req, timeout=50) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise ValueError('Get a new code in the PharmaVault admin panel.') from None
        if e.code in (409, 422):
            raise ValueError('Page rejected or another copy is running. Check admin status.') from None
        raise

def main():
    token = getpass.getpass('Paste your temporary admin sync code, then Enter (hidden): ').strip()
    if len(token) != 64 or not all(c in '0123456789abcdef' for c in token):
        raise ValueError('Invalid code')
    failures = 0
    while True:
        try:
            job = send(token, {})
            if job['done']:
                print('Finished. Unique products:', job['count'])
                return
            print('Saved:', job['count'], '|', job['term'] or 'All', '| page', job['page'], flush=True)
            time.sleep(4)
            html, status = page(job)
            send(token, dict(step=job['step'], html=html, status=status))
            failures = 0
        except OSError as e:
            failures += 1
            if failures >= 3:
                raise
            print('Connection error. Checking saved position again:', str(e))
            time.sleep(10 * failures)

if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, KeyboardInterrupt) as e:
        print('Stopped. Run again to resume.', str(e))
    input('Enter to close...')
`;
