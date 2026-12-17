import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ACCELERATED_MONTHS,
  LONG_TERM_MONTHS,
  addMonths,
  dissolutionFactors,
  gregorianToJalali,
  isoOf,
  jalaliToGregorian,
  parseISO,
  percentWw,
  rpn,
  rpnBand,
  stabilitySchedule,
  sumMg,
  toJalaliString,
} from "./calc.ts";

describe("Jalali conversion", () => {
  it("converts 2026-12-16 to 1405/09/25 and back", () => {
    assert.deepEqual(gregorianToJalali(2026, 12, 16), { y: 1405, m: 9, d: 25 });
    assert.equal(toJalaliString("2026-12-16"), "1405/09/25");
    assert.deepEqual(jalaliToGregorian(1405, 9, 25), { y: 2026, m: 12, d: 16 });
  });

  it("round-trips a year of dates, including the last day of Esfand", () => {
    const start = Date.UTC(2024, 2, 20);
    for (let i = 0; i < 400; i++) {
      const dt = new Date(start + i * 86400000);
      const g = { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
      const j = gregorianToJalali(g.y, g.m, g.d);
      assert.deepEqual(jalaliToGregorian(j.y, j.m, j.d), g);
    }
  });

  it("rejects a Jalali day that does not exist", () => {
    assert.equal(jalaliToGregorian(1405, 12, 31), null);
    assert.equal(jalaliToGregorian(1405, 7, 31), null);
  });
});

describe("stability schedule", () => {
  it("places long-term and accelerated pull points on the ICH Q1A(R2) months", () => {
    const rows = stabilitySchedule("2026-01-31", true, true);
    const long = rows.filter((r) => r.kind === "long").map((r) => r.month);
    const acc = rows.filter((r) => r.kind === "acc").map((r) => r.month);
    assert.deepEqual(long, [...LONG_TERM_MONTHS]);
    assert.deepEqual(acc, [...ACCELERATED_MONTHS]);
    assert.equal(rows.find((r) => r.kind === "long" && r.month === 0)?.date, "2026-01-31");
    assert.equal(rows.find((r) => r.kind === "long" && r.month === 1), undefined);
    assert.equal(rows.find((r) => r.kind === "acc" && r.month === 3)?.date, "2026-04-30");
    assert.equal(rows.find((r) => r.kind === "long" && r.month === 36)?.date, isoOf(addMonths(parseISO("2026-01-31")!, 36)));
  });

  it("clamps the day when the target month is shorter", () => {
    assert.deepEqual(addMonths({ y: 2026, m: 1, d: 31 }, 1), { y: 2026, m: 2, d: 28 });
    assert.equal(stabilitySchedule("2024-01-31", false, true).find((r) => r.month === 1), undefined);
    assert.equal(stabilitySchedule("2024-01-31", false, true).find((r) => r.kind === "acc" && r.month === 3)?.date, "2024-04-30");
  });

  it("returns nothing for a blank start", () => {
    assert.deepEqual(stabilitySchedule("", true, true), []);
  });
});

describe("formulation percent and RPN", () => {
  it("computes % w/w from mg per unit", () => {
    const mgs = [500, 25, 15, 60, 45, 5];
    const total = sumMg(mgs);
    assert.equal(total, 650);
    assert.ok(Math.abs(percentWw(500, total) - (500 / 650) * 100) < 1e-9);
    assert.ok(Math.abs(mgs.reduce((a, mg) => a + percentWw(mg, total), 0) - 100) < 1e-9);
    assert.ok(Number.isNaN(percentWw(10, 0)));
  });

  it("computes RPN as S × O × D and rejects scores outside 1–10", () => {
    assert.equal(rpn(8, 3, 3), 72);
    assert.equal(rpn(10, 10, 10), 1000);
    assert.equal(rpn(0, 3, 3), null);
    assert.equal(rpn(1.5, 3, 3), null);
    assert.equal(rpnBand(72, 50, 100), "mid");
    assert.equal(rpnBand(100, 50, 100), "high");
    assert.equal(rpnBand(49, 50, 100), "low");
  });
});

describe("f2 and f1", () => {
  const points = [
    { t: 5, r: 38, x: 33 },
    { t: 10, r: 62, x: 57 },
    { t: 15, r: 78, x: 74 },
    { t: 20, r: 88, x: 85 },
    { t: 30, r: 96, x: 94 },
    { t: 45, r: 99, x: 98 },
  ];

  it("matches the similarity and difference factors for the sample profile", () => {
    const got = dissolutionFactors(points);
    assert.ok(got);
    const n = 6;
    const ssd = 25 + 25 + 16 + 9 + 4 + 1;
    const f2 = 50 * Math.log10((1 + ssd / n) ** -0.5 * 100);
    const f1 = (20 / 461) * 100;
    assert.equal(got.n, n);
    assert.ok(Math.abs(got.f2 - f2) < 1e-9);
    assert.ok(Math.abs(got.f1 - f1) < 1e-9);
    assert.equal(got.above85, 2);
    assert.equal(got.atLeast3, true);
    assert.equal(got.singlePointAbove85, false);
  });

  it("drops time zero and needs the remaining points", () => {
    const got = dissolutionFactors([
      { t: 0, r: 0, x: 0 },
      { t: 10, r: 50, x: 50 },
      { t: 20, r: 90, x: 90 },
    ]);
    assert.ok(got);
    assert.equal(got.n, 2);
    assert.equal(got.atLeast3, false);
    assert.ok(Math.abs(got.f2 - 100) < 1e-6);
    assert.equal(dissolutionFactors([{ t: 0, r: 0, x: 0 }]), null);
  });
});
