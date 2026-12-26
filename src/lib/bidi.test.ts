import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isolateLatin, isolateText, showMixed } from "./bidi.ts";

const LRI = "\u2066";
const PDI = "\u2069";
const iso = (run: string) => `${LRI}${run}${PDI}`;
const withDigits = (text: string, zero: number) => text.replace(/[0-9]/g, (digit) => String.fromCharCode(zero + Number(digit)));
const fa = (text: string) => withDigits(text, 0x06f0);
const ar = (text: string) => withDigits(text, 0x0660);

describe("isolateLatin number and unit order", () => {
  it("keeps an English-digit quantity with its SI unit in one isolate", () => {
    assert.equal(isolateLatin("حجم 100 mL"), `حجم ${iso("100 mL")}`);
    assert.equal(isolateLatin("غلظت 10 mg/mL"), `غلظت ${iso("10 mg/mL")}`);
    assert.equal(isolateLatin("دما 25 °C"), `دما ${iso("25 °C")}`);
    assert.equal(isolateLatin("حد 2 ppm"), `حد ${iso("2 ppm")}`);
  });

  it("keeps a Persian-digit quantity with its Latin unit in one isolate", () => {
    assert.equal(isolateLatin(`حجم ${fa("100")} mL`), `حجم ${iso(`${fa("100")} mL`)}`);
    assert.equal(isolateLatin(`حجم ${fa("100")}mL`), `حجم ${iso(`${fa("100")}mL`)}`);
    assert.equal(isolateLatin(`مقدار ${fa("10")} mg`), `مقدار ${iso(`${fa("10")} mg`)}`);
    assert.equal(isolateLatin(`دما ${fa("25")} °C`), `دما ${iso(`${fa("25")} °C`)}`);
    assert.equal(isolateLatin(`غلظت ${fa("0.5")} mg/mL`), `غلظت ${iso(`${fa("0.5")} mg/mL`)}`);
    assert.equal(isolateLatin(`محدوده ${fa("10")}–${fa("20")} mg`), `محدوده ${iso(`${fa("10")}–${fa("20")} mg`)}`);
  });

  it("keeps an Arabic-Indic quantity with its Latin unit in one isolate", () => {
    assert.equal(isolateLatin(`حجم ${ar("100")} mL`), `حجم ${iso(`${ar("100")} mL`)}`);
    assert.equal(isolateLatin(`غلظت ${ar("0.5")} mg/mL`), `غلظت ${iso(`${ar("0.5")} mg/mL`)}`);
  });

  it("leaves a Persian number with no Latin unit as ordinary Persian text", () => {
    assert.equal(isolateLatin(`در ${fa("3")} مرحله`), `در ${fa("3")} مرحله`);
    assert.equal(isolateLatin(`سال ${fa("1405")}`), `سال ${fa("1405")}`);
    assert.equal(isolateLatin(`در ${ar("3")} مرحله`), `در ${ar("3")} مرحله`);
  });

  it("still isolates a following English term after a Persian-digit quantity", () => {
    assert.equal(isolateLatin(`حجم ${fa("100")} mL Medium`), `حجم ${iso(`${fa("100")} mL`)} ${iso("Medium")}`);
  });
});

describe("isolateLatin existing contracts", () => {
  it("leaves text with no Persian script unchanged", () => {
    assert.equal(isolateLatin("900 mL Medium"), "900 mL Medium");
    assert.equal(isolateLatin("USP <711>"), "USP <711>");
    assert.equal(isolateLatin("Ph. Eur. 2.9.3"), "Ph. Eur. 2.9.3");
    assert.equal(isolateLatin("(S1 + S2) ≥ Q"), "(S1 + S2) ≥ Q");
  });

  it("leaves text that already holds isolates unchanged", () => {
    const already = `already ${iso("HPLC")} isolated`;
    assert.equal(isolateLatin(already), already);
  });

  it("keeps a label and its value as separate runs", () => {
    assert.equal(isolateLatin("A1: آزادسازی"), `${iso("A1")}: آزادسازی`);
    assert.equal(isolateLatin("مسئله 9: Validation"), `مسئله ${iso("9")}: ${iso("Validation")}`);
  });

  it("isolates English terms beside Persian", () => {
    assert.equal(isolateLatin("حد 2 ppm و HPLC"), `حد ${iso("2 ppm")} و ${iso("HPLC")}`);
    assert.equal(isolateLatin("یک Lubricant است."), `یک ${iso("Lubricant")} است.`);
  });
});

describe("isolateText and showMixed contracts", () => {
  it("isolates a wholly Latin string", () => {
    assert.equal(isolateText("5 Whys"), iso("5 Whys"));
    assert.equal(isolateText("100 mL"), iso("100 mL"));
    assert.equal(isolateText("HPLC"), iso("HPLC"));
  });

  it("isolates a Persian-digit quantity that also carries a Latin unit", () => {
    assert.equal(isolateText(`${fa("100")} mL`), iso(`${fa("100")} mL`));
  });

  it("leaves Persian text without Latin runs unchanged", () => {
    assert.equal(isolateText("فارسی"), "فارسی");
  });

  it("keeps a citation marker as one left-to-right run", () => {
    const out = showMixed("افزوده می‌شود. [1]");
    assert.equal(out.includes(iso("[1]")), true);
    assert.equal(out.includes(`[${LRI}`), false);
  });

  it("still isolates an English term beside the citation", () => {
    const out = showMixed("یک Lubricant است. [1]");
    assert.equal(out.includes(iso("Lubricant")), true);
    assert.equal(out.includes(iso("[1]")), true);
  });
});
