import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { REPLACE_CHANNEL_SESSION_SQL, createVerifiedSession } from "./account-session.ts";

test("a new login deletes only the same channel and does not match on IP", () => {
  assert.match(REPLACE_CHANNEL_SESSION_SQL, /coalesce\(channel, 'web'\) = \$2/);
  assert.doesNotMatch(REPLACE_CHANNEL_SESSION_SQL, /\bip\b/);
  assert.doesNotMatch(REPLACE_CHANNEL_SESSION_SQL, /delete from sessions where user_id = \$1$/);
});

test("web and mobile session inserts record the channel", async () => {
  const seen: { sql: string; args?: unknown[] }[] = [];
  const client = {
    query: async (sql: string, args?: unknown[]) => {
      seen.push({ sql, args });
      if (sql.includes("from users")) return { rows: [{ password_hash: "hash", blocked: false, locked: false }] };
      return { rows: [] };
    },
  };
  const web = await createVerifiedSession(client as never, {
    userId: "7", verifiedHash: "hash", tokenHash: "t1", ip: "1.1.1.1", userAgent: "web", gid: "g", days: 30, channel: "web",
  });
  const mobile = await createVerifiedSession(client as never, {
    userId: "7", verifiedHash: "hash", tokenHash: "t2", ip: "8.8.8.8", userAgent: "app", gid: null, days: 30, channel: "mobile",
  });
  assert.equal(web, "ok");
  assert.equal(mobile, "ok");
  const deletes = seen.filter((row) => row.sql === REPLACE_CHANNEL_SESSION_SQL);
  assert.deepEqual(deletes.map((row) => row.args), [["7", "web"], ["7", "mobile"]]);
  const inserts = seen.filter((row) => row.sql.includes("insert into sessions"));
  assert.equal(inserts[0]?.args?.[6], "web");
  assert.equal(inserts[1]?.args?.[6], "mobile");
});

test("session lookup is by token hash, not by IP", () => {
  const auth = readFileSync(new URL("./auth.ts", import.meta.url), "utf8");
  assert.match(auth, /where s\.token_hash = \$1 and s\.expires_at > now\(\)/);
  assert.doesNotMatch(auth, /s\.ip =/);
});
