import assert from "node:assert/strict";
import test from "node:test";
import { normalizeMobile, isInternational, adminMobile } from "./account-phone.ts";
import { account } from "../content/account.ts";
import { checkoutAmount, normalizePurchase } from "./pricing.ts";

test("explicit Iranian prefixes retain domestic pricing", () => {
  const persian = "09123456789".replace(/\d/g, digit => String.fromCharCode(0x06f0 + Number(digit)));
  for (const raw of [persian, "+98 912 345 6789", "00989123456789"]) {
    assert.equal(normalizeMobile(raw), "09123456789");
  }
  assert.equal(adminMobile("9123456789"), "09123456789");
  assert.notEqual(normalizeMobile("9123456789"), adminMobile("9123456789"));
});
test("international formats round-trip, invalid input fails", () => {
  for (const raw of ["+44 7700 900123", "00447700900123", "447700900123", "9123456789", "989123456789"]) {
    const n = normalizeMobile(raw)!;
    assert.ok(isInternational(n));
    assert.equal(normalizeMobile(n), n);
  }
  for (const v of ["", "+98", "abc123456789", "++123456789", "123", "012345678"]) assert.equal(normalizeMobile(v), null);
});
test("server enforces full team tariff and preserves all domestic prices", () => {
  for (const [plan, amount] of [["individual",1200000],["team",7450000],["pharmacy",4250000]] as const) {
    const p = normalizePurchase({plan, seats: 6, months: 3})!;
    assert.equal(checkoutAmount(p,"09123456789"), amount * 3);
    assert.equal(checkoutAmount(p,"+447700900123"), plan === "team" ? 14900000 * 3 : null);
  }
  assert.equal(checkoutAmount(normalizePurchase({plan:"team", seats:7, months:12})!, "+447700900123"),15900000 * 12);
});

test("international card displays sections and seats, not organisation branding", () => {
  assert.equal(account.buy.internationalHint.fa, "دسترسی کامل به 12 بخش تخصصی برای 6 کاربر");
  assert.equal(account.buy.internationalHint.en, "Full access to 12 specialised sections for 6 users");
  assert.match(account.buy.internationalCheckoutHint.fa, /شمارهٔ ثبت‌شده/);
  assert.doesNotMatch(account.buy.internationalCheckoutHint.fa, /سازمانی/);
});
