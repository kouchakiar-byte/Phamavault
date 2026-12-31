import { aiCopy } from "@/content/ai";

const noStore = { "Cache-Control": "private, no-store" };

/** CORS for the Expo web preview. Native apps do not use CORS. Credentials stay off: the app sends a Bearer token. */
export function mobileCors(request: Request): HeadersInit {
  const origin = request.headers.get("origin");
  const allow = origin && isAllowedMobileOrigin(origin) ? origin : "";
  return {
    ...noStore,
    ...(allow
      ? {
          "Access-Control-Allow-Origin": allow,
          "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          Vary: "Origin",
        }
      : {}),
  };
}

export function isAllowedMobileOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return true;
    if (url.hostname === "pharmavault.ir" || url.hostname === "www.pharmavault.ir") return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Cookie requests keep the website origin check.
 * A Bearer request is not sent automatically by a browser, so a mismatched Origin is allowed.
 */
export function allowApiOrigin(request: Request): boolean {
  const auth = request.headers.get("authorization") ?? "";
  if (/^Bearer\s+\S+/i.test(auth)) return true;
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function mobileJson(request: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: mobileCors(request) });
}

export function mobileOptions(request: Request) {
  return new Response(null, { status: 204, headers: mobileCors(request) });
}

export const mobileAuthMessage = {
  invalid: { fa: "ورود ناموفق بود. ایمیل یا شماره موبایل و رمز را بررسی کنید.", en: "Sign-in failed. Check the email or mobile number and the password." },
  locked: { fa: "حساب به‌خاطر تلاش‌های ناموفق موقتاً قفل شده است.", en: "The account is temporarily locked after failed attempts." },
  blocked: { fa: "این حساب مسدود است.", en: "This account is blocked." },
  ambiguous: { fa: "چند حساب با این ایمیل وجود دارد. شماره موبایل را وارد کنید.", en: "Several accounts use this email. Enter the mobile number." },
  unavailable: { fa: "سرویس حساب در دسترس نیست.", en: "The account service is unavailable." },
  tooMany: { fa: "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.", en: "Too many requests. Try again later." },
} as const;

export { aiCopy };
