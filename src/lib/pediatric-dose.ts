import { pedDrugs, type PedDrug } from "@/content/pharmacy-tools";

/*
 * Children's oral-dose arithmetic used by the pharmacy calculator.
 * Concentrated drops (100 mg/mL) are measured to 0.1 mL; other oral liquids
 * stay on 0.5 mL. Volumes for drops are rounded to the nearest 0.1 mL so a
 * 0.75 mL dose is not floored to 0.5 mL.
 */

export type PedForm = { mg: number; ml: number };

export const ADOLESCENT_MONTHS = 144; // 12 years: FDA OTC adult/adolescent labelling
export const ACETAMINOPHEN_ADOLESCENT_MAX_MG = 4000;
export const IBUPROFEN_OTC_ADOLESCENT_MAX_MG = 1200;
export const IBUPROFEN_FDA_OTC_MIN_MONTHS = 6;

export function concentrationMgPerMl(form: PedForm): number {
  return form.mg > 0 && form.ml > 0 ? form.mg / form.ml : 0;
}

/** Drops at about 100 mg/mL (1 mL of concentrate) use 0.1 mL; syrups use 0.5 mL. */
export function volumeStepMl(form: PedForm): number {
  const conc = concentrationMgPerMl(form);
  return form.ml === 1 || conc >= 80 ? 0.1 : 0.5;
}

export function isDropForm(form: PedForm): boolean {
  return volumeStepMl(form) === 0.1;
}

/**
 * Drops: nearest 0.1 mL (oral-syringe graduations).
 * Other oral liquids: floor to 0.5 mL, matching the previous conservative step.
 */
export function roundVolumeMl(ml: number, step: number): number {
  if (!(ml > 0) || !(step > 0)) return 0;
  if (step <= 0.1) return Math.round(ml * 10) / 10;
  return Math.floor(ml / step + 1e-9) * step;
}

export function ibuprofenAgeDivergence(drugKey: PedDrug["key"], months: number): boolean {
  return drugKey === "ibuprofen" && months >= 3 && months < IBUPROFEN_FDA_OTC_MIN_MONTHS;
}

export function adolescentDailyCapMg(drug: PedDrug, months: number): number | null {
  if (months < ADOLESCENT_MONTHS) return null;
  return drug.key === "paracetamol" ? ACETAMINOPHEN_ADOLESCENT_MAX_MG : IBUPROFEN_OTC_ADOLESCENT_MAX_MG;
}

export type PediatricDoseResult = {
  loMg: number;
  hiMg: number;
  dayMg: number;
  adolescentCapMg: number | null;
  conc: number;
  stepMl: number;
  drops: boolean;
  loMl: number;
  hiMl: number;
  tooYoung: boolean;
  ibuprofenAgeWarning: boolean;
};

export function computePediatricDose(opts: {
  drug: PedDrug;
  weightKg: number;
  months: number;
  form: PedForm;
}): PediatricDoseResult {
  const { drug, weightKg: w, months: m, form } = opts;
  const conc = concentrationMgPerMl(form);
  const stepMl = volumeStepMl(form);
  const loMg = Math.min(drug.perDose[0] * w, drug.maxPerDoseMg);
  const hiMg = Math.min(drug.perDose[1] * w, drug.maxPerDoseMg);
  const adolescentCapMg = adolescentDailyCapMg(drug, m);
  const weightDay = Math.min(drug.maxPerKgDay * w, drug.maxPerDoseMg * drug.maxDoses);
  const dayMg = adolescentCapMg != null ? Math.min(weightDay, adolescentCapMg) : weightDay;
  return {
    loMg,
    hiMg,
    dayMg,
    adolescentCapMg,
    conc,
    stepMl,
    drops: isDropForm(form),
    loMl: conc ? roundVolumeMl(loMg / conc, stepMl) : 0,
    hiMl: conc ? roundVolumeMl(hiMg / conc, stepMl) : 0,
    tooYoung: m < drug.minMonths || w < drug.minKg,
    ibuprofenAgeWarning: ibuprofenAgeDivergence(drug.key, m),
  };
}

export const pedDrugByKey = (key: PedDrug["key"]) => pedDrugs.find((d) => d.key === key);
