import { mobileContentBundle } from "@/lib/mobile-content";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

/** Version stamp for the server-driven app content. The app caches the bundle and falls back to its packaged copy. */
export async function GET(request: Request) {
  const bundle = mobileContentBundle();
  return mobileJson(request, {
    ok: true,
    version: bundle.version,
    revision: bundle.revision,
    resources: ["nav", "news", "calculators", "pharmacy"],
  });
}
