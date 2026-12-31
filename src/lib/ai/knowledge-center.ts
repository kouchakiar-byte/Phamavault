import { be } from "@/content/bioequivalence";
import { calculations } from "@/content/calculations";
import { coaBuilderCopy, coaTests, pharmacopoeias } from "@/content/coa-builder";
import { coaCheckCopy } from "@/content/coa-check";
import { coaCopy } from "@/content/coa-review";
import { apiCatalogue, apiGroups, compat, excipientCatalogue, excipientTraits, rules as compatRules } from "@/content/compatibility";
import { pages } from "@/content/pages";
import { compounding, compoundingGuide, interactionsCopy, orangeBook as orangeBookCopy, pharmacyPage } from "@/content/pharmacy";
import { leaflets, leafletsCopy, pedDoseCopy, pedDrugs, supplementsCopy } from "@/content/pharmacy-tools";
import { ingredientRules } from "@/data/supplement-rules";
import { ingredient } from "@/lib/supplement-check";
import { qaKnowledge, qc } from "@/content/quality";
import { qaMore, qcMore } from "@/content/quality-more";
import { referenceSections, referencesOrangeBook, referencesPage } from "@/content/references";
import { saltForms } from "@/content/salt-forms";
import { solubilityCopy, solubilityTerms } from "@/content/solubility";
import { foundations, pillars, regulatoryHub } from "@/content/regulatory";
import { regulatory } from "@/data";
import { classNames, drugs, rules as interactionRules } from "@/data/interactions";
import saltFormsJson from "@/data/salt-forms.json";
import solubilityJson from "@/data/solubility.json";
import { q3cSolvents, q3dElements } from "@/lib/ich-limits";
import { searchOrangeBook } from "@/lib/orange-book";
import type { Draft } from "./chunks.ts";
import { SECTIONS, sectionOf } from "./sections.ts";

type BiLike = { en?: string; fa?: string };

function bi(value: BiLike | string | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return [value.en, value.fa].filter(Boolean).join("\n");
}

function flatten(value: unknown, depth = 0): string {
  if (value == null || depth > 6) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => flatten(item, depth + 1)).filter(Boolean).join("\n");
  if (typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if (typeof rec.en === "string" && typeof rec.fa === "string") return bi(rec as BiLike);
    return Object.values(rec)
      .map((item) => flatten(item, depth + 1))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function draft(
  kind: string,
  title: string,
  path: string,
  text: string,
  extra?: { href?: string; maxWindows?: number },
): Draft | null {
  const clean = text.replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return null;
  const section = sectionOf(kind);
  return {
    kind,
    title,
    path,
    href: extra?.href,
    maxWindows: extra?.maxWindows ?? 3,
    text: `${section.en}\n${section.fa}\n${clean}`,
    sectionFa: section.fa,
    sectionEn: section.en,
  };
}

function push(out: Draft[], item: Draft | null) {
  if (item) out.push(item);
}

/** Knowledge Center sections that Phase 1 left out of the retrieval index. */
export function knowledgeCenterDrafts(): Draft[] {
  const drafts: Draft[] = [];

  push(drafts, draft("qc", qc.title.fa, "qc", flatten(qc), { maxWindows: 8 }));
  push(drafts, draft("qc", qcMore.specTitle.fa, "qc/specifications-physicochemical#spec", flatten(qcMore), { maxWindows: 8 }));
  push(drafts, draft("qa", qaKnowledge.pqsTitle.fa, "qa", flatten(qaKnowledge), { maxWindows: 6 }));
  push(drafts, draft("qa", qaMore.gmpTitle.fa, "qa#gmp", flatten(qaMore), { maxWindows: 8 }));

  push(drafts, draft("coa", coaBuilderCopy.title.fa, "coa-builder", flatten({ coaBuilderCopy, pharmacopoeias, coaTests }), { maxWindows: 4 }));
  push(drafts, draft("coa", coaCheckCopy.tabCheck.fa, "coa-builder#check", flatten(coaCheckCopy), { maxWindows: 3 }));
  push(drafts, draft("coa", coaCopy.title.fa, "coa-review", flatten(coaCopy), { maxWindows: 4 }));

  push(drafts, draft("pharmacy", pharmacyPage.title.fa, "pharmacy", flatten({ pharmacyPage, orangeBookCopy, compounding, compoundingGuide }), { maxWindows: 8 }));
  push(drafts, draft("interaction", interactionsCopy.title.fa, "pharmacy/interactions", flatten(interactionsCopy), { maxWindows: 2 }));
  for (const rule of interactionRules) {
    const left = rule.a.startsWith("c:") ? classNames[rule.a.slice(2) as keyof typeof classNames] : undefined;
    const right = rule.b.startsWith("c:") ? classNames[rule.b.slice(2) as keyof typeof classNames] : undefined;
    const drugA = rule.a.startsWith("d:") ? drugs.find((drug) => drug.id === rule.a.slice(2)) : undefined;
    const drugB = rule.b.startsWith("d:") ? drugs.find((drug) => drug.id === rule.b.slice(2)) : undefined;
    push(
      drafts,
      draft(
        "interaction",
        `${drugA?.en ?? left?.en ?? rule.a} + ${drugB?.en ?? right?.en ?? rule.b}`,
        `pharmacy/interactions#${rule.id}`,
        [
          rule.severity,
          rule.topic,
          bi(left),
          bi(right),
          drugA ? `${drugA.en}\n${drugA.fa}\n${(drugA.aliases ?? []).join(", ")}` : "",
          drugB ? `${drugB.en}\n${drugB.fa}\n${(drugB.aliases ?? []).join(", ")}` : "",
          bi(rule.effect),
          bi(rule.mechanism),
          bi(rule.management),
        ]
          .filter(Boolean)
          .join("\n"),
        { href: "pharmacy/interactions", maxWindows: 1 },
      ),
    );
  }

  push(drafts, draft("leaflet", leafletsCopy.title.fa, "pharmacy/leaflets", flatten(leafletsCopy), { maxWindows: 1 }));
  for (const leaflet of leaflets) {
    push(
      drafts,
      draft(
        "leaflet",
        leaflet.title.fa,
        `pharmacy/leaflets#${leaflet.key}`,
        [bi(leaflet.title), bi(leaflet.intro), bi(leaflet.before?.text), ...leaflet.steps.map(bi), ...leaflet.after.map(bi), ...leaflet.warn.map(bi)].join("\n"),
        { href: "pharmacy/leaflets", maxWindows: 2 },
      ),
    );
  }

  push(drafts, draft("supplement", supplementsCopy.title.fa, "pharmacy/supplements", flatten(supplementsCopy), { maxWindows: 1 }));
  for (const rule of ingredientRules) {
    const names = rule.ing.map((id) => ingredient(id).fa).join("، ");
    push(
      drafts,
      draft(
        "supplement",
        names,
        `pharmacy/supplements#${rule.id}`,
        [names, rule.drugs.fa, rule.drugs.en, rule.severity, rule.effect.fa, rule.action.fa].join("\n"),
        { href: "pharmacy/supplements", maxWindows: 1 },
      ),
    );
  }

  push(drafts, draft("pediatric", pedDoseCopy.title.fa, "pharmacy/pediatric-dose", flatten(pedDoseCopy), { maxWindows: 2 }));
  for (const drug of pedDrugs) {
    push(
      drafts,
      draft(
        "pediatric",
        drug.name.fa,
        `pharmacy/pediatric-dose#${drug.key}`,
        [
          bi(drug.name),
          `per dose: ${drug.perDose[0]}–${drug.perDose[1]} mg/kg`,
          `max per dose: ${drug.maxPerDoseMg} mg`,
          bi(drug.interval),
          `max doses: ${drug.maxDoses}`,
          `max per kg per day: ${drug.maxPerKgDay} mg/kg`,
          `min age: ${drug.minMonths} months`,
          `min weight: ${drug.minKg} kg`,
          ...drug.forms.map((form) => bi(form.label)),
          ...drug.cautions.map(bi),
        ].join("\n"),
        { href: "pharmacy/pediatric-dose", maxWindows: 1 },
      ),
    );
  }

  push(drafts, draft("reference", referencesPage.title.fa, "references", flatten({ referencesPage, referencesOrangeBook }), { maxWindows: 2 }));
  for (const section of referenceSections) {
    push(
      drafts,
      draft(
        "reference",
        `${section.abbr} ${section.title.fa}`,
        `references#${section.key}`,
        [bi(section.title), section.abbr, section.chip, flatten(section.editions), bi(section.text), ...section.links.map((link) => `${link.label} ${bi(link.note)}`)].join("\n"),
        { href: "references", maxWindows: 2 },
      ),
    );
  }

  push(drafts, draft("orange-book", referencesOrangeBook.title.fa, "references#orange-book-search", flatten(referencesOrangeBook), { maxWindows: 2 }));

  push(drafts, draft("compatibility", compat.title.fa, "formulation/compatibility", flatten({ compat, apiGroups, excipientTraits }), { maxWindows: 4 }));
  for (const rule of compatRules) {
    push(
      drafts,
      draft(
        "compatibility",
        rule.title.fa,
        `formulation/compatibility#${rule.id}`,
        [rule.level, bi(rule.title), bi(rule.mechanism), bi(rule.consequence), bi(rule.examples), bi(rule.mitigation), rule.refs.join("; ")].join("\n"),
        { href: "formulation/compatibility", maxWindows: 2 },
      ),
    );
  }
  push(
    drafts,
    draft(
      "compatibility",
      "API reactive groups",
      "formulation/compatibility#apis",
      apiCatalogue.map((api) => `${api.name}: ${api.groups.map((group) => apiGroups[group].en).join(", ")}`).join("\n"),
      { href: "formulation/compatibility", maxWindows: 3 },
    ),
  );
  push(
    drafts,
    draft(
      "compatibility",
      "Excipient traits",
      "formulation/compatibility#excipients",
      excipientCatalogue.map((item) => `${item.name}: ${item.traits.map((trait) => excipientTraits[trait].en).join(", ")}`).join("\n"),
      { href: "formulation/compatibility", maxWindows: 3 },
    ),
  );

  push(drafts, draft("bioequivalence", be.title.fa, "regulatory/bioequivalence", flatten(be), { maxWindows: 10 }));

  push(drafts, draft("salt", saltForms.title.fa, "materials/salt-forms", flatten(saltForms), { maxWindows: 2 }));
  const salts = (saltFormsJson as { rows: { en: string; fa?: string; base: string; n: number; ct: string; w: number; f: string; ms: number; mb: number; sf: number }[] }).rows;
  for (const row of salts) {
    push(
      drafts,
      draft(
        "salt",
        row.en,
        `materials/salt-forms#${encodeURIComponent(row.en)}`,
        [`${row.en}`, row.fa ?? "", `base: ${row.base}`, `n: ${row.n}`, row.ct && `counter-ion: ${row.ct}`, `water: ${row.w}`, `formula: ${row.f}`, `MW salt: ${row.ms}`, `MW base: ${row.mb}`, `salt factor: ${row.sf}`]
          .filter(Boolean)
          .join("\n"),
        { href: "materials/salt-forms", maxWindows: 1 },
      ),
    );
  }

  push(
    drafts,
    draft(
      "solubility",
      solubilityCopy.title.fa,
      "materials/solubility",
      [flatten(solubilityCopy), ...solubilityTerms.map((term) => `${term.en} / ${term.fa}: ${term.parts} parts, ${term.mg} mg/mL`)].join("\n"),
      { maxWindows: 3 },
    ),
  );
  const solubility = (solubilityJson as unknown as { items: Record<string, { w?: { mg?: number }; s?: string[][] }> }).items;
  for (const [name, item] of Object.entries(solubility)) {
    const statements = (item.s ?? []).slice(0, 4).map((row) => `${row[0] ?? ""} (${row[1] ?? ""})`);
    push(
      drafts,
      draft(
        "solubility",
        name,
        `materials/solubility#${encodeURIComponent(name)}`,
        [name, item.w?.mg != null ? `water: ${item.w.mg} mg/mL` : "", ...statements].filter(Boolean).join("\n"),
        { href: "materials/solubility", maxWindows: 1 },
      ),
    );
  }

  for (const calc of calculations) {
    push(
      drafts,
      draft(
        "calculator",
        calc.title.fa,
        `tools#${calc.key}`,
        [bi(calc.label), bi(calc.title), `equation: ${calc.equation}`, calc.group].join("\n"),
        { href: "tools", maxWindows: 1 },
      ),
    );
  }

  const ichBody = [
    flatten(pages.regulatory),
    "ICH Q1 (2026) stability storage, as stated on this site:",
    ...pages.regulatory.stabilityRows.map((row) => `${bi(row.study)}: ${row.condition}; minimum data ${bi(row.data)}`),
    "ICH Q2 validation characteristics by procedure, as stated on the QC page:",
    flatten({ validation: qc.validation, validationNote: qc.validationNote, procedures: qc.procedures }),
    "ICH Q3A/Q3B impurity thresholds, as stated on the QC page:",
    flatten({ impTitle: qc.impTitle, impLead: qc.impLead, impurities: qc.impurities, impNote: qc.impNote }),
    "ICH Q3C residual-solvent PDE (mg/day) from the public ICH table used by the site calculators:",
    ...q3cSolvents.map(([en, fa, pde]) => `${en} / ${fa}: PDE ${pde} mg/day`),
    "ICH Q3D elemental-impurity PDE (µg/day), oral / parenteral / inhalation:",
    ...q3dElements.map(([symbol, en, fa, oral, parenteral, inhalation]) => `${symbol} ${en} / ${fa}: ${oral} / ${parenteral} / ${inhalation}`),
    flatten({ m7Title: qcMore.m7Title, m7: qcMore.m7, ltl: qcMore.ltl }),
    flatten({ specTitle: qcMore.specTitle, specLead: qcMore.specLead, spec: qcMore.spec }),
    flatten({ pqs: qaKnowledge.pqs, qrmTools: qaKnowledge.qrmTools }),
    flatten({
      concepts: be.concepts,
      design: be.design,
      acceptance: be.acc,
      bcs: be.bcs,
      bcsNotes: be.bcsNotes,
    }),
  ].join("\n");
  push(drafts, draft("ich", "ICH guidelines — body text on this site", "regulatory#ich", ichBody, { href: "regulatory", maxWindows: 10 }));
  push(drafts, draft("ich", regulatoryHub.title.fa, "regulatory", flatten({ hub: regulatoryHub, foundations, pillars }), { href: "regulatory", maxWindows: 12 }));
  for (const item of regulatory.ich) {
    push(
      drafts,
      draft("ich", `${item.code} ${item.fa}`, `regulatory#ich`, `${item.code}\n${item.en}\n${item.fa}\n${item.status.en}\n${item.status.fa}\n${item.summary.en}\n${item.summary.fa}\nICH guideline ${item.code}: ${item.en}. ${item.fa}`, {
        href: "regulatory",
        maxWindows: 1,
      }),
    );
  }

  const walkCtd = (items: { code: string; en: string; fa: string; sub?: { code: string; en: string; fa: string }[] }[], moduleTitle: string) => {
    for (const item of items) {
      push(
        drafts,
        draft(
          "ctd",
          `${item.code} ${item.fa}`,
          `regulatory#${item.code}`,
          `${moduleTitle}\n${item.code} ${item.en}\n${item.fa}\nCTD heading ${item.code}: ${item.en}. ${item.fa}`,
          { href: "regulatory", maxWindows: 1 },
        ),
      );
      if (item.sub) walkCtd(item.sub, moduleTitle);
    }
  };
  for (const ctdModule of regulatory.ctd) {
    const title = `${ctdModule.title.fa}`;
    push(
      drafts,
      draft("ctd", title, `regulatory#${ctdModule.title.en.slice(0, 24)}`, [bi(ctdModule.title), bi(ctdModule.note), flatten(ctdModule.items)].join("\n"), {
        href: "regulatory",
        maxWindows: 4,
      }),
    );
    walkCtd(ctdModule.items, `${ctdModule.title.en} / ${ctdModule.title.fa}`);
  }

  return drafts;
}

/** Compact Orange Book hit for a named ingredient or brand. The full product table is not indexed. */
export function orangeBookDraft(query: string): Draft | null {
  const latin = query.replace(/[^\x00-\x7F]+/g, " ").replace(/\s+/g, " ").trim();
  if (latin.length < 3) return null;
  const result = searchOrangeBook(latin, false, 8);
  if (!result.groups.length) return null;
  const lines = result.groups.slice(0, 3).flatMap((group) => {
    const rows = group.products.slice(0, 6).map((product) => {
      const flags = [product.rld ? "RLD" : "", product.rs ? "RS" : "", product.te && `TE ${product.te}`].filter(Boolean).join(", ");
      return `${product.trade} | ${product.strength} | ${product.form} | ${product.applicant}${flags ? ` | ${flags}` : ""}`;
    });
    return [`${group.ingredient} (${group.products.length} listed)`, ...rows];
  });
  return draft("orange-book", result.groups[0]?.ingredient ?? "Orange Book", "references#orange-book-search", [`Orange Book data updated ${result.updated ?? ""}`, SECTIONS.orangeBook.en, ...lines].join("\n"), {
    href: "references",
    maxWindows: 2,
  });
}
