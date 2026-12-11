/**
 * Renders the standalone preview to PNG keyframes and one seamless MP4 loop.
 * Usage: node preview/capture.mjs [--stills]
 */
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const previewDir = resolve(root, "preview");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
  const file = join(previewDir, rel);
  if (!file.startsWith(previewDir) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(8765, "127.0.0.1", resolve));
const outDir = "/opt/cursor/artifacts";
const framesDir = "/tmp/benzene-frames";
const W = 1080;
const H = 1080;
const FPS = 30;
const LOOP = 9;

mkdirSync(outDir, { recursive: true });
mkdirSync(framesDir, { recursive: true });

const chrome = spawn(
  "google-chrome",
  [
    "--headless=new",
    "--disable-gpu",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    `--window-size=${W},${H}`,
    "--remote-debugging-port=9222",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function browserVersion() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9222/json/version");
      if (res.ok) return res.json();
    } catch {
      /* chrome still booting */
    }
    await sleep(150);
  }
  throw new Error("Chrome DevTools did not come up");
}

async function main() {
  const version = await browserVersion();
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", () => reject(new Error("devtools socket failed")), { once: true });
  });

  let seq = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (!msg.id || !pending.has(msg.id)) return;
    const slot = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) slot.reject(new Error(JSON.stringify(msg.error)));
    else slot.resolve(msg.result);
  });

  const send = (method, params = {}, sessionId) => {
    const id = ++seq;
    const payload = sessionId ? { id, sessionId, method, params } : { id, method, params };
    ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  };

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);

  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", {
    width: W,
    height: H,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function goto(query) {
    await call("Page.navigate", { url: `http://127.0.0.1:8765/index.html${query}` });
    for (let i = 0; i < 60; i++) {
      const ready = await call("Runtime.evaluate", {
        expression: "document.documentElement.dataset.ready || ''",
        returnByValue: true,
      });
      const value = ready.result?.value;
      if (value === "1") return;
      if (typeof value === "string" && value.startsWith("error:")) throw new Error(value);
      await sleep(100);
    }
    const err = await call("Runtime.evaluate", {
      expression: "JSON.stringify({ href: location.href, ready: document.documentElement.dataset.ready || null })",
      returnByValue: true,
    });
    throw new Error(`preview did not start (${query}): ${err.result?.value}`);
  }

  async function shot(path) {
    const { data } = await call("Page.captureScreenshot", { format: "png" });
    writeFileSync(path, Buffer.from(data, "base64"));
  }

  const stills = [
    ["?still=0", `${outDir}/benzene-closed.png`],
    ["?still=0.5", `${outDir}/benzene-mid-unfold.png`],
    ["?still=1", `${outDir}/benzene-capsule-revealed.png`],
  ];
  for (const [query, path] of stills) {
    await goto(query);
    await sleep(250);
    await shot(path);
    console.log("wrote", path);
  }

  if (process.argv.includes("--stills")) {
    ws.close();
    console.log("stills only");
    return;
  }

  await goto("?manual=1");
  await sleep(150);
  const n = LOOP * FPS;
  for (let i = 0; i < n; i++) {
    const t = i / FPS;
    const evaled = await call("Runtime.evaluate", {
      expression: `window.__benzene && window.__benzene.render(${t})`,
      returnByValue: true,
    });
    if (evaled.exceptionDetails) throw new Error(JSON.stringify(evaled.exceptionDetails));
    await shot(`${framesDir}/f${String(i).padStart(4, "0")}.png`);
    if (i % 30 === 0) console.log(`frame ${i}/${n}`);
  }

  await new Promise((resolve, reject) => {
    const ff = spawn(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(FPS),
        "-i",
        `${framesDir}/f%04d.png`,
        "-frames:v",
        String(n),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "17",
        "-movflags",
        "+faststart",
        `${outDir}/benzene-capsule-loop.mp4`,
      ],
      { stdio: "inherit" },
    );
    ff.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });

  ws.close();
  console.log("wrote", `${outDir}/benzene-capsule-loop.mp4`);
}

try {
  await main();
} finally {
  server.close();
  chrome.kill("SIGKILL");
}
