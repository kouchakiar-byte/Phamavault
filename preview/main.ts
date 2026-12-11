import { mountBenzeneCapsule, type BenzeneHandle } from "../src/components/benzene-capsule-scene";

declare global {
  interface Window {
    __benzene: BenzeneHandle;
  }
}

const canvas = document.querySelector<HTMLCanvasElement>("#stage");
if (!canvas) throw new Error("missing canvas");

const q = new URLSearchParams(location.search);
const stillParam = q.get("still");
const still = stillParam === null || stillParam === "" ? undefined : Number(stillParam);
const manual = q.get("manual") === "1";
const reduced = q.get("reduced") === "1";

try {
  const handle = mountBenzeneCapsule(canvas, {
    animate: still === undefined && !manual && !reduced,
    still: reduced ? 0 : still,
  });
  window.__benzene = handle;
  document.documentElement.dataset.ready = "1";
} catch (err) {
  document.documentElement.dataset.ready = `error:${err instanceof Error ? err.message : String(err)}`;
}
