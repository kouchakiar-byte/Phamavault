import { register } from "node:module";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

function resolveSrc(specifier) {
  const base = join(src, specifier);
  for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}.json`, join(base, "index.ts"), base]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return pathToFileURL(candidate).href;
  }
  return pathToFileURL(`${base}.ts`).href;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) return { url: resolveSrc(specifier.slice(2)), shortCircuit: true };
  // Node's native TypeScript runner needs explicit extensions for the
  // extensionless relative imports used by Next's source modules.
  if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(src + "/").href)) {
    const base = fileURLToPath(new URL(specifier, context.parentURL));
    for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
      if (existsSync(candidate) && statSync(candidate).isFile()) return { url: pathToFileURL(candidate).href, shortCircuit: true };
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) return nextLoad(url, { ...context, importAttributes: { type: "json" } });
  return nextLoad(url, context);
}

register("./ai-test-alias.mjs", import.meta.url);
