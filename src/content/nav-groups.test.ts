import assert from "node:assert/strict";
import { test } from "node:test";
import { beautyMagazine, navGroups } from "./nav-groups.ts";

test("menu, footer and homepage groups keep the owner-approved order and labels", () => {
  assert.deepEqual(
    navGroups.map((group) => group.key),
    ["ai", "supply", "rnd", "qc", "qa", "ra", "pharmacy", "bd", "education"],
  );
  assert.deepEqual(
    navGroups.map((group) => group.title.fa),
    [
      "هوش مصنوعی فارماوالت (PharmaVault AI)",
      "بازرگانی و تأمین (Supply Chain)",
      "تحقیق و توسعه (R&D)",
      "کنترل کیفیت (QC)",
      "تضمین کیفیت (QA)",
      "امور رگولاتوری (RA)",
      "داروخانه و بالینی (Pharmacy)",
      "تحلیل بازار دارویی ایران (BD)",
      "آموزش (Education)",
    ],
  );
  assert.equal(navGroups.find((group) => group.key === "supply")?.items[0]?.label.fa, "بانک تأمین‌کنندگان مواد اولیه دارویی");
  assert.deepEqual(
    navGroups.find((group) => group.key === "rnd")?.items.map((item) => item.label.fa),
    [
      "پایگاه داده مواد مؤثره (API)",
      "پایگاه داده مواد جانبی (Excipients)",
      "طراحی هوشمند فرمولاسیون",
      "محاسبات داروسازی",
      "مدیریت پروژه‌های R&D",
    ],
  );
  assert.deepEqual(
    navGroups.find((group) => group.key === "qc")?.items.map((item) => [item.label.fa, item.href]),
    [
      ["آنالیز و روش‌های کنترل کیفیت", "qc"],
      ["ساخت گواهی آنالیز (CoA)", "coa-builder"],
      ["ماشین‌حساب‌های هوشمند", "tools"],
    ],
  );
  assert.equal(navGroups.find((group) => group.key === "rnd")?.items.find((item) => item.key === "tools")?.href, "tools");
  assert.equal(navGroups.find((group) => group.key === "pharmacy")?.href, "pharmacy");
  assert.deepEqual(
    navGroups.find((group) => group.key === "pharmacy")?.items.map((item) => item.href),
    ["pharmacy/interactions", "pharmacy/supplements", "pharmacy/pediatric-dose", "pharmacy/leaflets"],
  );
  const dashboard = navGroups.find((group) => group.key === "bd")?.items[0];
  assert.equal(dashboard?.label.fa, "داشبورد آمارنامه دارویی");
  assert.equal(dashboard?.comingSoon, undefined);
  assert.equal(dashboard?.href, "bd");
  assert.equal(beautyMagazine.title.fa, "مجله فارماوالت بیوتی");
  assert.equal(beautyMagazine.title.en, "PharmaVault Beauty Magazine");
  assert.equal(beautyMagazine.href, "/fa/beauty");
});
