import assert from "node:assert/strict";
import { test } from "node:test";
import { createPharmacySession, mountPharmacyTab, resetPharmacySession } from "./pharmacy-session.ts";

test("initial workspace mounts only the selected tab", () => {
  assert.deepEqual(createPharmacySession("search"), { revision: 0, mounted: ["search"] });
  assert.deepEqual(createPharmacySession("supplements"), { revision: 0, mounted: ["supplements"] });
});

test("visiting a tab mounts it exactly once, keeping earlier tabs and their revision", () => {
  const first = createPharmacySession("interactions");
  const second = mountPharmacyTab(first, "supplements");
  const third = mountPharmacyTab(second, "dose");
  assert.deepEqual(first.mounted, ["interactions"]);
  assert.deepEqual(third, { revision: 0, mounted: ["interactions", "supplements", "dose"] });
  assert.strictEqual(mountPharmacyTab(third, "interactions"), third);
});

test("reset discards previously mounted tabs and gives the active tab a fresh instance", () => {
  const first = mountPharmacyTab(createPharmacySession("search"), "interactions");
  const reset = resetPharmacySession(first, "interactions");
  assert.deepEqual(reset, { revision: 1, mounted: ["interactions"] });
  const revisited = mountPharmacyTab(reset, "search");
  assert.deepEqual(revisited, { revision: 1, mounted: ["interactions", "search"] });
  assert.deepEqual(resetPharmacySession(revisited, "search"), { revision: 2, mounted: ["search"] });
});
