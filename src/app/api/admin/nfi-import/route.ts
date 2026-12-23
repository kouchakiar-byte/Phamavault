import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchText } from "@/lib/iran-drugs";
import { parseNfiPaste } from "@/lib/nfi-paste";

const path = "/api/admin/nfi-import";
const admin = async () => (await getUser().catch(() => null))?.isAdmin === true;
const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function page(body: string) {
  return new Response(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>ورود از TTAC | PharmaVault</title><style>
  *{box-sizing:border-box}body{background:#f4f7fa;color:#112642;font:16px/1.9 Tahoma,sans-serif;margin:0}main{max-width:42rem;margin:auto;padding:16px}h1{font-size:1.3rem}a{color:#066e6b}label,section,textarea{display:block;background:white;border:1px solid #d5dfe6;border-radius:16px;padding:14px;margin:12px 0;overflow-wrap:anywhere}textarea{font:inherit;width:100%}button{cursor:pointer;background:#087c78;color:white;border:0;padding:10px 20px;font:inherit;border-radius:30px}input{width:20px;height:20px;vertical-align:middle}strong{color:#953d19}small{display:block}</style>
  <main><a href="/fa/admin">بازگشت به مدیریت</a><h1>ورود نتایج دارویی از TTAC</h1>${body}</main></html>`, { headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://nfi.ttac.ir; frame-ancestors 'none'; base-uri 'none'",
  } });
}

export async function GET() {
  if (!(await admin())) return new Response(null, { status: 403 });
  return page(`<section><form action="https://nfi.ttac.ir/search" method="get" target="_blank" rel="noopener noreferrer">
    <label>جستجوی مدیر در سامانه رسمی TTAC
    <input type="search" dir="auto" name="q" required maxlength="100" style="display:block;width:100%;height:48px;border:1px solid #90b3b1;border-radius:10px;padding:8px;font:inherit" placeholder="مثلا متفورمین"></label>
    <button type="submit">جستجو در TTAC ↗</button></form>
    <p>پس از جستجو، متن یک یا چند کارت را از نام فارسی تا تعداد در بسته انتخاب و کپی کنید. متن را اینجا بچسبانید. لینک یا عکس به‌تنهایی کافی نیست.</p>
    <form method="post" action="${path}"><textarea required name="text" dir="auto" rows="9" maxlength="150000" aria-label="متن نتایج" placeholder="متن نتایج را اینجا بچسبانید"></textarea><button>پیش‌نمایش و بررسی</button></form></section>
    <small>فقط ردیف‌های انتخاب‌شده ثبت می‌شوند. شرکت صاحب پروانه به‌تنهایی نشان‌دهنده تولید داخل نیست.</small>`);
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== "https://pharmavault.ir" || !(await admin())) return new Response(null, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || Number(request.headers.get("content-length")) > 1500000) return new Response(null, { status: 413 });
  const form = await request.formData();
  const raw = String(form.get("text") ?? "");
  const back = `<p><a href="${path}">ورود نتایج دیگر</a></p>`;
  if (!raw || raw.length > 150000) return page("متن کامل را در چند بخش کوچک‌تر وارد کنید." + back);
  const rows = parseNfiPaste(raw);
  if (!rows.length || rows.length > 250) return page("متن کامل حداکثر 250 کارت را با نام و مشخصات کپی کنید." + back);
  const pool = await db();
  const valid = rows.flatMap(r => r.card && !r.issue ? [r.card] : []);
  const selected = new Set(form.getAll("irc").map(String));
  if (form.get("save") === "yes") {
    const payload = valid.filter(c => selected.has(c.productCode)).map(c => ({ code: c.productCode, data: { ...c, source: "TTAC" }, search: searchText(c) }));
    if (!payload.length) return page("هیچ مورد مجازی انتخاب نشد." + back);
    const result = await pool.query(`insert into iran_drug_products(product_code, data, search, seen_at, price_read_at)
      select p->>'code', p->'data', p->>'search', now(), now() from jsonb_array_elements($1::jsonb) p
      on conflict (product_code) do nothing`, [JSON.stringify(payload)]);
    return page(`<section>${result.rowCount} فرآورده جدید ثبت شد. اطلاعات قبلی تغییر نکرد.</section><a href="/fa/pharmacy#iran-drugs">جستجو در فارماوالت</a>${back}`);
  }
  const existing = new Set((await pool.query<{ product_code: string }>("select product_code from iran_drug_products where product_code=any($1::text[])", [valid.map(c => c.productCode)])).rows.map(r => r.product_code));
  const preview = rows.map(({ card: c, issue }, i) => {
    if (!c) return `<section>ردیف ${i + 1} · اطلاعات ناقص یا قالب ناشناخته</section>`;
    const reason = issue === "expired" ? "تاریخ اعتبار گذشته است" : issue === "duplicate" ? "کد تکراری در متن" : existing.has(c.productCode) ? "از قبل ذخیره شده" : "";
    return `<label>${reason ? '<strong>' + reason + '</strong><br>' : '<input type="checkbox" name="irc" value="' + c.productCode + '"> '}
      <b>${esc(c.titleFa)}</b><small dir="ltr">${esc(c.titleEn)}</small>
      صاحب پروانه — ${esc(c.licenseHolder)}<br>صاحب برند — ${esc(c.brandOwner)}
      <small dir="ltr">IRC ${c.productCode} · GTIN ${c.gtin || "—"}</small>
      کد ژنریک ${c.genericCode} · اعتبار <bdi>${c.validUntil}</bdi><br>${c.priceRial.toLocaleString("en-US")} ریال · ${c.pack}</label>`;
  }).join("");
  return page(`<p>${rows.length} ردیف شناسایی شد. مشخصات را با سامانه رسمی تطبیق دهید و فقط موارد تأییدشده را علامت بزنید.</p>
    <form method="post" action="${path}"><textarea hidden style="display:none" name="text">${esc(raw)}</textarea>${preview}
    ${valid.some(c => !existing.has(c.productCode)) ? '<button name="save" value="yes">ثبت موارد انتخاب‌شده</button>' : 'مورد جدید قابل ثبت نیست.'}</form>${back}`);
}
