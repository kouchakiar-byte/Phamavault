import { mobileContentBundle } from "@/lib/mobile-content";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Full content bundle: nav, news, calculator definitions and pharmacy checker data. */
export async function GET(request: Request) {
  return mobileJson(request, { ok: true, ...mobileContentBundle() });
}
