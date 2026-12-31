/*
 * Sterile, oral-liquid and semi-solid starting formulae for the formulation
 * advisor. Solid oral IR / MR cores stay in formulation-advisor.ts.
 */

import type {
  CatalogueItem,
  Component,
  DosageForm,
  Finding,
  Flags,
  Input,
  LabelMatch,
  Note,
  Result,
  Risk,
  Role,
  Route,
  RouteScore,
  Row,
} from "./formulation-advisor.ts";

const apiMg = (input: Input) => input.strength * (input.saltFactor && input.saltFactor > 0 ? input.saltFactor : 1);
const isSterile = (f: DosageForm) => f === "inj_sol" || f === "lyo" || f === "oph_sol";
const isOralLiquid = (f: DosageForm) => f === "oral_sol" || f === "oral_susp";
const isSemiSolid = (f: DosageForm) => f === "cream" || f === "gel" || f === "ointment";

const r2 = (x: number) => Math.round(x * 100) / 100;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const rank = (l: Finding["level"]) => (l === "high" ? 0 : l === "medium" ? 1 : 2);

const defaultFill = (form: DosageForm) =>
  form === "oph_sol" ? 5 : form === "oral_sol" || form === "oral_susp" ? 100 : form === "lyo" || form === "inj_sol" ? 2 : 0;
const defaultPack = () => 30;

const vehicleKey = (form: DosageForm) => (isSterile(form) ? "wfi" : form === "ointment" ? "wsp" : "pw");

function startPct(item: CatalogueItem | undefined, role: Role): number {
  const range = item?.roles[role];
  if (!range) return 0;
  return range[2];
}

function apiPercent(input: Input, fillMl: number, packG: number): { apiMg: number; apiPct: number } {
  const api = apiMg(input);
  if (isSemiSolid(input.form)) {
    // Strength entered as % w/w.
    const pct = input.strength;
    return { apiMg: (pct * packG * 1000) / 100, apiPct: pct };
  }
  if (input.form === "oral_sol" || input.form === "oral_susp") {
    // Strength entered as mg per 5 mL.
    const mg = (api * fillMl) / 5;
    return { apiMg: mg, apiPct: fillMl > 0 ? (mg / (fillMl * 10)) : 0 };
  }
  if (input.form === "lyo") {
    // Strength entered as mg per vial; fill volume is the pre-lyophilization fill.
    return { apiMg: api, apiPct: fillMl > 0 ? api / (fillMl * 10) : 0 };
  }
  // Injectable and ophthalmic: strength as mg/mL.
  const mg = api * fillMl;
  return { apiMg: mg, apiPct: api / 10 };
}

export function rankFormRoutes(input: Input): RouteScore[] {
  const { form, flags } = input;
  const sensitive = flags.heat || flags.hydrolysable || flags.oxidizable || flags.moisture;
  if (form === "lyo") {
    return [
      {
        route: "lyo",
        score: 100,
        load: 0,
        weight: input.fillMl ?? defaultFill(form),
        pros: [{ code: "lyoPreferred" }],
        cons: flags.heat ? [{ code: "lyoHeat" }] : [],
      },
    ];
  }
  if (form === "oph_sol") {
    const tsScore = sensitive ? 42 : 100;
    const afScore = sensitive ? 100 : 78;
    const ts: RouteScore = {
      route: "ts",
      score: tsScore,
      load: 0,
      weight: input.fillMl ?? defaultFill(form),
      pros: [{ code: "tsAnnex" }, { code: "tsPreferred" }],
      cons: [{ code: "ophTsContainer" }, ...(sensitive ? [{ code: "tsSensitive" }] : [])],
    };
    const af: RouteScore = {
      route: "af",
      score: afScore,
      load: 0,
      weight: input.fillMl ?? defaultFill(form),
      pros: [{ code: "afFilter" }, ...(sensitive ? [{ code: "afSensitive" }] : [{ code: "ophAfDefault" }])],
      cons: [{ code: "afAseptic" }],
    };
    return [ts, af].sort((a, b) => b.score - a.score);
  }
  if (form === "inj_sol") {
    const tsScore = sensitive ? 42 : 100;
    const afScore = sensitive ? 100 : 78;
    const ts: RouteScore = {
      route: "ts",
      score: tsScore,
      load: 0,
      weight: input.fillMl ?? defaultFill(form),
      pros: [{ code: "tsAnnex" }, { code: "tsPreferred" }],
      cons: sensitive ? [{ code: "tsSensitive" }] : [],
    };
    const af: RouteScore = {
      route: "af",
      score: afScore,
      load: 0,
      weight: input.fillMl ?? defaultFill(form),
      pros: [{ code: "afFilter" }, ...(sensitive ? [{ code: "afSensitive" }] : [])],
      cons: [{ code: "afAseptic" }],
    };
    return [ts, af].sort((a, b) => b.score - a.score);
  }
  if (form === "oral_sol") return [{ route: "sol", score: 100, load: 0, weight: input.fillMl ?? 100, pros: [{ code: "solSimple" }], cons: flags.poorlySoluble ? [{ code: "solNeedCosolvent" }] : [] }];
  if (form === "oral_susp") return [{ route: "susp", score: 100, load: 0, weight: input.fillMl ?? 100, pros: [{ code: "suspInsoluble" }], cons: [{ code: "suspPsd" }] }];
  if (form === "cream") return [{ route: "emul", score: 100, load: 0, weight: input.packG ?? 30, pros: [{ code: "emulOw" }], cons: [] }];
  if (form === "gel") return [{ route: "gelp", score: 100, load: 0, weight: input.packG ?? 30, pros: [{ code: "gelHydro" }], cons: [] }];
  return [{ route: "fuse", score: 100, load: 0, weight: input.packG ?? 30, pros: [{ code: "fuseBase" }], cons: flags.oxidizable ? [{ code: "fuseOx" }] : [] }];
}

export function suggestFormComponents(form: DosageForm, route: Route, flags: Flags): Omit<Component, "id">[] {
  const add = (key: string, role: Role) => ({ key, role });
  if (form === "inj_sol") {
    const set: Omit<Component, "id">[] = [add("wfi", "veh"), add(flags.oxidizable ? "his" : "citrate", "buf"), add(flags.amine ? "mannitol" : "nacl", "ton")];
    if (flags.poorlySoluble) set.push(add("ps80", "solb"));
    if (flags.oxidizable) {
      set.push(add("metabisulfite", "aox"), add("edta", "che"));
    }
    return set;
  }
  if (form === "lyo") {
    const set: Omit<Component, "id">[] = [add("wfi", "veh"), add("mannitol", "bulk"), add("sucrose", "lyo"), add("his", "buf")];
    if (flags.poorlySoluble) set.push(add("ps80", "solb"));
    return set;
  }
  if (form === "oph_sol") {
    const set: Omit<Component, "id">[] = [add("wfi", "veh"), add("nacl", "ton"), add("boric", "buf"), add("hpmc", "vis")];
    if (flags.poorlySoluble) set.push(add("ps80", "solb"));
    return set;
  }
  if (form === "oral_sol") {
    const set: Omit<Component, "id">[] = [add("pw", "veh"), add("sucrose", "swe"), add("citric", "aci"), add("citrate", "buf"), add("benzoate", "pre")];
    if (flags.poorlySoluble) set.push(add("glycerin", "solb"), add("pg", "solb"));
    if (flags.bitter) set.push(add("sucralose", "swe"));
    return set;
  }
  if (form === "oral_susp") {
    const set: Omit<Component, "id">[] = [add("pw", "veh"), add("ps80", "wet"), add("xanthan", "sus"), add("sucrose", "swe"), add("citric", "aci"), add("benzoate", "pre")];
    if (flags.poorlySoluble) set.push(add("glycerin", "solb"));
    return set;
  }
  if (form === "cream") {
    return [add("pw", "veh"), add("wsp", "emo"), add("lp", "emo"), add("csa", "emo"), add("cetomacrogol", "emu"), add("pg", "hum"), add("phenoxy", "pre")];
  }
  if (form === "gel") {
    return [add("pw", "veh"), add("carbomer", "gel"), add("naoh", "neu"), add("pg", "hum"), add("edta", "che"), add("phenoxy", "pre")];
  }
  if (form === "ointment") {
    const set: Omit<Component, "id">[] = flags.poorlySoluble || flags.oxidizable ? [add("wsp", "bas"), add("lp", "emo")] : [add("peg400", "bas"), add("peg3350", "bas")];
    if (flags.oxidizable) set.push(add("bht", "aox"));
    return set;
  }
  void route;
  return [];
}

const FORM_ROLE: Partial<Record<string, Role>> = {
  wfi: "veh",
  pw: "veh",
  nacl: "ton",
  phosphate: "buf",
  "phosphate-m": "buf",
  his: "buf",
  citrate: "buf",
  citric: "buf",
  acetate: "buf",
  boric: "buf",
  phenol: "pre",
  mcresol: "pre",
  bak: "pre",
  benzyl: "pre",
  ps20: "solb",
  ps80: "solb",
  pg: "solb",
  sbecd: "solb",
  hpbetacd: "solb",
  peg400: "solb",
  glycerin: "ton",
  mannitol: "ton",
  sucrose: "ton",
  trehalose: "lyo",
  glycine: "bulk",
  edta: "che",
  naoh: "neu",
  hcl: "aci",
  soyoil: "emo",
  egglecithin: "emu",
  zinc: "oth",
};

export function componentsFromLabelForm(matches: LabelMatch[], catalogue: CatalogueItem[], form: DosageForm): Omit<Component, "id">[] {
  const byKey = new Map(catalogue.map((c) => [c.key, c]));
  const out: Omit<Component, "id">[] = [];
  for (const m of matches) {
    if (!m.key) continue;
    const item = byKey.get(m.key);
    if (!item) continue;
    let role = FORM_ROLE[m.key] ?? (Object.keys(item.roles)[0] as Role | undefined) ?? "oth";
    if (form === "lyo" && (m.key === "mannitol" || m.key === "glycine")) role = "bulk";
    if (form === "lyo" && (m.key === "sucrose" || m.key === "trehalose")) role = "lyo";
    if (form === "oph_sol" && m.key === "boric") role = "buf";
    if (!out.some((o) => o.key === m.key)) out.push({ key: m.key, role });
  }
  if (!out.some((c) => c.role === "veh" || c.role === "bas")) {
    const key = vehicleKey(form);
    out.push({ key, role: form === "ointment" ? "bas" : "veh" });
  }
  return out;
}

export function adviseForm(input: Input, catalogue: CatalogueItem[]): Result {
  const byKey = new Map(catalogue.map((c) => [c.key, c]));
  const routes = rankFormRoutes(input);
  const requested = input.route && routes.some((r) => r.route === input.route) ? input.route : null;
  const route = requested ?? routes[0].route;
  const auto = !requested;
  const fillMl = input.fillMl && input.fillMl > 0 ? input.fillMl : defaultFill(input.form);
  const packG = input.packG && input.packG > 0 ? input.packG : defaultPack();
  const { apiMg: unitApi, apiPct } = apiPercent(input, fillMl, packG);
  const findings: Finding[] = [];
  const adjustments: Note[] = [];
  const family = isSterile(input.form) ? "sterile" : isOralLiquid(input.form) ? "liquid" : "semi";

  const components = input.components.length ? [...input.components] : suggestFormComponents(input.form, route, input.flags).map((c, i) => ({ ...c, id: `auto${i}` }));
  if (!input.components.length) adjustments.push({ code: "autoSuggested" });
  if (input.form === "oph_sol" && input.multiDose && !input.flags.acidic && !components.some((c) => c.key === "bak")) {
    components.push({ id: "bak", key: "bak", role: "pre" }, { id: "edta-oph", key: "edta", role: "che" });
  }

  const sterile = isSterile(input.form);
  const rows: Row[] = [{ id: "api", name: "", role: "api", pct: sterile ? r3(apiPct) : r2(apiPct), mg: r2(unitApi), kg: 0 }];
  let assigned = apiPct;
  const vehicles: { c: Component; item?: CatalogueItem }[] = [];

  for (const c of components) {
    const item = c.key ? byKey.get(c.key) : undefined;
    const veh = c.role === "veh" || (c.role === "bas" && (c.key === "wsp" || c.key === "peg400"));
    if (veh) {
      vehicles.push({ c, item });
      continue;
    }
    const range = item?.roles[c.role];
    const manual = c.pct !== undefined && c.pct !== null && !Number.isNaN(c.pct);
    const pct = manual ? (c.pct as number) : startPct(item, c.role);
    assigned += pct;
    const row: Row = {
      id: c.id,
      name: item?.label ?? c.custom ?? "",
      key: item?.key,
      role: c.role,
      pct: sterile ? r3(pct) : r2(pct),
      mg: 0,
      kg: 0,
      range: range ? [range[0], range[1]] : undefined,
      manual,
      grade: item?.grade?.[route],
    };
    if (manual && pct > 0 && range && (pct < range[0] - 1e-9 || pct > range[1] + 1e-9)) {
      row.out = true;
      findings.push({ code: "manualOut", level: "medium", values: { name: row.name, pct: r2(pct), min: range[0], max: range[1] } });
    }
    rows.push(row);
  }

  const rest = Math.max(0, 100 - assigned);
  if (vehicles.length) {
    const share = rest / vehicles.length;
    for (const v of vehicles) {
      const item = v.item;
      rows.push({
        id: v.c.id,
        name: item?.label ?? v.c.custom ?? "",
        key: item?.key,
        role: v.c.role,
        pct: r2(share),
        mg: 0,
        kg: 0,
        qs: true,
        removed: input.form === "lyo" && (v.c.key === "wfi" || v.c.role === "veh"),
      });
    }
  } else if (rest > 0.05) {
    findings.push({ code: "noVehicle", level: "high", values: { rest: r2(rest) } });
  }

  const unitMassMg = isSemiSolid(input.form) ? packG * 1000 : fillMl * 1000;
  for (const r of rows) {
    r.mg = r.role === "api" ? r2(unitApi) : sterile ? r3((r.pct * unitMassMg) / 100) : r2((r.pct * unitMassMg) / 100);
    r.kg = isSemiSolid(input.form) ? r3((r.mg * input.units) / 1e6) : r3((r.mg * input.units) / 1e6);
  }

  const keys = new Set(rows.map((r) => r.key).filter(Boolean) as string[]);
  const roles = new Set(rows.map((r) => r.role));
  const flags = input.flags;

  if (flags.amine) findings.push({ code: "nitrosamine", level: "high" });
  if (keys.has("trolamine")) findings.push({ code: "trolamine", level: "high" });
  if (flags.oxidizable && isSterile(input.form) && !roles.has("aox")) findings.push({ code: "needAox", level: "high" });
  if (flags.poorlySoluble && (isSterile(input.form) || isOralLiquid(input.form)) && !roles.has("solb") && !roles.has("wet")) findings.push({ code: "needSolubilizer", level: "medium" });

  if (isSterile(input.form) && input.multiDose === undefined) {
    findings.push({ code: "needPresentation", level: "high" });
  }
  if (isSterile(input.form) && (input.overfillMl === undefined || Number.isNaN(input.overfillMl))) {
    findings.push({ code: "needOverfill", level: "medium" });
  }
  if (isSterile(input.form) && (input.processLossPct === undefined || Number.isNaN(input.processLossPct))) {
    findings.push({ code: "needProcessLoss", level: "medium" });
  }
  if ((input.form === "inj_sol" || input.form === "lyo") && (!(input.vialMl && input.vialMl > 0) || (input.form === "lyo" && input.vialMl <= fillMl))) {
    findings.push({ code: input.form === "lyo" ? "needLyoVial" : "needVial", level: input.form === "lyo" ? "high" : "medium", values: { fill: fillMl } });
  }
  if (input.multiDose && keys.has("benzyl")) {
    findings.push({ code: "benzylNeo", level: "high" });
  }

  if (input.form === "inj_sol") {
    if (input.multiDose === true) findings.push({ code: "injMulti", level: "medium" });
    else if (input.multiDose === false) findings.push({ code: "injSingle", level: "low" });
    if (input.admin === "ith" || input.admin === "epi" || (input.admin === "iv" && fillMl > 15)) {
      findings.push({ code: "preservativeBan", level: "high" });
    }
    if (route === "ts" && (flags.heat || flags.hydrolysable || flags.oxidizable)) findings.push({ code: "tsRisk", level: "high" });
    if (!roles.has("buf")) findings.push({ code: "needBuf", level: "medium" });
    if (!roles.has("ton")) findings.push({ code: "needTon", level: "medium" });
  }
  if (input.form === "lyo") {
    findings.push({ code: "wfiRemoved", level: "low" });
    if (!roles.has("bulk") && !roles.has("lyo")) findings.push({ code: "needLyoCake", level: "high" });
  }
  if (input.form === "oph_sol") {
    if (keys.has("bak") && flags.acidic) findings.push({ code: "bakAnionic", level: "high" });
    if (input.multiDose === true) findings.push({ code: "ophMulti", level: "medium" });
    else if (input.multiDose === false) findings.push({ code: "ophPf", level: "medium" });
    if (route === "ts" && (flags.heat || flags.hydrolysable || flags.oxidizable || flags.moisture)) findings.push({ code: "tsRisk", level: "high" });
    if (!roles.has("ton")) findings.push({ code: "needTon", level: "medium" });
  }
  if (input.form === "oral_sol" || input.form === "oral_susp") {
    if (keys.has("benzoate")) findings.push({ code: "benzoatePh", level: "medium" });
    if (keys.has("benzoate")) findings.push({ code: "benzoateNeo", level: "medium" });
    if (keys.has("pg")) findings.push({ code: "pgPediatric", level: "medium" });
    if (flags.bitter) findings.push({ code: "tasteMaskLiquid", level: "medium" });
  }
  if (input.form === "oral_susp" && !roles.has("sus")) findings.push({ code: "needSus", level: "high" });
  if (input.form === "cream") {
    if (keys.has("methylparaben") || keys.has("propylparaben")) findings.push({ code: "parabenMicelle", level: "medium" });
    if (!roles.has("emu")) findings.push({ code: "needEmu", level: "high" });
  }
  if (input.form === "gel") {
    findings.push({ code: "gelNeutralizer", level: "low" });
    if (!roles.has("gel")) findings.push({ code: "needGel", level: "high" });
  }

  const assay = input.assay && input.assay > 0 ? input.assay : 100;
  const water = input.water && input.water > 0 && input.water < 100 ? input.water : 0;
  const apiFactor = (100 / assay) * (100 / (100 - water)) * (1 + (input.overage ?? 0) / 100);
  const batchRows = rows.map((r) => ({ id: r.id, name: r.name, key: r.key, role: r.role, kg: r.role === "api" ? r3(r.kg * apiFactor) : r.kg }));
  const extraApi = batchRows[0].kg - rows[0].kg;
  const qsRow = batchRows.find((b, i) => rows[i].qs);
  if (qsRow && extraApi > 0) qsRow.kg = Math.max(0, r3(qsRow.kg - extraApi));
  if (extraApi > 0.0005 && qsRow) adjustments.push({ code: "potency", values: { name: qsRow.name } });

  const process = processNotes(input, route, fillMl, packG);
  const specs = specNotes(input, route);
  const ipc = ipcNotes(input.form);
  const steps = stepNotes(input.form, route);
  const container = containerNote(input.form, fillMl, packG, input.multiDose, input.vialMl);
  const risks = riskNotes(input, route, keys, roles);
  const penalty = risks.reduce((t, r) => t + (r.level === "high" ? 16 : r.level === "medium" ? 6 : 0), 0) + findings.filter((f) => f.level === "high").length * 6;
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const overfillMl = input.overfillMl && input.overfillMl > 0 ? input.overfillMl : 0;
  const processLossPct = input.processLossPct && input.processLossPct > 0 ? input.processLossPct : 0;
  const batchL = isSemiSolid(input.form) ? undefined : r3((((fillMl + overfillMl) * input.units) / 1000) * (1 + processLossPct / 100));

  return {
    route,
    auto,
    routes,
    weight: r2(unitMassMg),
    coreWeight: r2(unitMassMg),
    coatMg: 0,
    apiMg: r2(unitApi),
    apiPct: r2(apiPct),
    rows,
    sum: r2(rows.reduce((t, r) => t + r.pct, 0)),
    feasible: rest >= -0.05 && assigned <= 100.05,
    adjustments,
    findings: findings.sort((a, b) => rank(a.level) - rank(b.level)),
    risks,
    score,
    capsule: null,
    tooling: null,
    batch: { rows: batchRows, total: r3(batchRows.reduce((t, b) => t + b.kg, 0)), apiFactor: r2(apiFactor * 10000) / 10000 },
    process,
    specs,
    family,
    fillMl: isSemiSolid(input.form) ? undefined : fillMl,
    packG: isSemiSolid(input.form) ? packG : undefined,
    batchL,
    container,
    ipc,
    steps,
  };
}

function processNotes(input: Input, route: Route, fillMl: number, packG: number): Note[] {
  const notes: Note[] = [];
  const overfillMl = input.overfillMl && input.overfillMl > 0 ? input.overfillMl : 0;
  const processLossPct = input.processLossPct && input.processLossPct > 0 ? input.processLossPct : 0;
  const volL = r3((((fillMl + overfillMl) * input.units) / 1000) * (1 + processLossPct / 100));
  if (input.form === "inj_sol" || input.form === "oph_sol" || input.form === "lyo") {
    notes.push({ code: input.form === "lyo" ? "pCompoundLyo" : "pCompound", values: { v: volL } });
    if (input.flags.oxidizable) notes.push({ code: "pN2" });
    notes.push({ code: "pBioburden" });
    if (route === "ts") notes.push({ code: "pFilterBio" });
    else notes.push({ code: "pFilter022" });
    if (route === "ts") notes.push({ code: "pAutoclave" });
    else notes.push({ code: "pGradeA" });
    notes.push({ code: "pOverfill", values: { v: fillMl, o: overfillMl, loss: processLossPct } });
  }
  if (input.form === "lyo") {
    notes.push({ code: "pFreeze" });
    notes.push({ code: "pAnneal" });
    notes.push({ code: "pPrimaryDry" });
    notes.push({ code: "pSecondaryDry" });
    notes.push({ code: "pStopper" });
  }
  if (input.form === "oral_sol" || input.form === "oral_susp") {
    notes.push({ code: "pOralCompound", values: { v: volL } });
    if (input.form === "oral_susp") notes.push({ code: "pWetApi" });
    notes.push({ code: "pFillOral", values: { v: fillMl } });
  }
  if (input.form === "cream") {
    notes.push({ code: "pHeatPhases" });
    notes.push({ code: "pEmulsify" });
    notes.push({ code: "pCoolCream" });
    notes.push({ code: "pFillSemi", values: { g: packG } });
  }
  if (input.form === "gel") {
    notes.push({ code: "pDisperseGel" });
    notes.push({ code: "pNeutralize" });
    notes.push({ code: "pFillSemi", values: { g: packG } });
  }
  if (input.form === "ointment") {
    notes.push({ code: "pMeltBase" });
    notes.push({ code: "pLevigate" });
    notes.push({ code: "pCoolOint" });
    notes.push({ code: "pFillSemi", values: { g: packG } });
  }
  return notes;
}

function specNotes(input: Input, route: Route): Note[] {
  const specs: Note[] = [{ code: "sAssay" }, { code: "sImpurities" }];
  if (isSterile(input.form)) {
    specs.push({ code: "sPh" }, { code: "sOsmo" }, { code: "sSterility" }, { code: "sEndotoxin" }, { code: "sVisible" });
    if (input.form === "oph_sol") specs.push({ code: "sOphPart" }, { code: "sAet" });
    else specs.push({ code: "sSubvis" }, { code: "sCci" });
    if (route === "ts") specs.push({ code: "sF0" });
    if (input.form === "lyo") specs.push({ code: "sKf" }, { code: "sCake" }, { code: "sRecon" });
  }
  if (input.form === "oral_sol") specs.push({ code: "sPh" }, { code: "sDensity" }, { code: "sClarity" }, { code: "sMicro" }, { code: "sAet" });
  if (input.form === "oral_susp") specs.push({ code: "sPh" }, { code: "sVisc" }, { code: "sSediment" }, { code: "sPsd" }, { code: "sDeliver" }, { code: "sMicro" });
  if (input.form === "cream") specs.push({ code: "sPh" }, { code: "sVisc" }, { code: "sDroplet" }, { code: "sPhase" }, { code: "sIvrt" }, { code: "sAet" });
  if (input.form === "gel") specs.push({ code: "sPh" }, { code: "sVisc" }, { code: "sClarity" }, { code: "sHomogen" }, { code: "sMicro" });
  if (input.form === "ointment") specs.push({ code: "sHomogen" }, { code: "sSpread" }, { code: "sMicro" });
  return specs;
}

function ipcNotes(form: DosageForm): Note[] {
  if (form === "inj_sol") return [{ code: "iPh" }, { code: "iOsmo" }, { code: "iFilter" }, { code: "iVisible" }, { code: "iSubvis" }, { code: "iEndotoxin" }, { code: "iSterility" }, { code: "iCci" }];
  if (form === "lyo") return [{ code: "iPh" }, { code: "iFilter" }, { code: "iKf" }, { code: "iCake" }, { code: "iRecon" }, { code: "iOsmo" }, { code: "iSterility" }, { code: "iEndotoxin" }, { code: "iSubvis" }];
  if (form === "oph_sol") return [{ code: "iPh" }, { code: "iOsmo" }, { code: "iFilter" }, { code: "iVisc" }, { code: "iSterility" }, { code: "iOphPart" }, { code: "iAet" }];
  if (form === "oral_sol") return [{ code: "iPh" }, { code: "iDensity" }, { code: "iClarity" }, { code: "iAssay" }, { code: "iMicro" }, { code: "iAet" }];
  if (form === "oral_susp") return [{ code: "iPh" }, { code: "iVisc" }, { code: "iSediment" }, { code: "iPsd" }, { code: "iDeliver" }, { code: "iMicro" }];
  if (form === "cream") return [{ code: "iPhSemi" }, { code: "iVisc" }, { code: "iDroplet" }, { code: "iPhase" }, { code: "iIvrt" }, { code: "iAet" }];
  if (form === "gel") return [{ code: "iPhSemi" }, { code: "iVisc" }, { code: "iClarity" }, { code: "iHomogen" }, { code: "iMicro" }];
  return [{ code: "iHomogen" }, { code: "iSpread" }, { code: "iAssay" }, { code: "iMicro" }];
}

function stepNotes(form: DosageForm, route: Route): Note[] {
  if (form === "lyo") return [{ code: "stCompound" }, { code: "stFilter" }, { code: "stFill" }, { code: "stLyo" }, { code: "stStopper" }, { code: "stInspect" }];
  if (form === "oph_sol") {
    return route === "ts"
      ? [{ code: "stCompound" }, { code: "stFilter" }, { code: "stFillOph" }, { code: "stSealOph" }, { code: "stAutoclave" }, { code: "stInspectOph" }]
      : [{ code: "stCompound" }, { code: "stFilter" }, { code: "stGradeA" }, { code: "stFillOph" }, { code: "stSealOph" }, { code: "stInspectOph" }];
  }
  if (form === "inj_sol") {
    return route === "ts"
      ? [{ code: "stCompound" }, { code: "stFilter" }, { code: "stFill" }, { code: "stSeal" }, { code: "stAutoclave" }, { code: "stInspect" }]
      : [{ code: "stCompound" }, { code: "stFilter" }, { code: "stGradeA" }, { code: "stFill" }, { code: "stSeal" }, { code: "stInspect" }];
  }
  if (form === "oral_sol") return [{ code: "stDissolve" }, { code: "stQs" }, { code: "stFilterLiq" }, { code: "stFillLiq" }];
  if (form === "oral_susp") return [{ code: "stWet" }, { code: "stSusVehicle" }, { code: "stHomogenize" }, { code: "stFillLiq" }];
  if (form === "cream") return [{ code: "stHeat" }, { code: "stEmulsify" }, { code: "stCool" }, { code: "stFillSemi" }];
  if (form === "gel") return [{ code: "stDisperse" }, { code: "stNeutralize" }, { code: "stDeaerate" }, { code: "stFillSemi" }];
  return [{ code: "stMelt" }, { code: "stLevigate" }, { code: "stCoolOint" }, { code: "stFillSemi" }];
}

function containerNote(form: DosageForm, fillMl: number, packG: number, multiDose?: boolean, vialMl?: number): Note {
  if (form === "lyo") {
    return vialMl && vialMl > 0
      ? { code: "cLyoVial", values: { fill: fillMl, v: vialMl } }
      : { code: "cLyoVialNeed", values: { fill: fillMl } };
  }
  if (form === "inj_sol") {
    return vialMl && vialMl > 0
      ? { code: "cVial", values: { fill: fillMl, v: vialMl } }
      : { code: "cVialNeed", values: { fill: fillMl } };
  }
  if (form === "oph_sol") return { code: multiDose ? "cOphMulti" : "cOphPf", values: { v: fillMl } };
  if (form === "oral_sol" || form === "oral_susp") return { code: "cBottle", values: { v: fillMl } };
  return { code: "cTube", values: { g: packG } };
}

function riskNotes(input: Input, route: Route, keys: Set<string>, roles: Set<Role | "api">): Risk[] {
  const when = (cond: boolean, code: string) => (cond ? [{ code }] : []);
  const risk = (cqa: string, high: Note[], medium: Note[]): Risk => ({ cqa, level: high.length ? "high" : medium.length ? "medium" : "low", why: high.length ? high : medium });
  const flags = input.flags;
  if (isSterile(input.form)) {
    return [
      risk(
        "sterility",
        [
          ...when(route === "ts" && (flags.heat || flags.hydrolysable), "rTsDeg"),
          ...when(input.multiDose === true && !roles.has("pre") && input.form !== "oph_sol", "rNoPre"),
        ],
        [...when(route === "af" || route === "lyo", "rAseptic"), ...when(route === "ts", "rTsOk")],
      ),
      risk("degradation", [...when(flags.hydrolysable && route === "ts", "rTsDeg"), ...when(flags.oxidizable && !roles.has("aox"), "rNeedAox")], [...when(flags.oxidizable, "rOx"), ...when(flags.hydrolysable, "rMoisture")]),
      ...(input.form === "oph_sol" ? [] : [risk("particulates", [], [...when(true, "rParticulate")]), risk("endotoxin", [], [...when(true, "rEndotoxin")])]),
      ...(input.form === "lyo" ? [risk("cake", [...when(!roles.has("bulk") && !roles.has("lyo"), "rNoCake")], [...when(true, "rCollapse")])] : []),
      ...(input.form === "oph_sol" ? [risk("particulates", [], [...when(true, "rOphPart")]), risk("irritation", [...when(keys.has("bak") && flags.acidic, "rBak")], [...when(true, "rOphPh")])] : []),
    ];
  }
  if (isOralLiquid(input.form)) {
    return [
      risk("assay", [], [...when(flags.poorlySoluble, "rSol")]),
      risk("microbial", [...when(!roles.has("pre"), "rNoPre")], [...when(keys.has("benzoate"), "rBenzoate")]),
      ...(input.form === "oral_susp" ? [risk("physical", [...when(!roles.has("sus"), "rNoSus")], [...when(true, "rSediment")])] : [risk("clarity", [], [...when(flags.poorlySoluble, "rSol")])]),
    ];
  }
  return [
    risk("physical", [...when(input.form === "cream" && !roles.has("emu"), "rNoEmu"), ...when(input.form === "gel" && keys.has("trolamine"), "rTrolamine")], [...when(true, "rRheology")]),
    risk("microbial", [...when(!roles.has("pre") && input.form !== "ointment", "rNoPre")], [...when(keys.has("methylparaben"), "rParaben")]),
    risk("degradation", [...when(flags.oxidizable && !roles.has("aox"), "rNeedAox")], [...when(flags.oxidizable, "rOx")]),
  ];
}
