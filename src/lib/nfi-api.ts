import type { IranDrug } from "./iran-drugs";
import { tehranJalali } from "./nfi-paste.ts";

/*
 * Reads a page of the national medicine register (nfi.ttac.ir). Since the register was
 * rebuilt in December 2026 its search page is an empty shell and the products come from
 * the JSON address that page itself calls. No network and no database here, so the tests
 * can pin how a record is read.
 */

export const NFI_ORIGIN = "https://nfi.ttac.ir";
/** The register always answers with ten products per page. */
export const NFI_PAGE_SIZE = 10;

export const nfiSearchUrl = (name: string, page = 1) =>
  `${NFI_ORIGIN}/api/Search/Name?name=${encodeURIComponent(name)}&pageNumber=${page}`;

type NfiRow = {
  Irc?: unknown;
  GTIN?: unknown;
  LicenseOwnerCompanyName?: unknown;
  BrandOwnerCompanyName?: unknown;
  DrugGenericName?: unknown;
  BrandName?: unknown;
  PersianBrandName?: unknown;
  GenericCode?: unknown;
  PackageCount?: unknown;
  ConsumerPrice?: unknown;
  ExpirationDate?: unknown;
};

const text = (value: unknown) =>
  typeof value === "string"
    ? value.normalize("NFKC").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim()
    : "";
const flat = (value: string) => value.replace(/\s+/g, " ").trim();

/** "LOSARTAN-HAKIM   TABLET ORAL 25 mg" → ["LOSARTAN-HAKIM", "TABLET ORAL 25 mg"]: the register pads the name with spaces. */
function splitName(value: string): [string, string] {
  const at = value.search(/\s{2,}/);
  return at < 0 ? [flat(value), ""] : [flat(value.slice(0, at)), flat(value.slice(at))];
}

const letters = (value: string) => value.toUpperCase().replace(/[^A-Z]+/g, " ").trim();
const titleCase = (value: string) => value.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase());

/** A product sold under its generic name has no brand of its own. */
function isGenericName(brand: string, generic: string): boolean {
  const known = new Set(letters(generic).split(" "));
  return letters(brand).split(" ").every((word) => !word || known.has(word));
}

function toDrug(row: NfiRow): IranDrug | null {
  const productCode = text(row.Irc);
  const genericCode = text(row.GenericCode);
  if (!/^\d{16}$/.test(productCode) || !/^\d{1,12}$/.test(genericCode) || /^0+$/.test(genericCode)) return null;
  const generic = flat(text(row.DrugGenericName));
  const [nameEn, formEn] = splitName(text(row.BrandName));
  const [nameFa, formFa] = splitName(text(row.PersianBrandName));
  if (!generic || !(nameEn || nameFa)) return null;
  // The register gives Tehran wall-clock time without an offset.
  const day = /^(\d{4}-\d{2}-\d{2})T/.exec(text(row.ExpirationDate))?.[1];
  const expires = day ? new Date(`${day}T12:00:00+03:30`) : null;
  if (!expires || Number.isNaN(expires.getTime())) return null;
  const own = !isGenericName(nameEn, generic);
  const price = Number(text(row.ConsumerPrice).replace(/[,٬]/g, ""));
  const count = Number(row.PackageCount);
  return {
    titleFa: flat(`${nameFa || nameEn} ${formFa}`),
    titleEn: flat(`${generic} ${formEn}`),
    brandFa: own ? nameFa : "",
    brandEn: own ? titleCase(nameEn) : "",
    brandOwner: flat(text(row.BrandOwnerCompanyName)),
    licenseHolder: flat(text(row.LicenseOwnerCompanyName)),
    priceRial: Number.isSafeInteger(price) && price > 0 ? price : null,
    pack: Number.isInteger(count) && count > 0 ? `${count} عدد` : "",
    productCode,
    genericCode,
    gtin: /^\d{8,14}$/.test(text(row.GTIN)) ? text(row.GTIN) : "",
    validUntil: tehranJalali(expires),
    source: `${NFI_ORIGIN}/`,
  };
}

/**
 * The products of one answer. `rows` counts what the register sent, readable or not, so a
 * page with an unreadable record is not mistaken for the last page. Null: not a register answer.
 */
export function parseNfiAnswer(body: string): { drugs: IranDrug[]; rows: number; total: number } | null {
  let answer: { IsSuccess?: unknown; RecordsTotal?: unknown; Data?: { $values?: unknown } | unknown[] };
  try {
    answer = JSON.parse(body) as typeof answer;
  } catch {
    return null;
  }
  if (!answer || typeof answer !== "object" || answer.IsSuccess !== true) return null;
  const list = Array.isArray(answer.Data) ? answer.Data : answer.Data?.$values;
  if (!Array.isArray(list)) return null;
  const drugs = list.flatMap((row) => {
    const drug = row && typeof row === "object" ? toDrug(row as NfiRow) : null;
    return drug ? [drug] : [];
  });
  return { drugs, rows: list.length, total: Number(answer.RecordsTotal) || list.length };
}
