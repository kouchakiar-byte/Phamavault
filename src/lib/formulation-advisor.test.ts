import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { advisorCatalogue } from "../content/formulation-advisor.ts";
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
