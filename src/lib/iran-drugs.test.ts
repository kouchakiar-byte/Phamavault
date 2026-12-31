import { nfiPage, nfiTerm, parseNfiPaste, tehranJalali } from "./nfi-paste.ts";
import { nfiSearchUrl, parseNfiAnswer } from "./nfi-api.ts";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expandNames, expandWords, foldName, likeContains } from "./iran-drug-match.ts";
import {
  validDesktopPage,
  afterDiscoveryProbe,
  codesToWithdraw,
  decidePage,
  initialCheckpoint,
  isStaleSnapshot,
  LIST_PAGE_CAP,
  NAME_PAGE_CAP,
  nextPriceReadAt,
  normalizeCheckpoint,
  pageStep,
  STALE_AFTER_MS,
} from "./iran-drug-sync-logic.ts";

describe("TTAC mobile paste", () => {
  const now = new Date("2026-12-24T01:00:00Z");
  const sample = `متفورمین
نتایج جستجو - حدود 199 نتیجه
متفورمین کامپ هگزال قرص خوراکی 500 mg/5 mg
METFORMIN HYDROCHLORIDE / GLIBENCLAMIDE · METFORMIN COMP HEXAL TABLET ORAL 500 mg/5 mg
صاحب پروانه: داروسازی بهستان
صاحب برند: داروسازی بهستان
تاریخ اعتبار پروانه تولید یا واردات
1395/12/20
IRC: 5155752199680611
GTIN: 06260782100228
کد ژنریک: 17197
قیمت مصرف‌کننده
226,200 ریال
تعداد در بسته
30 عدد`;
  const current = sample.replace("1395", "1406");
  it("checks TTAC page cards before supplementing the snapshot", () => {
    const rows = nfiPage(current.replace("حدود 199", "حدود\n199"), now);
    assert.equal(rows[0]?.titleEn, "METFORMIN HYDROCHLORIDE / GLIBENCLAMIDE");
    assert.equal(rows[0]?.brandEn, "METFORMIN COMP HEXAL TABLET ORAL 500 mg/5 mg");
    assert.equal(nfiPage(sample, now).length, 0);
    assert.equal(nfiPage(current + "\n" + current, now).length, 0);
    assert.equal(nfiPage("<html></html>", now).length, 0);
  });
  it("maps names without forwarding free text", () => {
    assert.equal(nfiTerm("اپی نفرین", [], []), "epinephrine");
    assert.equal(nfiTerm("متفورمین", [], []), "metformin");
    assert.equal(nfiTerm("test message", ["metformin"], []), undefined);
  });
  it("does not offer an expired license and preserves the GTIN leading zero", () => {
    const [r] = parseNfiPaste(sample, now);
    assert.equal(r.issue, "expired");
    assert.equal(r.card?.gtin, "06260782100228");
    assert.equal(r.card?.priceRial, 226200);
    assert.equal(r.card?.genericCode, "17197");
    assert.equal(tehranJalali(now), "1405/10/03");
  });
  it("normalizes Persian digits and detects duplicates across consecutive cards", () => {
    const digits = current.replace(/\d/g, d => String.fromCharCode(0x06f0 + Number(d)));
    const rows = parseNfiPaste(digits + "\n" + current, now);
    assert.deepEqual(rows.map(r => r.issue), ["duplicate", "duplicate"]);
    assert.equal(parseNfiPaste(digits, now)[0].issue, "");
    assert.equal(parseNfiPaste(current.replace("226,200", "22,6"), now)[0].issue, "invalid");
    assert.equal(parseNfiPaste("https://nfi.ttac.ir/", now).length, 0);
  });
});

describe("register answer (JSON)", () => {
  const row = {
    Irc: "1630641376119198", GTIN: "06260155801646", LicenseOwnerCompanyName: "دارو سازی حکیم", BrandOwnerCompanyName: "دارو سازی حكيم",
    DrugGenericName: "LOSARTAN POTASSIUM", BrandName: "LOSARTAN-HAKIM   TABLET ORAL 25 mg  ", PersianBrandName: "لوزارتان-حکیم   قرص خوراکی 25 mg  ",
    GenericCode: "1822", PackageCount: 100, ConsumerPrice: "3500000", ExpirationDate: "2028-12-09T23:59:59",
  };
  const answer = (...rows: unknown[]) => JSON.stringify({ Data: { $values: rows }, RecordsTotal: 151, IsSuccess: true });

  it("reads a product with its brand, price, pack and licence date", () => {
    const got = parseNfiAnswer(answer(row));
    assert.equal(got?.total, 151);
    const [d] = got!.drugs;
    assert.equal(d.titleEn, "LOSARTAN POTASSIUM TABLET ORAL 25 mg");
    assert.equal(d.brandEn, "Losartan-Hakim");
    assert.equal(d.brandFa, "لوزارتان-حکیم");
    assert.equal(d.brandOwner, "دارو سازی حکیم");
    assert.equal(d.priceRial, 3500000);
    assert.equal(d.pack, "100 عدد");
    assert.equal(d.validUntil, "1407/09/19");
  });

  it("gives no brand to a product sold under its generic name", () => {
    const [d] = parseNfiAnswer(answer({ ...row, BrandName: "ATORVASTATIN   TABLET ORAL 40 mg", DrugGenericName: "ATORVASTATIN (AS CALCIUM)" }))!.drugs;
    assert.equal(d.brandEn, "");
    assert.equal(d.brandFa, "");
  });

  it("drops an unreadable record but still counts it", () => {
    const got = parseNfiAnswer(answer(row, { ...row, Irc: "12" }, { ...row, ExpirationDate: null }));
    assert.equal(got?.drugs.length, 1);
    assert.equal(got?.rows, 3);
    assert.equal(parseNfiAnswer(answer({ ...row, ConsumerPrice: "0" }))?.drugs[0].priceRial, null);
  });

  it("does not take a web page or a failed answer for an empty register", () => {
    assert.equal(parseNfiAnswer("<!doctype html><div id=q-app></div>"), null);
    assert.equal(parseNfiAnswer(JSON.stringify({ IsSuccess: false })), null);
    assert.equal(parseNfiAnswer(answer())?.rows, 0);
    assert.equal(nfiSearchUrl("a b", 2), "https://nfi.ttac.ir/api/Search/Name?name=a%20b&pageNumber=2");
  });
});

const day = 24 * 60 * 60 * 1000;

const NAMES = ["epinephrine", "adrenaline", "acetaminophen", "paracetamol", "penicillin"];
const PAIRS: Record<string, string[]> = {
  epinephrine: ["adrenaline"],
  adrenaline: ["epinephrine"],
  acetaminophen: ["paracetamol"],
  paracetamol: ["acetaminophen"],
};
const spell = (word: string) => [foldName(word), ...(PAIRS[foldName(word)] ?? [])];

describe("name folding and INN expansion", () => {
  it("folds Arabic letters, Persian digits and ZWNJ", () => {
    assert.equal(foldName("متفورمين"), "متفورمین");
    assert.equal(foldName("ك"), "ک");
    assert.equal(foldName("\u06f1\u06f2a"), "12a");
    assert.equal(foldName("a‌b"), "a b");
  });

  it("expands Epi to epinephrine and adrenaline", () => {
    const [group] = expandWords("Epi", NAMES, spell);
    assert.ok(group.includes("epi"));
    assert.ok(group.includes("epinephrine"));
    assert.ok(group.includes("adrenaline"));
  });

  it("expands a full US name to the INN", () => {
    const group = expandNames("acetaminophen", NAMES, spell);
    assert.ok(group.includes("acetaminophen"));
    assert.ok(group.includes("paracetamol"));
  });

  it("keeps each word as its own group and drops words under 3 characters", () => {
    assert.equal(expandWords("ab", NAMES, spell).length, 0);
    const groups = expandWords("epi pen", NAMES, spell);
    assert.equal(groups.length, 2);
    assert.ok(groups[0].includes("adrenaline"));
    assert.ok(groups[1].includes("pen"));
  });

  it("escapes LIKE wildcards in a contains pattern", () => {
    assert.equal(likeContains("100%"), "%100\\%%");
    assert.equal(likeContains("a_b"), "%a\\_b%");
    assert.equal(likeContains("a\\b"), "%a\\\\b%");
  });
});

describe("sync bookkeeping", () => {
  const seen = new Set(["a", "b"]);

  it("reads a page as next, end, stuck or empty", () => {
    assert.equal(decidePage([], 100, seen), "empty");
    assert.equal(decidePage([{ productCode: "" }], 100, seen), "empty");
    assert.equal(decidePage([{ productCode: "a" }, { productCode: "b" }], 100, seen), "stuck");
    assert.equal(
      decidePage(Array.from({ length: 100 }, (_, i) => ({ productCode: `n${i}` })), 100, seen),
      "next",
    );
    assert.equal(decidePage([{ productCode: "a" }, { productCode: "fresh" }], 100, seen), "end");
  });

  it("treats a dead register as fatal and a rejected empty query as a name walk", () => {
    assert.equal(afterDiscoveryProbe({ ok: false, status: null, unreadable: false, decision: null }), "fatal");
    assert.equal(afterDiscoveryProbe({ ok: false, status: 500, unreadable: false, decision: null }), "fatal");
    assert.equal(afterDiscoveryProbe({ ok: false, status: 404, unreadable: false, decision: null }), "names");
    assert.equal(afterDiscoveryProbe({ ok: true, status: null, unreadable: true, decision: "empty" }), "names");
    assert.equal(afterDiscoveryProbe({ ok: true, status: null, unreadable: false, decision: "stuck" }), "names");
    assert.equal(afterDiscoveryProbe({ ok: true, status: null, unreadable: false, decision: "end" }), "list-done");
    assert.equal(afterDiscoveryProbe({ ok: true, status: null, unreadable: false, decision: "next" }), "list-more");
  });

  it("stops a known listing when a page adds nothing new", () => {
    assert.equal(pageStep("next"), "next");
    assert.equal(pageStep("end"), "stop");
    assert.equal(pageStep("stuck"), "stop");
    assert.equal(pageStep("empty"), "stop");
  });

  it("keeps the price date when the price is unchanged", () => {
    const prev = { priceRial: 660000, priceReadAt: "2026-10-25T14:31:51.000Z" };
    assert.equal(nextPriceReadAt(prev, 660000, "2026-12-16T00:00:00.000Z"), prev.priceReadAt);
    assert.equal(nextPriceReadAt(prev, 700000, "2026-12-16T00:00:00.000Z"), "2026-12-16T00:00:00.000Z");
    assert.equal(nextPriceReadAt(null, 660000, "2026-12-16T00:00:00.000Z"), "2026-12-16T00:00:00.000Z");
    assert.equal(nextPriceReadAt({ priceRial: 660000, priceReadAt: null }, 660000, "now"), "now");
  });

  it("marks IRCs withdrawn only after a finished sync that saw the whole list", () => {
    const rows = [
      { code: "seen", syncId: "9" },
      { code: "old", syncId: "3" },
      { code: "legacy", syncId: null },
    ];
    assert.deepEqual(codesToWithdraw(rows, "9", false, false), []);
    assert.deepEqual(codesToWithdraw(rows, "9", true, true), []);
    assert.deepEqual(codesToWithdraw(rows, "9", true, false), ["old", "legacy"]);
  });

  it("treats a missing or week-old snapshot as stale", () => {
    const now = Date.parse("2026-12-16T00:00:00.000Z");
    assert.equal(isStaleSnapshot(null, now), true);
    assert.equal(isStaleSnapshot(new Date(now - STALE_AFTER_MS - day), now), true);
    assert.equal(isStaleSnapshot(new Date(now - day), now), false);
    assert.equal(STALE_AFTER_MS, 7 * day);
  });

  it("keeps a page cap large enough for a long INN and for the full list", () => {
    assert.ok(NAME_PAGE_CAP >= 10);
    assert.ok(LIST_PAGE_CAP >= 500);
    assert.equal(normalizeCheckpoint(null).strategy, "discover-p1");
    assert.equal(normalizeCheckpoint({ strategy: "names", nameIndex: 4, truncated: true }).nameIndex, 4);
    assert.equal(normalizeCheckpoint({ strategy: "nope" }).strategy, initialCheckpoint().strategy);
  });
});

describe("desktop register import", () => {
  const item = { productCode: "1234567890123456", genericCode: "817", titleFa: "", titleEn: "Test", brandOwner: "A", licenseHolder: "B", priceRial: 2000 };
  const label = "صاحب برند";
  it("accepts a complete card and an explicit no-results page", () => {
    assert.equal(validDesktopPage([item], label, 100), true);
    assert.equal(validDesktopPage([], "موردی یافت نشد", 100), true);
  });
  it("rejects challenges, malformed and partially parsed cards", () => {
    assert.equal(validDesktopPage([], "Please sign in", 100), false);
    assert.equal(validDesktopPage([], label + " یافت نشد", 100), false);
    assert.equal(validDesktopPage([item], label.repeat(2), 100), false);
    assert.equal(validDesktopPage([item, item], label.repeat(2), 100), false);
    assert.equal(validDesktopPage([{ ...item, productCode: "x" }], label, 100), false);
    assert.equal(validDesktopPage([{ ...item, priceRial: Infinity }], label, 100), false);
    assert.equal(validDesktopPage([item], label, 0), false);
  });
});
