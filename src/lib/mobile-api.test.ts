import assert from "node:assert/strict";
import { test } from "node:test";
import { allowApiOrigin, isAllowedMobileOrigin } from "./mobile-api.ts";

test("cookie requests keep the same-origin check", () => {
  const same = new Request("https://pharmavault.ir/api/ai/chat", {
    method: "POST",
    headers: { host: "pharmavault.ir", origin: "https://pharmavault.ir" },
  });
  const cross = new Request("https://pharmavault.ir/api/ai/chat", {
    method: "POST",
    headers: { host: "pharmavault.ir", origin: "https://evil.example" },
  });
  assert.equal(allowApiOrigin(same), true);
  assert.equal(allowApiOrigin(cross), false);
});

test("a Bearer request is accepted even when Origin is the Expo preview", () => {
  const request = new Request("https://pharmavault.ir/api/ai/chat", {
    method: "POST",
    headers: {
      host: "pharmavault.ir",
      origin: "http://localhost:8081",
      authorization: "Bearer abcdefghijklmnopqrstuvwxyz0123456789_-ABCDE",
    },
  });
  assert.equal(allowApiOrigin(request), true);
});

test("CORS allows the local preview and the public site only", () => {
  assert.equal(isAllowedMobileOrigin("http://localhost:8081"), true);
  assert.equal(isAllowedMobileOrigin("https://pharmavault.ir"), true);
  assert.equal(isAllowedMobileOrigin("https://evil.example"), false);
});
