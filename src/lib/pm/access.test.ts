import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { can, projectAccess, sectionMayWrite } from "./access.ts";
import { blankDoc } from "./model.ts";
import { sanitizeProject } from "./validate.ts";

const team = (id: string, active = true) => ({ subscriptionId: id, plan: "team", active });

describe("project access", () => {
  const project = { ownerId: "7", shareSub: "42" };

  it("lets the owner read, write, delete and share", () => {
    const role = projectAccess("7", project, []);
    assert.equal(role, "owner");
    assert.equal(can(role, "read"), true);
    assert.equal(can(role, "write"), true);
    assert.equal(can(role, "delete"), true);
    assert.equal(can(role, "share"), true);
  });

  it("lets an active team member edit a shared project and not delete it", () => {
    const role = projectAccess("8", project, [team("42")]);
    assert.equal(role, "editor");
    assert.equal(can(role, "read"), true);
    assert.equal(can(role, "write"), true);
    assert.equal(can(role, "delete"), false);
    assert.equal(can(role, "share"), false);
  });

  it("hides a project from everyone else", () => {
    assert.equal(projectAccess("8", project, [team("99")]), "none");
    assert.equal(projectAccess("8", project, [team("42", false)]), "none");
    assert.equal(projectAccess("8", project, [{ subscriptionId: "42", plan: "individual", active: true }]), "none");
    assert.equal(projectAccess("8", { ownerId: "7", shareSub: null }, [team("42")]), "none");
    assert.equal(projectAccess("", project, [team("42")]), "none");
    assert.equal(can("none", "read"), false);
  });

  it("opens saving only for an open section, a free day, or the paywall being off", () => {
    assert.equal(sectionMayWrite("open"), true);
    assert.equal(sectionMayWrite("trial"), true);
    assert.equal(sectionMayWrite("free"), true);
    assert.equal(sectionMayWrite("guest"), false);
    assert.equal(sectionMayWrite("signup"), false);
    assert.equal(sectionMayWrite("trialOver"), false);
  });
});

describe("project validation", () => {
  it("drops unknown fields and repairs checklist lengths", () => {
    const doc = sanitizeProject({ name: "  Project A  ", done: [[true]], extra: "no", rag: "nope", rpnMid: 80, rpnHigh: 40 });
    assert.ok(doc);
    assert.equal(doc.name, "Project A");
    assert.equal(doc.rag, "green");
    assert.equal(doc.rpnMid, 50);
    assert.equal(doc.rpnHigh, 100);
    assert.equal(doc.done.length, blankDoc().done.length);
    assert.equal(doc.done[0][0], true);
    assert.equal(doc.done[0].length, blankDoc().done[0].length);
    assert.equal("extra" in doc, false);
  });

  it("rejects a body without a name and clamps risk scores", () => {
    assert.equal(sanitizeProject({ form: "tablet" }), null);
    assert.equal(sanitizeProject("nope"), null);
    const doc = sanitizeProject({ name: "A", risks: [{ id: "1", mode: "Sticking", s: 99, o: 0, d: 2.2 }] });
    assert.equal(doc?.risks[0]?.s, 10);
    assert.equal(doc?.risks[0]?.o, 1);
    assert.equal(doc?.risks[0]?.d, 2);
  });

  it("keeps compatibility notes only inside the matrix", () => {
    const doc = sanitizeProject({
      name: "A",
      apis: ["API"],
      excs: ["Lactose monohydrate"],
      compat: [[9]],
      cnotes: { "0-0": "binary study pending", "4-4": "ignored" },
    });
    assert.deepEqual(doc?.compat, [[3]]);
    assert.deepEqual(doc?.cnotes, { "0-0": "binary study pending" });
  });
});
