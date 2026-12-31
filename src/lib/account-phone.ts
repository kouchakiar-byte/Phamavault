/** Stored Iranian mobiles start with 09. International accounts use a country code. */
export function normalizeMobile(input: string): string | null {
  const phone = input
    .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s()\-]/g, "");
  if (/^09\d{9}$/.test(phone)) return phone;
  if (/^(?:\+98|0098)9\d{9}$/.test(phone)) return "0" + phone.slice(-10);
  if (phone.startsWith("+98") || phone.startsWith("0098")) return null;
  if (!/^(?:\+|00)?[1-9]\d{7,14}$/.test(phone)) return null;
  // A bare number has no Iranian prefix. Keep it distinct from an explicit +98.
  if (phone.startsWith("98")) return phone;
  return "+" + phone.replace(/^(?:\+|00)/, "");
}

export const isInternational = (mobile: string) => !/^09\d{9}$/.test(mobile);

/** Preserve the original Iranian shorthand in the privileged configuration only. */
export function adminMobile(input: string) {
  const digits = input.replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d]/g, "");
  const local = digits.replace(/^(0098|98)/, "0").replace(/^9/, "09");
  return /^09\d{9}$/.test(local) ? local : null;
}
