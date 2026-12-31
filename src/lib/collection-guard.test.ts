import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { backgroundRead, contentRead, createCollectionGuard } from "./collection-guard.ts";

const visit = (n: number, guest = "visitor") => ({
  path: "/fa/qa/doc-" + n, params: new URLSearchParams(), guest, ip: "192.0.2.1", prefetch: false,
});

describe("temporary collection limits", () => {
  it("keeps actual clicks available after automatic preloads and data throttling", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 500; n++) guard({ ...visit(n), prefetch: true }, n);
    assert.equal(guard(visit(0), 501), 0);
    for (let n = 0; n < 35; n++) {
      guard({ ...visit(0), path: "/api/search", params: new URLSearchParams({ q: String(n) }) }, 600 + n);
    }
    assert.equal(guard(visit(1), 700), 0);
    assert.equal(guard({ ...visit(2), path: "/fa/search" }, 701), 0);
  });
  it("allows fast repeated clicks, including users on one shared connection", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 600; n++) {
      for (let k = 0; k < 6; k++) assert.equal(guard(visit(n % 12, String(k)), n * 100), 0);
    }
  });
  it("allows rapid browsing of many pages without treating that as a scan", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 150; n++) assert.equal(guard(visit(n), n * 400), 0);
  });
  it("recognizes preloads even without internal Next.js headers", () => {
    for (const headers of [
      new Headers({ "next-router-prefetch": "1" }),
      new Headers({ "sec-purpose": "prefetch;prerender" }),
      new Headers({ "sec-fetch-site": "same-origin", "sec-fetch-dest": "empty" }),
    ]) assert.ok(backgroundRead(headers));
    assert.equal(backgroundRead(new Headers({ "sec-fetch-dest": "document" })), false);
  });
  it("limits rapid scans across sections without a site-wide cooldown", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 59; n++) assert.equal(guard(visit(n), n), 0);
    assert.equal(guard({ ...visit(59), path: "/en/pharmacy" }, 59), 5);
    assert.equal(guard(visit(0), 1059), 4);
    assert.equal(guard({ ...visit(0), path: "/api/search" }, 1059), 0);
    assert.equal(guard(visit(0, "colleague"), 1060), 0);
    assert.equal(guard(visit(0), 5059), 0);
  });
  it("still bounds background requests, repeated floods and downloads", () => {
    for (const [prefetch, path, threshold, wait] of [
      [true, "/fa", 600, 5], [false, "/fa", 240, 5], [true, "/api/free-handbooks/a", 180, 300],
    ] as const) {
      const guard = createCollectionGuard();
      for (let n = 1; n <= threshold; n++) {
        assert.equal(guard({ ...visit(0), path, prefetch }, n), n === threshold ? wait : 0);
      }
    }
  });
  it("counts distinct searches, including calls marked prefetch", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 35; n++) {
      const request = { ...visit(0), prefetch: true, path: n % 2 ? "/api/search" : "/api/iran-drugs", params: new URLSearchParams({ q: String(n) }) };
      assert.equal(guard(request, n * 200), n === 34 ? 300 : 0);
    }
  });
  it("allows routine preloading, repeated rendering and spaced navigation", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 70; n++) assert.equal(guard({ ...visit(n), prefetch: true }, n), 0);
    for (let n = 0; n < 40; n++) assert.equal(guard(visit(0), 100 + n), 0);
    for (let n = 0; n < 100; n++) assert.equal(guard(visit(n), 2000 + n * 1500), 0);
  });
  it("limits sustained page harvesting and high aggregate traffic", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 180; n++) assert.equal(guard(visit(n), n * 300), n === 179 ? 5 : 0);
    const shared = createCollectionGuard();
    for (let n = 0; n < 480; n++) assert.equal(shared(visit(n, String(n)), n), n === 479 ? 5 : 0);
  });
  it("covers public content and keeps operational routes independent", () => {
    for (const path of ["/fa", "/en/qa/content", "/api/search", "/api/free-handbooks/a", "/api/suppliers", "/api/iran-drugs", "/api/orange-book"]) {
      assert.ok(contentRead(path, "GET"));
      assert.equal(contentRead(path, "POST"), false);
    }
    for (const path of ["/api/cron/catalog", "/api/pay/callback", "/api/admin/nfi-import", "/fa/admin", "/en/account", "/fa/login", "/api/ai/chat"]) {
      assert.equal(contentRead(path, "GET"), false);
    }
  });
});
