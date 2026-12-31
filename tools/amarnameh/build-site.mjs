#!/usr/bin/env node
/**
 * Builds the site files for the Amarnameh dashboard from the verified
 * processed extracts in tools/amarnameh/processed/.
 *
 * Drop a new normalized_drug_<period>.csv.gz plus updated schema.json,
 * market_summary.json and generic_timeseries.json, then run:
 *   npm run amarnameh:build
 *
 * The UI reads available_periods from the generated catalog. Missing years
 * stay missing; they are never filled with zeros.
 */
import { createGunzip } from "node:zlib";
import { createReadStream, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const processed = join(root, "tools/amarnameh/processed");
const outDir = join(root, "src/data/amarnameh");
const shardDir = join(outDir, "shards");

const ATC1 = {
  A: { en: "Alimentary tract and metabolism", fa: "دستگاه گوارش و متابولیسم" },
  B: { en: "Blood and blood forming organs", fa: "خون و اندام های خون ساز" },
  C: { en: "Cardiovascular system", fa: "دستگاه قلبی عروقی" },
  D: { en: "Dermatologicals", fa: "فرآورده های پوستی" },
  G: { en: "Genito-urinary system and sex hormones", fa: "دستگاه ادراری تناسلی و هورمون های جنسی" },
  H: { en: "Systemic hormonal preparations", fa: "فرآورده های هورمونی سیستمیک" },
  J: { en: "Antiinfectives for systemic use", fa: "ضد عفونی کننده های سیستمیک" },
  L: { en: "Antineoplastic and immunomodulating agents", fa: "ضد سرطان و تعدیل کننده ایمنی" },
  M: { en: "Musculo-skeletal system", fa: "دستگاه عضلانی اسکلتی" },
  N: { en: "Nervous system", fa: "دستگاه عصبی" },
  P: { en: "Antiparasitic products, insecticides and repellents", fa: "ضد انگل" },
  R: { en: "Respiratory system", fa: "دستگاه تنفس" },
  S: { en: "Sensory organs", fa: "اندام های حسی" },
  V: { en: "Various", fa: "متفرقه" },
};

const SPELLING_ALIASES = [
  ["پانتوپرازول", "پنتوپرازول"],
  ["پنتوپرازول", "پانتوپرازول"],
  ["اتورواستاتین", "آتورواستاتین"],
  ["آتورواستاتین", "اتورواستاتین"],
];

function readJson(name) {
  return JSON.parse(readFileSync(join(processed, name), "utf8"));
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

async function readCsvGz(file) {
  const rows = [];
  const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  let header = null;
  for await (const line of rl) {
    if (!line) continue;
    const cols = parseCsvLine(line);
    if (!header) {
      header = cols;
      continue;
    }
    const row = {};
    for (let i = 0; i < header.length; i++) row[header[i]] = cols[i] ?? "";
    rows.push(row);
  }
  return rows;
}

function zfill5(code) {
  const digits = String(code ?? "").replace(/\D/g, "");
  return digits ? digits.padStart(5, "0") : "";
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function fold(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s\u200c\u200d,،\-_/()]/g, "");
}

function addCount(map, key, n = 1) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + n);
}

function topKey(map) {
  let best = "";
  let n = -1;
  for (const [key, count] of map) {
    if (count > n) {
      best = key;
      n = count;
    }
  }
  return best;
}

const FA_FORM_WORDS = new Set([
  "قرص", "کپسول", "خوراکی", "تزریقی", "محلول", "پودر", "شربت", "ویال", "آمپول",
  "پرنترال", "انتریک", "کوتد", "موضعی", "چشمی", "قطره", "اسپری", "ژل", "کرم",
  "پماد", "ساشه", "سوسپانسیون", "برای", "تهیه", "لیوفیلیزه", "لئوفیلیزه",
]);

function firstPersianToken(text) {
  const tokens = String(text ?? "").match(/[\u0600-\u06FF\u200c]+/g) ?? [];
  return tokens.find((token) => {
    const bare = token.replace(/\u200c/g, "");
    return bare.length >= 4 && !FA_FORM_WORDS.has(bare);
  }) ?? "";
}

function hemmat(irr) {
  return Math.round((irr / 1e13) * 100) / 100;
}

function rankTop(map, limit, total) {
  return [...map.entries()]
    .sort((a, b) => b[1].value - a[1].value)
    .slice(0, limit)
    .map(([key, row]) => ({
      key,
      name: row.name ?? key,
      nameFa: row.nameFa,
      value_consumer_irr: row.value,
      units: row.units,
      share_pct: total > 0 ? Math.round((row.value / total) * 10000) / 100 : null,
    }));
}

async function main() {
  const schema = readJson("schema.json");
  const market = readJson("market_summary.json");
  const timeseries = readJson("generic_timeseries.json");
  const audit = readJson("audit_report.json");

  const available = [...schema.available_periods];
  if (JSON.stringify(available) !== JSON.stringify(market.available_periods)) {
    throw new Error("schema.available_periods and market_summary.available_periods differ");
  }
  if (schema.cagr_4y_enabled !== false || market.cagr_4y_enabled !== false) {
    throw new Error("cagr_4y_enabled must stay false until every year in the span is present");
  }

  const csvFiles = readdirSync(processed)
    .filter((name) => /^normalized_drug_.+\.csv\.gz$/.test(name))
    .sort();
  const csvPeriods = csvFiles.map((name) => name.replace(/^normalized_drug_/, "").replace(/\.csv\.gz$/, ""));
  for (const period of available) {
    if (!csvPeriods.includes(period)) throw new Error(`missing normalized_drug_${period}.csv.gz`);
  }

  const generics = timeseries.generics;
  const aliases = new Map();
  const faNames = new Map();
  const companiesByGeneric = new Map();
  const atcValue = new Map();
  const companyValue = new Map();
  const genericValue = new Map();
  const atcCoverage = {};

  for (const period of available) {
    atcValue.set(period, new Map());
    companyValue.set(period, new Map());
    genericValue.set(period, new Map());
    atcCoverage[period] = { classified_value_irr: 0, unclassified_value_irr: 0, row_null_atc: 0, rows: 0 };
  }

  for (const file of csvFiles) {
    const period = file.replace(/^normalized_drug_/, "").replace(/\.csv\.gz$/, "");
    if (!available.includes(period)) continue;
    const rows = await readCsvGz(join(processed, file));
    for (const row of rows) {
      const code = zfill5(row.generic_code);
      if (!code) continue;
      const value = num(row.value_consumer_irr);
      const units = num(row.units);
      const supplier = (row.supplier || "").trim();
      const rec = generics[code];
      const atc = rec?.atc_code || (row.atc_code || "").trim() || null;
      const letter = atc ? atc[0].toUpperCase() : "";

      if (!aliases.has(code)) aliases.set(code, new Set());
      if (!faNames.has(code)) faNames.set(code, new Map());
      const bag = aliases.get(code);
      for (const text of [row.generic_name, row.active_ingredient, row.brand_en, row.brand_fa, rec?.generic_name, rec?.active_ingredient]) {
        if (text) bag.add(text);
      }
      const faToken = firstPersianToken(row.brand_fa);
      if (faToken) {
        bag.add(faToken);
        addCount(faNames.get(code), faToken);
      }

      const gKey = `${code}|${period}`;
      if (!companiesByGeneric.has(gKey)) companiesByGeneric.set(gKey, new Map());
      if (supplier) {
        const cmap = companiesByGeneric.get(gKey);
        const prev = cmap.get(supplier) ?? { value: 0, units: 0 };
        prev.value += value;
        prev.units += units;
        cmap.set(supplier, prev);

        const ctot = companyValue.get(period);
        const crow = ctot.get(supplier) ?? { name: supplier, value: 0, units: 0 };
        crow.value += value;
        crow.units += units;
        ctot.set(supplier, crow);
      }

      const grow = genericValue.get(period);
      const gprev = grow.get(code) ?? {
        name: rec?.generic_name || row.generic_name,
        nameFa: "",
        value: 0,
        units: 0,
      };
      gprev.value += value;
      gprev.units += units;
      grow.set(code, gprev);

      const cov = atcCoverage[period];
      cov.rows += 1;
      if (!(row.atc_code || "").trim()) cov.row_null_atc += 1;
      if (letter && ATC1[letter]) {
        cov.classified_value_irr += value;
        const amap = atcValue.get(period);
        const arow = amap.get(letter) ?? { name: letter, value: 0, units: 0 };
        arow.value += value;
        arow.units += units;
        amap.set(letter, arow);
      } else {
        cov.unclassified_value_irr += value;
      }
    }
  }

  for (const [code, counts] of faNames) {
    const token = topKey(counts);
    for (const period of available) {
      const row = genericValue.get(period)?.get(code);
      if (row) row.nameFa = token;
    }
  }

  const marketByPeriod = Object.fromEntries(market.periods.map((p) => [p.period, p]));
  const overview = {};
  for (const period of available) {
    const summary = marketByPeriod[period];
    if (!summary) throw new Error(`market_summary.json has no period ${period}`);
    const total = summary.total_value_consumer_irr;
    const atcRows = rankTop(atcValue.get(period), 12, total).map((row) => ({
      atc1: row.key,
      title: ATC1[row.key],
      value_consumer_irr: row.value_consumer_irr,
      units: row.units,
      share_pct: row.share_pct,
    }));
    const cov = atcCoverage[period];
    overview[period] = {
      period,
      source_file: summary.source_file,
      year: summary.year,
      totals: {
        total_units: summary.total_units,
        total_packs: summary.total_packs,
        total_value_consumer_irr: summary.total_value_consumer_irr,
        total_value_hemmat: hemmat(summary.total_value_consumer_irr),
        domestic_units: summary.domestic_units,
        domestic_units_share_pct: summary.domestic_units_share_pct,
        domestic_value_consumer_irr: summary.domestic_value_consumer_irr,
        domestic_value_share_pct: summary.domestic_value_share_pct,
        imported_units: summary.imported_units,
        imported_units_share_pct: summary.imported_units_share_pct,
        imported_value_consumer_irr: summary.imported_value_consumer_irr,
        imported_value_share_pct: summary.imported_value_share_pct,
        biologic_value_share_pct: summary.biologic_value_share_pct,
        otc_value_share_pct: summary.otc_value_share_pct,
        under_license_value_share_pct: summary.under_license_value_share_pct,
        registered_value_share_pct: summary.registered_value_share_pct,
        emergency_value_share_pct: summary.emergency_value_share_pct,
        distinct_generic_codes: summary.distinct_generic_codes,
        distinct_ircs: summary.distinct_ircs,
        distinct_suppliers: summary.distinct_suppliers,
        distinct_distributors: summary.distinct_distributors,
        value_basis_note: summary.value_basis_note,
        registration_route_note: summary.registration_route_note,
      },
      top_atc: atcRows,
      atc_coverage: {
        classified_value_irr: cov.classified_value_irr,
        unclassified_value_irr: cov.unclassified_value_irr,
        classified_share_pct: total > 0 ? Math.round((cov.classified_value_irr / total) * 10000) / 100 : null,
        row_null_atc: cov.row_null_atc,
        rows: cov.rows,
      },
      top_companies: rankTop(companyValue.get(period), 12, total).map((row) => ({
        name: row.name,
        value_consumer_irr: row.value_consumer_irr,
        units: row.units,
        share_pct: row.share_pct,
      })),
      top_generics: rankTop(genericValue.get(period), 12, total).map((row) => ({
        generic_code: row.key,
        generic_name: row.name,
        name_fa: faNames.get(row.key) ? topKey(faNames.get(row.key)) : "",
        atc_code: generics[row.key]?.atc_code ?? null,
        value_consumer_irr: row.value_consumer_irr,
        units: row.units,
        share_pct: row.share_pct,
      })),
    };
  }

  const searchIndex = [];
  const shards = new Map();
  for (const [code, rec] of Object.entries(generics)) {
    const aliasSet = aliases.get(code) ?? new Set([rec.generic_name, rec.active_ingredient].filter(Boolean));
    const nameFa = faNames.get(code) ? topKey(faNames.get(code)) : "";
    if (nameFa) aliasSet.add(nameFa);
    for (const [from, to] of SPELLING_ALIASES) {
      for (const alias of [...aliasSet]) {
        if (alias.includes(from)) aliasSet.add(alias.replaceAll(from, to));
      }
    }
    const aliasList = [...aliasSet].filter(Boolean);
    const latest = rec.periods?.[schema.latest_period];
    searchIndex.push({
      code,
      name: rec.generic_name,
      nameFa,
      ingredient: rec.active_ingredient,
      atc: rec.atc_code,
      q: fold(aliasList.join(" ")),
      latestValue: latest?.value_consumer_irr ?? 0,
    });

    const periods = {};
    for (const period of available) {
      const src = rec.periods?.[period];
      if (!src) continue;
      const cmap = companiesByGeneric.get(`${code}|${period}`) ?? new Map();
      const companies = [...cmap.entries()]
        .sort((a, b) => b[1].value - a[1].value)
        .map(([name, row]) => ({
          name,
          value_consumer_irr: row.value,
          units: row.units,
          share_pct: src.value_consumer_irr > 0 ? Math.round((row.value / src.value_consumer_irr) * 10000) / 100 : null,
        }));
      periods[period] = {
        year: src.year,
        units: src.units,
        packs: src.packs,
        value_consumer_irr: src.value_consumer_irr,
        suppliers_count: src.suppliers_count,
        domestic_value_share_pct: src.domestic_value_share_pct,
        imported_value_share_pct: src.imported_value_share_pct,
        companies,
      };
    }

    const shard = code.slice(0, 2);
    if (!shards.has(shard)) shards.set(shard, {});
    shards.get(shard)[code] = {
      code,
      generic_name: rec.generic_name,
      name_fa: nameFa,
      active_ingredient: rec.active_ingredient,
      atc_code: rec.atc_code,
      atc_source: rec.atc_source,
      last_reported_period: rec.last_reported_period,
      market_supply_status: rec.market_supply_status,
      periods,
    };
  }

  searchIndex.sort((a, b) => b.latestValue - a.latestValue || a.code.localeCompare(b.code));

  const years = available.map((p) => Number(String(p).slice(0, 4))).filter((n) => Number.isFinite(n));
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const yearSpan = [];
  for (let y = minYear; y <= maxYear; y++) yearSpan.push(String(y));

  const catalog = {
    schema_version: schema.version,
    extracted_at: market.extracted_at,
    available_periods: available,
    latest_period: schema.latest_period,
    cagr_4y_enabled: false,
    idl_gate_enabled: false,
    market_status_label: { en: "In the Amarnameh", fa: "در آمارنامه" },
    year_span: yearSpan,
    source: {
      en: "Iran FDA pharmaceutical statistics (Amarnameh)",
      fa: "آمارنامه دارویی سازمان غذا و دارو",
    },
    pricing_note_from_period: "1404",
    market_summary: market,
    overview,
    audit_files: audit.files.map((f) => ({
      source_file: f.source_file,
      period: f.period,
      rows_parsed: f.rows_parsed,
      null_atc_rows: f.null_atc_rows,
      reconciliation_vs_official_summary: f.reconciliation_vs_official_summary,
    })),
    generic_count: searchIndex.length,
  };

  rmSync(shardDir, { recursive: true, force: true });
  mkdirSync(shardDir, { recursive: true });
  writeFileSync(join(outDir, "catalog.json"), JSON.stringify(catalog));
  writeFileSync(join(outDir, "search-index.json"), JSON.stringify(searchIndex));
  const shardIds = [...shards.keys()].sort();
  for (const shard of shardIds) {
    writeFileSync(join(shardDir, `${shard}.json`), JSON.stringify(shards.get(shard)));
  }
  const loader = [
    "/* Generated by tools/amarnameh/build-site.mjs. Do not edit. */",
    'import type { GenericRecord } from "@/lib/amarnameh";',
    "",
    "const loaders: Record<string, () => Promise<{ default: unknown }>> = {",
    ...shardIds.map((id) => `  "${id}": () => import("@/data/amarnameh/shards/${id}.json"),`),
    "};",
    "",
    "export async function loadAmarnamehShard(shard: string) {",
    "  const load = loaders[shard];",
    "  if (!load) return null;",
    "  return (await load()).default as Record<string, GenericRecord>;",
    "}",
    "",
  ].join("\n");
  writeFileSync(join(root, "src/lib/amarnameh-shards.ts"), loader);

  console.log("amarnameh site data written", {
    catalog: Buffer.byteLength(JSON.stringify(catalog)),
    searchIndex: Buffer.byteLength(JSON.stringify(searchIndex)),
    shards: [...shards.values()].reduce((n, data) => n + Buffer.byteLength(JSON.stringify(data)), 0),
    shardCount: shards.size,
  });
  for (const period of available) {
    const t = overview[period].totals;
    console.log(period, t.total_value_consumer_irr, t.total_value_hemmat, "hemmat");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
