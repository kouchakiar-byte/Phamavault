/** Plain text copied from the public TTAC search results. Never render it as HTML. */
export function tehranJalali(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"].map(k => parts.find(p => p.type === k)?.value).join("/");
}

function clean(raw: string) {
  return raw.normalize("NFKC").replace(/[\u06f0-\u06f9\u0660-\u0669]/g, c => String(c.charCodeAt(0) & 15))
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/ي/g, "ی").replace(/ك/g, "ک")
    .replace(/\r/g, "\n").replace(/[ \t]+/g, " ").replace(/ *\n+ */g, "\n").trim();
}

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
function parseCard(head: string, body: string) {
  const title = head.split(/(?:نتایج\s*جستجو.*?\d+\s*نتیجه|تعداد\s*در\s*بسته\s*:?\s*\d+\s*عدد)/).at(-1)?.trim() ?? "";
  const lines = title.split("\n").filter(l => l && l !== "NFI");
  const at = lines.findIndex(l => /^[A-Za-z(][A-Za-z( -]*[A-Za-z]/.test(l));
  if (at <= 0) return null;
  const titleFa = flat(lines.slice(0, at).join(" "));
  const titleEn = flat(lines.slice(at).join(" "));
  if (!/[آ-ی]/.test(titleFa) || /[آ-ی]/.test(titleEn) || titleEn.length > 550 || titleFa.length > 350) return null;
  const text = flat(body).replace(/\bNFI\b/gi, " ");
  const owner = text.match(/^\s*:?\s*(.{1,160}?)\s*صاحب\s*برند\s*:?\s*(.{1,160}?)\s*تاریخ\s*اعتبار\s*پروانه\s*تولید\s*یا\s*واردات/);
  const info = text.match(/واردات\s*[?؟:]?\s*(1\d{3})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*IRC\s*:?\s*(\d{16})\s*(?:GTIN\s*:?\s*(\d{8,14})\s*)?کد\s*ژنریک\s*:?\s*(\d{1,12})\s*قیمت\s*مصرف\s*کننده\s*:?\s*(?:ریال\s*)?([\d,\u066c]+)\s*(?:ریال\s*)?تعداد\s*در\s*بسته\s*:?\s*(\d{1,7})\s*عدد/i);
  if (!/قیمت\s*مصرف\s*کننده\s*:?\s*(?:ریال|[\d,\u066c]+\s*ریال)/.test(text)) return null;
  if (!owner || !info || !owner[1].trim() || !owner[2].trim()) return null;
  if (!/^(?:\d+|\d{1,3}(?:[,\u066c]\d{3})+)$/.test(info[7]) || !Number(info[8])) return null;
  const priceRial = Number(info[7].replace(/[,\u066c]/g, ""));
  if (!Number.isSafeInteger(priceRial) || priceRial <= 0) return null;
  const m = Number(info[2]), d = Number(info[3]);
  if (!m || m > 12 || !d || d > (m <= 6 ? 31 : 30)) return null;
  const validUntil = [info[1], info[2].padStart(2, "0"), info[3].padStart(2, "0")].join("/");
  return { titleFa, titleEn, licenseHolder: owner[1].trim(), brandOwner: owner[2].trim(), validUntil,
    productCode: info[4], gtin: info[5] ?? "", genericCode: info[6], priceRial, pack: info[8] + " عدد",
    brandFa: "", brandEn: "", source: "https://nfi.ttac.ir/" };
}

export function parseNfiPaste(raw: string, now = new Date()) {
  const today = tehranJalali(now);
  const parts = clean(raw).split(/صاحب\s*پروانه/);
  const cards = parts.slice(1).map((s, i) => parseCard(parts[i], s));
  const counts = new Map<string, number>();
  for (const c of cards) if (c) counts.set(c.productCode, (counts.get(c.productCode) ?? 0) + 1);
  return cards.map(card => ({ card, issue: !card ? "invalid" : card.validUntil < today ? "expired" :
    counts.get(card.productCode) !== 1 ? "duplicate" : "" }));
}

/** Accept only complete, unique, unexpired cards. A partial page never proves absence. */
export function nfiPage(text: string, now = new Date()) {
  const normalized = clean(text).replace(/نتایج\s*جستجو[^\d]{0,64}[\d,\u066c]+\s*نتیجه/, "\nنتایج جستجو 1 نتیجه\n");
  return parseNfiPaste(normalized, now).flatMap(({ card, issue }) => {
    if (!card || issue || !/^\d+$/.test(card.genericCode) || /^0+$/.test(card.genericCode)) return [];
    // The second half is the trade title. Do not use its words as active ingredients.
    const [generic, product] = card.titleEn.split(/\s*[·•]\s*/);
    return [{ ...card, brandEn: product?.trim() || "", titleEn: generic.trim() || card.titleEn }];
  });
}

/** Only send a catalogue name to TTAC, never a visitor's free text. */
export function nfiTerm(term: string, seeds: readonly string[], aliases: readonly string[]) {
  const known = new Set(seeds);
  const compact = term.replace(/[\s‌]+/g, "");
  const common = new Map([
    ["اپینفرین", "epinephrine"], ["آدرنالین", "adrenaline"], ["متفورمین", "metformin"],
    ["کلوپیدوگرل", "clopidogrel"], ["استامینوفن", "acetaminophen"],
  ]);
  const name = common.get(compact);
  if (name) return name;
  return [term, compact, ...aliases].find(s => /^[a-z][a-z-]{3,49}$/.test(s) && known.has(s));
}
