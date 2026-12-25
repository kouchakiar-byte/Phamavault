import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { solveCalculation } from "./site-calc.ts";

describe("site calculators used by PharmaVault AI", () => {
  it("uses the powder-flow equations for bulk and tapped density", () => {
    const text = "شاخص Carr و نسبت Hausner را برای دانسیته توده 0.45 g/mL و دانسیته ضربه‌ای 0.58 g/mL حساب کنید.";
    const solved = solveCalculation(text);
    assert.ok(solved);
    assert.match(solved.prompt, /22\.413793/);
    assert.match(solved.prompt, /Passable/);
    assert.match(solved.prompt, /1\.288888/);
    const carr = (100 * (0.58 - 0.45)) / 0.58;
    const hausner = 0.58 / 0.45;
    assert.match(solved.prompt, new RegExp(String(carr)));
    assert.match(solved.prompt, new RegExp(String(hausner)));
  });

  it("uses the sample standard deviation for an RSD", () => {
    const solved = solveCalculation("RSD این اعداد را حساب کن: 10, 12, 14");
    assert.ok(solved);
    assert.match(solved.prompt, /mean: 12/);
    assert.match(solved.prompt, /16\.6666/);
  });

  it("converts units and dilutes with the site relations", () => {
    const converted = solveCalculation("5 g را به mg تبدیل کن");
    assert.ok(converted);
    assert.match(converted.prompt, /5000/);
    const diluted = solveCalculation("10 mL of 5% diluted to 100 mL");
    assert.ok(diluted);
    assert.match(diluted.prompt, /C2 = C1 × V1 \/ V2 = 0.5%/);
    const potency = solveCalculation("برای 100 mg با خلوص 98% چقدر وزن کنیم؟");
    assert.ok(potency);
    assert.match(potency.prompt, /102\.040816/);
  });

  it("blends HLB with the site equation", () => {
    const solved = solveCalculation("HLB low 4.3 high 15.0 required 10 mass 10 g");
    assert.ok(solved);
    const fraction = (10 - 4.3) / (15 - 4.3);
    assert.match(solved.prompt, new RegExp(String(fraction)));
    assert.match(solved.prompt, /HLB blending/);
  });

  it("computes isotonicity, buffer ratio, f2, AV, KF, SST, LOD, Arrhenius, endotoxin, salt factor and paediatric mg/kg", () => {
    const iso = solveCalculation("isotonicity 1% drug E 0.23 volume 30 mL NaCl E 1");
    assert.ok(iso);
    assert.match(iso.prompt, /0\.27/);
    assert.match(iso.prompt, /0\.201/);

    const buf = solveCalculation("Henderson-Hasselbalch pKa 4.76 pH 4.76 50 mM");
    assert.ok(buf);
    assert.match(buf.prompt, /25/);

    const f2 = solveCalculation("similarity factor f2 reference 50 70 90 test 50 70 90");
    assert.ok(f2);
    assert.match(f2.prompt, /f2 = .* = 100/);

    const av = solveCalculation("USP <905> content uniformity 98 99 100 101 100 99 100 101 100 102");
    assert.ok(av);
    assert.match(av.prompt, /AV =/);

    const kf = solveCalculation("Karl Fischer standard 20 mg standard reagent 4 mL sample weight 250 mg sample reagent 2 mL");
    assert.ok(kf);
    assert.match(kf.prompt, /5 mg\/mL/);
    assert.match(kf.prompt, /4%/);

    const sst = solveCalculation("system suitability tR1 4 tR2 5 Wh1 0.2 Wh2 0.2 W 0.05 0.4 f 0.16");
    assert.ok(sst);
    const plates = 5.54 * (5 / 0.2) ** 2;
    assert.match(sst.prompt, new RegExp(String(plates)));

    const lin = solveCalculation("linearity ICH Q2 x: 1 2 3 y: 2 4 6");
    assert.ok(lin);
    assert.match(lin.prompt, /Slope S: 2/);

    const kin = solveCalculation("Arrhenius shelf life k1 0.001 T1 40 T2 25 Ea 80 initial 100% limit 90%");
    assert.ok(kin);
    assert.match(kin.prompt, /k2 =/);

    const eli = solveCalculation("bacterial endotoxin parenteral K 5 dose 70 body mass 70 kg lambda 0.125 concentration 1");
    assert.ok(eli);
    assert.match(eli.prompt, /EL = K \/ M = 5/);
    assert.match(eli.prompt, /MVD = .* = 40/);

    const salt = solveCalculation("salt factor 1.17 for 100 mg base assay 100%");
    assert.ok(salt);
    assert.match(salt.prompt, /117/);

    const ped = solveCalculation("محاسبه دوز کودکان استامینوفن برای وزن 10 kg");
    assert.ok(ped);
    assert.match(ped.prompt, /100/);
    assert.match(ped.prompt, /150/);
  });
});
