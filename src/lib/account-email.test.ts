import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeEmail, maskAccountMobile, insertUniqueEmailUser, chooseRecoveryAccounts, resetEmailAccount, recoveryOrigin } from "./account-email.ts";
import type { PoolClient } from "pg";

const stub = (query: (sql: string, values?: unknown[]) => { rows: unknown[] } | Promise<{ rows: unknown[] }>) => ({ query }) as unknown as PoolClient;

describe("email account recovery", () => {
  it("normalizes case and whitespace without truncation or conflating aliases", () => {
    assert.equal(normalizeEmail("  A.B+tag@EXAMPLE.COM  "), "a.b+tag@example.com");
    assert.equal(normalizeEmail("a".repeat(170) + "@example.com"), null);
    assert.equal(normalizeEmail("hello\r\n@example.com"), null);
  });
  it("uses the canonical reset origin or an explicitly configured HTTPS origin", () => {
    assert.equal(recoveryOrigin("http://example.com"), "https://pharmavault.ir");
    assert.equal(recoveryOrigin("https://user@example.com"), "https://pharmavault.ir");
    assert.equal(recoveryOrigin("https://staging.example.com/"), "https://staging.example.com");
  });
  it("acquires the transaction lock before checking email, including legacy duplicates", async () => {
    const seen: string[] = [];
    const client = stub((sql, args) => {
      seen.push(sql);
      assert.equal(args?.[0], "alice@example.com");
      return { rows: sql.includes("select id from users") ? [{ id: "1" }, { id: "2" }] : [] };
    });
    assert.deepEqual(await insertUniqueEmailUser(client, { email: "ALICE@EXAMPLE.COM", mobile: "09111111111", name: "A", passwordHash: "hash", kind: "individual", org: null }), { error: "takenEmail" });
    assert.match(seen[0], /pg_advisory_xact_lock/);
    assert.match(seen[1], /lower\(btrim\(email\)\)/);
    assert.equal(seen.length, 2);
  });
  it("can show all four eligible legacy accounts only behind the hashed mailbox token", async () => {
    const token = "a".repeat(43);
    const choices = await chooseRecoveryAccounts(stub((sql, args) => {
      assert.match(sql, /token_hash = \$1/);
      assert.doesNotMatch(sql, /limit\s+3/i);
      assert.match(sql, /not u\.blocked/);
      assert.notEqual(args?.[0], token);
      return { rows: [1, 2, 3, 4].map((id) => ({ id: String(id), name: "Member", mobile: "0912345678" + id })) };
    }), token);
    assert.equal(choices.length, 4);
    assert.equal(choices[3].mobile, maskAccountMobile("09123456784"));
    assert.notEqual(choices[3].mobile, "09123456784");
  });
  it("redeems only the selected account, with email, expiry, password-change and blocked checks", async () => {
    const token = "b".repeat(43);
    const seen: string[] = [];
    const result = await resetEmailAccount(stub((sql, args) => {
      seen.push(sql);
      if (sql.includes("update users")) {
        assert.match(sql, /lower\(btrim\(u\.email\)\) = r\.email/);
        assert.match(sql, /r\.expires_at > now\(\)/);
        assert.match(sql, /not u\.blocked/);
        assert.match(sql, /u\.password_changed_at < r\.created_at/);
        assert.equal(args?.[1], "4");
        return { rows: [{ id: "4" }] };
      }
      return { rows: [] };
    }), token, "4", "hash");
    assert.equal(result, "4");
    assert.ok(seen.some((sql) => sql.includes("delete from sessions")));
  });
  it("does not wipe sessions or redeem when an account is not authorized", async () => {
    const seen: string[] = [];
    const result = await resetEmailAccount(stub((sql) => { seen.push(sql); return { rows: [] }; }), "b".repeat(43), "999", "hash");
    assert.equal(result, null);
    assert.equal(seen.length, 1);
  });
});

describe("transactional helper scenarios (synthetic database)", () => {
  it("serializes case-equivalent public/admin inserts and preserves the existing account", async () => {
    const users = new Map<string, string>();
    let tail = Promise.resolve();
    const makeClient = () => {
      let unlock = () => {};
      const client = stub(async (sql, values) => {
        if (sql.includes("pg_advisory_xact_lock")) {
          const prior = tail;
          tail = new Promise<void>((resolve) => { unlock = resolve; });
          await prior;
          return { rows: [] };
        }
        if (sql.includes("select id from users")) {
          const existing = users.get(String(values?.[0]));
          return { rows: existing ? [{ id: existing }] : [] };
        }
        if (sql.includes("insert into users")) {
          const canonical = String(values?.[3]);
          assert.equal(users.has(canonical), false);
          users.set(canonical, "1");
          return { rows: [{ id: "1" }] };
        }
        if (sql.includes("registration_email_codes")) return { rows: [{ ok: true }] };
        throw new Error(sql);
      });
      return { client, release: () => unlock() };
    };
    const create = async (email: string, mobile: string, verificationCode?: string) => {
      const { client, release } = makeClient();
      try {
        return await insertUniqueEmailUser(client, { email, mobile, name: "Member", kind: "individual", org: null, passwordHash: "hash", verificationCode });
      } finally { release(); }
    };
    const results = await Promise.all([create("MAIL@EXAMPLE.COM", "09100000000", "a".repeat(16)), create("mail@example.com", "09100000001")]);
    assert.equal(users.size, 1);
    assert.equal(results.filter((result) => "id" in result).length, 1);
    assert.equal(results.filter((result) => "error" in result && result.error === "takenEmail").length, 1);
  });

  it("requires proof before inserting a public account", async () => {
    const client = stub((sql) => {
      if (sql.includes("insert into users")) assert.fail("must not insert without a code");
      return { rows: [] };
    });
    assert.deepEqual(await insertUniqueEmailUser(client, {
      email: "mail@example.com", mobile: "09100000000", name: "Member", kind: "individual", org: null, passwordHash: "hash",
      verificationCode: "",
    }), { error: "emailCode" });
  });

  it("can reset the fourth account, prevents replay for it and leaves other same-mailbox accounts available", async () => {
    const eligible = new Set(["1", "2", "3", "4"]);
    const token = "z".repeat(43);
    const client = stub((sql, params) => {
      if (sql.includes("select u.id, u.name")) return {
        rows: [...eligible].map((id) => ({ id, name: "Member", mobile: "0912345678" + id })),
      };
      if (sql.includes("update users")) {
        const id = String(params?.[1]);
        return { rows: eligible.delete(id) ? [{ id }] : [] };
      }
      return { rows: [] };
    });
    assert.equal((await chooseRecoveryAccounts(client, token)).length, 4);
    assert.equal(await resetEmailAccount(client, token, "4", "new"), "4");
    assert.equal(await resetEmailAccount(client, token, "4", "new"), null);
    assert.equal(await resetEmailAccount(client, token, "99", "new"), null);
    assert.deepEqual((await chooseRecoveryAccounts(client, token)).map((choice) => choice.id), ["1", "2", "3"]);
    assert.equal(await resetEmailAccount(client, token, "1", "new"), "1");
  });
});

describe("password version protection", () => {
  it("does not replace sessions when the password hash was changed after login verification", async () => {
    const { createVerifiedSession } = await import("./account-session.ts");
    const seen: string[] = [];
    const client = stub((sql) => {
      seen.push(sql);
      if (sql.includes("for update")) return { rows: [{ password_hash: "new-hash", blocked: false, locked: false }] };
      assert.fail("must not delete or insert any session for stale credentials");
    });
    assert.equal(await createVerifiedSession(client, { userId: "4", verifiedHash: "old-hash", tokenHash: "token", ip: null, userAgent: null, gid: null, days: 30 }), "invalid");
    assert.equal(seen.length, 1);
    assert.match(seen[0], /for update/);
  });
  it("permits the current hash under the row lock, clearing failures and replacing sessions", async () => {
    const { createVerifiedSession } = await import("./account-session.ts");
    const seen: string[] = [];
    const client = stub((sql) => {
      seen.push(sql);
      return { rows: sql.includes("for update") ? [{ password_hash: "new-hash", blocked: false, locked: false }] : [] };
    });
    assert.equal(await createVerifiedSession(client, { userId: "4", verifiedHash: "new-hash", tokenHash: "token", ip: null, userAgent: null, gid: null, days: 30 }), "ok");
    assert.match(seen[1], /update users/);
    assert.match(seen[2], /delete from sessions/);
    assert.match(seen[3], /insert into sessions/);
  });
  it("rejects blocked or newly locked users even with the verified hash", async () => {
    const { createVerifiedSession } = await import("./account-session.ts");
    const params = { userId: "4", verifiedHash: "hash", tokenHash: "token", ip: null, userAgent: null, gid: null, days: 30 };
    for (const [blocked, locked, expected] of [[true, false, "blocked"], [false, true, "locked"]] as const) {
      const client = stub((sql) => {
        assert.match(sql, /for update/);
        return { rows: [{ password_hash: "hash", blocked, locked }] };
      });
      assert.equal(await createVerifiedSession(client, params), expected);
    }
  });
  it("does not expose a known address before the public registration code is proven", async () => {
    const client = stub((sql) => {
      if (sql.includes("select id from users")) assert.fail("must validate code before inspecting account existence");
      return { rows: [] };
    });
    assert.deepEqual(await insertUniqueEmailUser(client, {
      email: "existing@example.com", mobile: "09100000000", name: "Member", kind: "individual", org: null, passwordHash: "hash",
      verificationCode: "a".repeat(16),
    }), { error: "emailCode" });
  });
});
