import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  hashPassword,
  isStoredPassword,
  newPasswordError,
  verifyPassword,
} from "./password.ts";

describe("password policy", () => {
  it("accepts 8 to 256 characters and rejects anything outside that", () => {
    assert.equal(newPasswordError("a".repeat(PASSWORD_MIN_LENGTH - 1)), "short");
    assert.equal(newPasswordError("a".repeat(PASSWORD_MIN_LENGTH)), null);
    assert.equal(newPasswordError("a".repeat(PASSWORD_MAX_LENGTH)), null);
    assert.equal(newPasswordError("a".repeat(PASSWORD_MAX_LENGTH + 1)), "long");
  });

  it("keeps spaces, which sign-up also keeps", () => {
    assert.equal(newPasswordError("        "), null);
  });

  it("states the same maximum in the bilingual error", () => {
    const src = readFileSync(new URL("../content/account.ts", import.meta.url), "utf8");
    assert.match(src, new RegExp(`at most ${PASSWORD_MAX_LENGTH} characters`));
    assert.match(src, new RegExp(`⁦${PASSWORD_MAX_LENGTH}⁩`));
  });
});

describe("scrypt hashes", () => {
  it("round-trips a password and rejects a different one", async () => {
    const stored = await hashPassword("correct-horse");
    assert.equal(isStoredPassword(stored), true);
    assert.equal(await verifyPassword("correct-horse", stored), true);
    assert.equal(await verifyPassword("wrong-horse", stored), false);
  });

  it("uses a fresh salt for each hash", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    assert.notEqual(a, b);
    assert.equal(await verifyPassword("same-password", a), true);
    assert.equal(await verifyPassword("same-password", b), true);
  });

  it("does not throw on an empty, foreign or tampered hash", async () => {
    assert.equal(isStoredPassword(null), false);
    assert.equal(isStoredPassword(""), false);
    assert.equal(isStoredPassword("plaintext"), false);
    assert.equal(await verifyPassword("x", ""), false);
    assert.equal(await verifyPassword("x", "bcrypt$abc$hash"), false);
    const stored = await hashPassword("correct-horse");
    const [scheme, salt, hash] = stored.split("$");
    const flipped = hash!.slice(0, -2) + (hash!.endsWith("A") ? "B" : "A") + "=";
    assert.equal(await verifyPassword("correct-horse", `${scheme}$${salt}$${flipped}`), false);
  });
});
