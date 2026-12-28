import { findDrug } from "@/lib/interactions";

/** Map a searched medicine name to interaction ids and leaflet keys. */
export function contextualPharmacyLinks(term: string): { drugId: string | null; leaflets: string[] } {
  const drug = findDrug(term);
  const t = term.toLowerCase();
  const leaflets: string[] = [];
  if (/insulin|انسولین|لانتوس|نوورپید|لومیر/.test(t) || drug?.id === "insulin") leaflets.push("insulin-pen");
  if (/salbutamol|albuterol|beclomet|budesonide|fluticasone|inhaler|اسپری|سالبوتامول|بکلومتازون/.test(t)) leaflets.push("mdi");
  if (/eye drop|قطره چشم|تیمولول|لاتانو|carmellose|اشک مصنوعی/.test(t)) leaflets.push("eye-drops");
  if (/amoxicillin|co-amoxiclav|آموکسی|کوآموکسی|سفالکسین|cefalexin|azithromycin/.test(t) || drug?.id === "amoxicillin") leaflets.push("antibiotic-suspension");
  if (/suppositor|شیاف/.test(t)) leaflets.push("suppository");
  return { drugId: drug?.id ?? null, leaflets };
}
