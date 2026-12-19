import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classify } from "./classifier.ts";

describe("PharmaVault Classifier", () => {
  it("sends a formulation question to Model 1", () => {
    const text = "چرا مرطوب‌شدن بیش از حد در wet granulation انحلال را کند می‌کند و مقدار Binder را چگونه باید تغییر داد؟";
    assert.equal(classify(text, 0).slot, "model1");
  });

  it("sends a regulatory question to Model 1", () => {
    const text = "الزامات ICH Q1A برای شرایط نگهداری پایداری در پرونده CTD چیست و کدام داده باید در ماژول کیفیت بیاید؟";
    assert.equal(classify(text, 0).slot, "model1");
  });

  it("sends plain arithmetic to Model 3", () => {
    const text = "شاخص Carr و نسبت Hausner را برای دانسیته توده 0.45 g/mL و دانسیته ضربه‌ای 0.58 g/mL حساب کنید.";
    assert.equal(classify(text, 0).slot, "model3");
    assert.equal(classify(text, 0).reason, "arithmetic");
    assert.equal(classify("2 + 2", 0).slot, "model3");
  });

  it("sends a short pharmaceutical question to Model 1", () => {
    assert.equal(classify("HPLC چیست؟", 0).slot, "model1");
    assert.equal(classify("نقش Disintegrant در قرص چیست؟", 0).slot, "model1");
  });

  it("sends a short formula request to Model 1", () => {
    assert.equal(classify("فرمول قرص ایبوپروفن 400 mg را بده", 0).slot, "model1");
    assert.equal(classify("فرمول قرص ایبوپروفن 400 mg را بده", 0).reason, "formula");
    assert.equal(classify("Design a 10 mg ODT", 0).slot, "model1");
  });

  it("sends an upload to Model 2 even when the text is technical", () => {
    assert.equal(classify("این SOP را با الزامات GMP مقایسه کن", 1).slot, "model2");
    assert.equal(classify("", 1).reason, "attachment");
  });

  it("keeps a long technical question on Model 1 when a calculation is only mentioned", () => {
    const text =
      "در فرمولاسیون قرص، over-lubrication با magnesium stearate چگونه سختی و dissolution را تغییر می‌دهد و برای اصلاح فرایند اختلاط Lubricant چه کنترل‌هایی در مقیاس پایلوت لازم است؟ " +
      "اگر RSD یکنواختی مخلوط هم بالا باشد، آیا باید geometric dilution را جدا از زمان اختلاط بررسی کرد و نتیجه را با USP content uniformity تطبیق داد؟";
    assert.equal(classify(text, 0).slot, "model1");
  });
});
