import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { advisorCatalogue } from "../content/formulation-advisor.ts";
import * as dispensing from "./formulation-dispensing.ts";
import { advise, noFlags, rankRoutes, suggestComponents, type DosageForm, type Flags, type Input } from "./formulation-advisor.ts";

const flags = (patch: Partial<Flags> = {}): Flags => ({ ...noFlags, ...patch });

const solid = (form: DosageForm, extra: Partial<Input> = {}): Input => ({
  form,
  strength: 100,
  flags: flags(),
  components: suggestComponents(form, extra.route && extra.route !== "ts" ? extra.route : "dc", flags(extra.flags)).map((c, i) => ({ ...c, id: `c${i}` })),
  units: 100000,
  ...extra,
  flags: flags(extra.flags),
});

describe("solid oral IR backward compatibility", () => {
  for (const form of ["ir", "fc", "chew", "odt", "cap"] as DosageForm[]) {
    it(`ranks DC / WG / DG and balances a ${form} formula`, () => {
      const input = solid(form, { route: "dc" });
      const routes = rankRoutes(input);
      assert.deepEqual(
        routes.map((r) => r.route).sort(),
        ["dc", "dg", "wg"],
      );
      const result = advise(input, advisorCatalogue);
      assert.equal(result.family, "solid");
      assert.ok(result.rows.length >= 3);
      assert.ok(Math.abs(result.sum - 100) < 0.2);
      assert.equal(result.route, "dc");
      assert.ok(result.tooling || result.capsule);
    });
  }

  it("prefers wet granulation when flow is poor and the load is high", () => {
    const ranked = rankRoutes(solid("ir", { strength: 500, flags: flags({ poorFlow: true }), route: null }));
    assert.equal(ranked[0].route === "wg" || ranked[0].route === "dg", true);
  });
});

describe("modified-release and enteric", () => {
  it("suggests an HPMC matrix polymer for ER and reports multipoint dissolution", () => {
    const input = solid("er");
    const result = advise(input, advisorCatalogue);
    assert.ok(result.rows.some((r) => r.role === "pol"));
    assert.ok(result.specs.some((s) => s.code === "sDissEr"));
    assert.ok(result.findings.every((f) => f.code !== "needDis"));
  });

  it("adds subcoat and enteric process notes for DR, especially with an amine API", () => {
    const input = solid("dr", { flags: flags({ amine: true }) });
    const result = advise(input, advisorCatalogue);
    assert.ok(result.process.some((p) => p.code === "pSubcoat"));
    assert.ok(result.process.some((p) => p.code === "pEnteric"));
    assert.ok(result.specs.some((s) => s.code === "sDissDr"));
    assert.ok(result.findings.some((f) => f.code === "needSubcoat"));
    assert.ok(result.findings.some((f) => f.code === "nitrosamine"));
    assert.ok(result.coatMg > 0);
  });
});

describe("sterile / aseptic / parenteral", () => {
  it("prefers terminal sterilization for a stable injectable API", () => {
    const ranked = rankRoutes({ form: "inj_sol", strength: 10, flags: flags(), components: [], units: 1000, fillMl: 2 });
    assert.equal(ranked[0].route, "ts");
  });

  it("switches to aseptic filtration when heat, hydrolysis or oxidation flags are set", () => {
    for (const patch of [{ heat: true }, { hydrolysable: true }, { oxidizable: true }] as Partial<Flags>[]) {
      const ranked = rankRoutes({ form: "inj_sol", strength: 10, flags: flags(patch), components: [], units: 1000, fillMl: 2 });
      assert.equal(ranked[0].route, "af");
    }
  });

  it("builds an injectable formula with WFI, buffer, tonicity and sterile IPCs", () => {
    const result = advise({ form: "inj_sol", strength: 10, flags: flags({ oxidizable: true }), components: [], units: 5000, fillMl: 2, admin: "iv", multiDose: false, overfillMl: 0.2, processLossPct: 2, vialMl: 2 }, advisorCatalogue);
    assert.equal(result.route, "af");
    assert.ok(result.rows.some((r) => r.key === "wfi" && r.qs));
    assert.ok(result.rows.some((r) => r.role === "buf"));
    assert.ok(result.rows.some((r) => r.role === "ton"));
    assert.ok(result.rows.some((r) => r.role === "aox"));
    assert.ok(result.ipc?.some((n) => n.code === "iSterility"));
    assert.ok(result.process.some((p) => p.code === "pFilter022"));
    assert.ok(result.findings.some((f) => f.code === "injSingle"));
    assert.ok(result.steps?.some((s) => s.code === "stFill"));
    assert.deepEqual(
      result.steps?.map((s) => s.code),
      ["stCompound", "stFilter", "stGradeA", "stFill", "stSeal", "stInspect"],
    );
  });

  it("requires single-dose versus multi-dose and warns about benzyl alcohol in neonates", () => {
    const missing = advise({ form: "inj_sol", strength: 10, flags: flags(), components: [], units: 1000, fillMl: 2 }, advisorCatalogue);
    assert.ok(missing.findings.some((f) => f.code === "needPresentation"));
    const multi = advise(
      {
        form: "inj_sol",
        strength: 8.33,
        flags: flags({ heat: true }),
        components: [
          { id: "1", key: "wfi", role: "veh" },
          { id: "2", key: "benzyl", role: "pre" },
        ],
        units: 1000,
        fillMl: 2.4,
        multiDose: true,
      },
      advisorCatalogue,
    );
    assert.ok(multi.findings.some((f) => f.code === "benzylNeo"));
  });

  it("labels terminal-path filtration as bioburden reduction and includes overfill in the batch volume", () => {
    const result = advise({ form: "inj_sol", strength: 10, flags: flags(), components: [], units: 1000, fillMl: 2, multiDose: false, overfillMl: 0.2, processLossPct: 5, vialMl: 5 }, advisorCatalogue);
    assert.equal(result.route, "ts");
    assert.ok(result.process.some((p) => p.code === "pFilterBio"));
    assert.equal(result.process.some((p) => p.code === "pFilter022"), false);
    assert.ok((result.batchL ?? 0) > 2);
  });

  it("warns that preservatives are prohibited for large-volume IV", () => {
    const result = advise({ form: "inj_sol", strength: 5, flags: flags(), components: [], units: 100, fillMl: 50, admin: "iv", multiDose: true }, advisorCatalogue);
    assert.ok(result.findings.some((f) => f.code === "preservativeBan"));
  });

  it("marks WFI as removed for a lyophilized vial and uses the lyo route", () => {
    const result = advise({ form: "lyo", strength: 50, flags: flags({ hydrolysable: true }), components: [], units: 2000, fillMl: 2, multiDose: false, vialMl: 6 }, advisorCatalogue);
    assert.equal(result.route, "lyo");
    assert.ok(result.rows.some((r) => r.key === "wfi" && r.removed));
    assert.ok(result.rows.some((r) => r.role === "bulk" || r.role === "lyo"));
    assert.ok(result.specs.some((s) => s.code === "sKf"));
    assert.ok(result.process.some((p) => p.code === "pPrimaryDry"));
    assert.ok(result.ipc?.some((n) => n.code === "iFilter"));
    assert.equal(result.container?.code, "cLyoVial");
    assert.equal(result.container?.values?.v, 6);
    assert.ok(result.score >= 70);
    assert.equal(result.risks.find((r) => r.cqa === "sterility")?.level, "medium");
  });

  it("ranks ophthalmic routes and warns about BAK with an acidic API", () => {
    const stable = rankRoutes({ form: "oph_sol", strength: 5, flags: flags(), components: [], units: 1000, fillMl: 5 });
    assert.equal(stable[0].route, "ts");
    const sensitive = rankRoutes({ form: "oph_sol", strength: 5, flags: flags({ heat: true }), components: [], units: 1000, fillMl: 5 });
    assert.equal(sensitive[0].route, "af");
    const result = advise(
      {
        form: "oph_sol",
        strength: 5,
        flags: flags({ acidic: true }),
        components: [
          { id: "1", key: "wfi", role: "veh" },
          { id: "2", key: "bak", role: "pre" },
        ],
        units: 1000,
        fillMl: 5,
        multiDose: true,
      },
      advisorCatalogue,
    );
    assert.ok(result.findings.some((f) => f.code === "bakAnionic"));
    assert.ok(result.specs.some((s) => s.code === "sOphPart"));
  });
});

describe("oral liquids and semi-solids", () => {
  it("builds an oral solution with benzoate pH guidance", () => {
    const result = advise({ form: "oral_sol", strength: 120, flags: flags({ poorlySoluble: true, bitter: true }), components: [], units: 1000, fillMl: 100 }, advisorCatalogue);
    assert.equal(result.route, "sol");
    assert.ok(result.rows.some((r) => r.key === "pw"));
    assert.ok(result.findings.some((f) => f.code === "benzoatePh"));
    assert.ok(result.ipc?.some((n) => n.code === "iAet"));
  });

  it("builds an oral suspension with a suspending agent", () => {
    const result = advise({ form: "oral_susp", strength: 100, flags: flags(), components: [], units: 800, fillMl: 100 }, advisorCatalogue);
    assert.equal(result.route, "susp");
    assert.ok(result.rows.some((r) => r.role === "sus"));
    assert.ok(result.specs.some((s) => s.code === "sSediment"));
  });

  it("builds an O/W cream with phenoxyethanol rather than relying on parabens", () => {
    const result = advise({ form: "cream", strength: 1, flags: flags(), components: [], units: 2000, packG: 30 }, advisorCatalogue);
    assert.equal(result.route, "emul");
    assert.ok(result.rows.some((r) => r.key === "phenoxy"));
    assert.ok(result.rows.some((r) => r.role === "emu"));
    assert.ok(result.specs.some((s) => s.code === "sIvrt"));
  });

  it("neutralizes a hydrogel without trolamine and flags NDELA if trolamine is added", () => {
    const clean = advise({ form: "gel", strength: 1, flags: flags(), components: [], units: 1000, packG: 30 }, advisorCatalogue);
    assert.ok(clean.rows.some((r) => r.key === "naoh" || r.key === "tris"));
    assert.equal(clean.rows.some((r) => r.key === "trolamine"), false);
    const bad = advise(
      {
        form: "gel",
        strength: 1,
        flags: flags({ amine: true }),
        components: [
          { id: "1", key: "pw", role: "veh" },
          { id: "2", key: "carbomer", role: "gel" },
          { id: "3", key: "trolamine", role: "neu" },
        ],
        units: 100,
        packG: 30,
      },
      advisorCatalogue,
    );
    assert.ok(bad.findings.some((f) => f.code === "trolamine"));
    assert.ok(bad.findings.some((f) => f.code === "nitrosamine"));
  });

  it("builds a hydrocarbon ointment and adds antioxidant when the API is oxidizable", () => {
    const result = advise({ form: "ointment", strength: 2, flags: flags({ oxidizable: true }), components: [], units: 500, packG: 20 }, advisorCatalogue);
    assert.equal(result.route, "fuse");
    assert.ok(result.rows.some((r) => r.key === "wsp" || r.role === "bas"));
    assert.ok(result.rows.some((r) => r.role === "aox"));
  });
});

describe("potency-corrected dispensing mass balance", () => {
  const kgFor = (result: ReturnType<typeof advise>, key: string) => result.batch.rows.find((row) => row.key === key)?.kg;
  const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

  it("flags a high-load formula when its only q.s. component became a disintegrant", () => {
    const result = advise(solid("ir", { strength: 500, brandWeight: 600, assay: 95, route: "dc" }), advisorCatalogue);
    near(result.sum, 100);
    assert.equal(result.rows.find((row) => row.key === "mcc")?.role, "dis");
    near(kgFor(result, "mcc")!, 6.1);
    near(result.batch.total, 62.63157894736842);
    assert.equal(result.batch.reconciled, false);
    assert.equal(result.feasible, false);
    assert.ok(result.findings.some((f) => f.code === "batchUnreconciled" && f.level === "high"));
    assert.ok(!result.adjustments.some((f) => f.code === "potency"));
  });

  it("adds the signed API saving to eligible q.s. when assay is over 100%", () => {
    const result = advise(solid("ir", { strength: 100, brandWeight: 300, assay: 101, route: "dc" }), advisorCatalogue);
    near(result.batch.total, 30);
    assert.equal(result.batch.reconciled, true);
    assert.equal(result.feasible, true);
    assert.ok(kgFor(result, "mcc")! > result.rows.find((r) => r.key === "mcc")!.kg);
  });

  it("keeps a normal lower assay correction balanced", () => {
    const result = advise(solid("ir", { strength: 100, brandWeight: 300, assay: 95, route: "dc" }), advisorCatalogue);
    near(result.batch.total, 30);
    assert.equal(result.batch.reconciled, true);
    assert.equal(result.feasible, true);
    assert.ok(kgFor(result, "mcc")! < result.rows.find((r) => r.key === "mcc")!.kg);
  });

  it("cannot clamp a q.s. filler to zero or exceed its permitted upper range", () => {
    const catalogue = [{ key: "d", name: "Diluent", label: "Diluent", roles: { dil: [10, 20, 15] as [number, number, number] } }];
    for (const assay of [50, 101]) {
      const result = advise(solid("ir", { strength: 80, brandWeight: 100, assay, components: [{ id: "d", key: "d", role: "dil" }] }), catalogue);
      assert.equal(result.batch.reconciled, false);
      assert.equal(result.feasible, false);
      near(kgFor(result, "d")!, 2);
      assert.ok(!result.adjustments.some((f) => f.code === "potency"));
    }
  });

  it("uses another eligible q.s. filler when the first has no capacity", () => {
    const catalogue = [
      { key: "d1", name: "Diluent 1", label: "Diluent 1", roles: { dil: [20, 20, 20] as [number, number, number] } },
      { key: "d2", name: "Diluent 2", label: "Diluent 2", roles: { dil: [10, 40, 20] as [number, number, number] } },
    ];
    const result = advise(solid("ir", { strength: 55, brandWeight: 100, assay: 90, components: [{ id: "d1", key: "d1", role: "dil" }, { id: "d2", key: "d2", role: "dil" }] }), catalogue);
    near(result.batch.total, 10);
    near(kgFor(result, "d1")!, 2);
    near(kgFor(result, "d2")!, 2.5 - (5.5 / 0.90 - 5.5));
    assert.equal(result.batch.reconciled, true);
  });

  it("reconciles the signed vehicle correction on the existing nominal liquid mass basis", () => {
    const result = advise({ form: "oral_sol", strength: 100, flags: flags(), components: [{ id: "veh", key: "pw", role: "veh" }], units: 1000, fillMl: 100, assay: 101 }, advisorCatalogue);
    near(result.batch.total, 100);
    assert.equal(result.batch.reconciled, true);
    assert.ok(kgFor(result, "pw")! > result.rows.find((r) => r.key === "pw")!.kg);
  });

  it("does not treat an unknown custom q.s. material as validated correction capacity", () => {
    const result = advise(solid("ir", { strength: 100, brandWeight: 300, assay: 95, components: [{ id: "custom", custom: "Unknown ingredient", role: "dil" }] }), advisorCatalogue);
    assert.equal(result.batch.reconciled, false);
    assert.equal(result.feasible, false);
    near(result.batch.rows.find((r) => r.id === "custom")!.kg, 20);
  });

  it("does not treat a custom liquid vehicle with unknown constraints as correction capacity", () => {
    const result = advise({ form: "oral_sol", strength: 100, flags: flags(), components: [{ id: "custom", custom: "Unknown vehicle", role: "veh" }], units: 1000, fillMl: 100, assay: 101 }, advisorCatalogue);
    assert.equal(result.batch.reconciled, false);
    assert.equal(result.feasible, false);
    near(result.batch.rows.find((r) => r.id === "custom")!.kg, 98);
  });

  it("blocks an already out-of-range q.s. diluent even if the API correction is zero", () => {
    const catalogue = [{ key: "d", name: "Diluent", label: "Diluent", roles: { dil: [10, 20, 15] as [number, number, number] } }];
    const result = advise(solid("ir", { strength: 100, brandWeight: 1000, assay: 100, components: [{ id: "d", key: "d", role: "dil" }] }), catalogue);
    assert.equal(result.batch.reconciled, false);
    assert.equal(result.feasible, false);
    assert.ok(result.findings.some((f) => f.code === "batchQsOutOfRange"));
  });

  it("does not apply optional API defaults to an explicitly cleared or invalid UI correction field", () => {
    const defaults = { assay: "100", water: "0", overage: "0" };
    const input = solid("ir", { strength: 100, brandWeight: 300 });
    assert.equal(advise(input, advisorCatalogue).batch.reconciled, true);
    assert.equal(advise({ ...input, ...dispensing.readPotencyInputs(defaults) }, advisorCatalogue).batch.reconciled, true);
    for (const field of ["assay", "water", "overage"] as const) {
      for (const value of ["", " ", "95invalid", "Infinity"]) {
        const correction = dispensing.readPotencyInputs({ ...defaults, [field]: value });
        assert.ok(Number.isNaN(correction[field]));
        const result = advise({ ...input, ...correction }, advisorCatalogue);
        assert.equal(result.batch.reconciled, false);
        assert.equal(result.batch.rows.length, 0);
        assert.ok(result.findings.some((f) => f.code === "batchInvalidInputs"));
      }
    }
  });

  it("does not create a dispensing formula for invalid potency inputs", () => {
    for (const extra of [{ assay: 0 }, { water: 100 }, { overage: -101 }]) {
      const result = advise(solid("ir", { ...extra, strength: 100, brandWeight: 300 }), advisorCatalogue);
      assert.equal(result.batch.reconciled, false);
      assert.equal(result.feasible, false);
      assert.equal(result.batch.rows.length, 0);
      assert.ok(result.findings.some((f) => f.code === "batchInvalidInputs" && f.level === "high"));
    }
  });
});
