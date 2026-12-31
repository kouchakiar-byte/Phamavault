import { endRequestSession } from "@/lib/auth";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  await endRequestSession();
  return mobileJson(request, { ok: true });
}
