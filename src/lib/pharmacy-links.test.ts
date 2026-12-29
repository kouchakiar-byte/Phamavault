import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contextualPharmacyLinks } from "./pharmacy-links.ts";

describe("patient leaflet matching", () => {
  const unsuitable = [
    ["budesonide", []],
    ["budesonide", ["SPRAY, METERED;NASAL"]],
    ["budesonide", ["AEROSOL, METERED;NASAL"]],
    ["budesonide", ["SUSPENSION;INHALATION"]],
    ["budesonide", ["NEBULIZER SUSPENSION"]],
    ["fluticasone", ["POWDER, METERED;INHALATION"]],
    ["salbutamol", ["DPI"]],
    ["salbutamol", ["SPRAY, METERED;INHALATION"]],
    ["salbutamol", ["INHALER"]],
    ["فلوتیکازون", ["اسپری بینی"]],
    ["بودزوناید", ["سوسپانسیون استنشاقی نبولایزر"]],
    ["سالبوتامول", ["اسپری"]],
    ["budesonide", ["MDI", "اسپری بینی"]],
    ["salbutamol", ["metered-dose inhaler", "dry powder inhaler"]],
    ["budesonide", ["MDI", "NEBULIZER SUSPENSION"]],
    ["budesonide", ["MDI", "SUSPENSION;INHALATION"]],
    ["budesonide", ["MDI SUSPENSION;INHALATION"]],
    ["salbutamol", ["MDI", "SOLUTION;INHALATION"]],
    ["salbutamol", ["MDI", "SPRAY;ORAL"]],
    ["salbutamol", ["metered-dose inhaler", "oral spray"]],
    ["salbutamol", ["MDI ORAL SPRAY"]],
    ["insulin", []],
    ["insulin", ["INJECTABLE;INJECTION", "VIAL"]],
    ["insulin", ["PEN", "VIAL"]],
    ["insulin", ["INJECTABLE;INJECTION", "PEN", "VIAL"]],
    ["semaglutide", ["PEN"]],
    ["timolol", []],
    ["latanoprost", ["OPHTHALMIC OINTMENT"]],
    ["latanoprost", ["ophthalmic drops", "ophthalmic ointment"]],
    ["amoxicillin", ["CAPSULE;ORAL"]],
    ["amoxicillin", ["SUSPENSION;ORAL"]],
    ["amoxicillin", ["TABLET, FOR SUSPENSION;ORAL"]],
    ["azithromycin", ["INJECTABLE;INJECTION"]],
    ["پروژسترون", ["شیاف واژینال"]],
    ["progesterone", ["SUPPOSITORY;VAGINAL"]],
    ["acetaminophen", ["suppository"]],
    ["fluticasone metered-dose inhaler", []],
  ] as const;
  for (const [term, formEvidence] of unsuitable) {
    it(`does not infer a leaflet for ${term} / ${formEvidence.join(", ") || "unknown form"}`, () => {
      assert.deepEqual(contextualPharmacyLinks(term, formEvidence).leaflets, []);
    });
  }

  const suitable = [
    ["albuterol", ["AEROSOL, METERED;INHALATION"], "mdi"],
    ["budesonide", ["SUSPENSION, AEROSOL, METERED;INHALATION"], "mdi"],
    ["salbutamol", ["Metered-dose inhaler (pMDI)"], "mdi"],
    ["salbutamol", ["MDI for oral inhalation"], "mdi"],
    ["سالبوتامول", ["اسپری استنشاقی دوزسنج"], "mdi"],
    ["insulin glargine", ["INSULIN GLARGINE PREFILLED PEN"], "insulin-pen"],
    ["انسولین", ["قلم تزریقی انسولين"], "insulin-pen"],
    ["timolol", ["SOLUTION/DROPS;OPHTHALMIC"], "eye-drops"],
    ["latanoprost", ["eye drops"], "eye-drops"],
    ["تیمولول", ["قطره چشمی"], "eye-drops"],
    ["amoxicillin", ["FOR SUSPENSION;ORAL"], "antibiotic-suspension"],
    ["amoxicillin", ["powder for oral suspension"], "antibiotic-suspension"],
    ["آموکسی‌سیلین", ["پودر برای تهیه سوسپانسیون خوراکی"], "antibiotic-suspension"],
    ["acetaminophen", ["SUPPOSITORY;RECTAL"], "suppository"],
    ["استامینوفن", ["شیاف مقعدی"], "suppository"],
  ] as const;
  for (const [term, formEvidence, leaflet] of suitable) {
    it(`retains the matching ${leaflet} leaflet for ${term}`, () => {
      assert.deepEqual(contextualPharmacyLinks(term, formEvidence).leaflets, [leaflet]);
    });
  }

  it("does not change interaction matching when the form is unknown", () => {
    assert.deepEqual(contextualPharmacyLinks("amoxicillin", []), { drugId: "amoxicillin", leaflets: [] });
    assert.deepEqual(contextualPharmacyLinks("warfarin", []), { drugId: "warfarin", leaflets: [] });
    assert.equal(contextualPharmacyLinks("insulin", []).drugId, "insulin");
  });
});
