import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contentRead, createCollectionGuard } from "./collection-guard.ts";

const visit = (n: number, guest = "visitor") => ({
  path: "/fa/qa/doc-" + n, params: new URLSearchParams(), guest, ip: "192.0.2.1", prefetch: false,
});

describe("temporary collection limits", () => {
  it("shares a cooldown across sections, releases automatically and isolates ordinary office users", () => {
    const guard = createCollectionGuard();
    for (let n = 0; n < 23; n++) assert.equal(guard(visit(n), n), 0);
    assert.equal(guard(visit(23), 23), 300);
    assert.equal(guard({ ...visit(0), path: "/api/search" }, 1023), 299);
    assert.equal(guard(visit(0, "colleague"), 1024), 0);
    assert.equal(guard(visit(0), 300023), 0);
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
    for (let n = 0; n < 75; n++) assert.equal(guard(visit(n), n * 700), n === 74 ? 300 : 0);
    const shared = createCollectionGuard();
    for (let n = 0; n < 120; n++) assert.equal(shared(visit(n, String(n)), n), n === 119 ? 60 : 0);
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
