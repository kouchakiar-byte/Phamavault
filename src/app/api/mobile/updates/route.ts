import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Self-hosted Expo Updates endpoint (protocol v1).
 * Until a published update is placed in private/mobile-updates/, the server returns 204
 * and the installed app keeps its embedded bundle. See docs/mobile-api.md.
 */
export async function GET(request: Request) {
  const platform = request.headers.get("expo-platform");
  const runtime = request.headers.get("expo-runtime-version");
  if (platform !== "ios" && platform !== "android") {
    return new Response("unsupported platform", { status: 400 });
  }
  const root = join(process.cwd(), "private/mobile-updates", runtime ?? "", platform);
  const manifestPath = join(root, "manifest.json");
  if (!runtime || !existsSync(manifestPath)) {
    return new Response(null, {
      status: 204,
      headers: {
        "expo-protocol-version": "1",
        "expo-sfv-version": "0",
        "cache-control": "private, max-age=0",
      },
    });
  }
  const manifest = readFileSync(manifestPath, "utf8");
  return new Response(manifest, {
    status: 200,
    headers: {
      "content-type": "application/expo+json",
      "expo-protocol-version": "1",
      "expo-sfv-version": "0",
      "cache-control": "private, max-age=0",
    },
  });
}
