import assert from "node:assert/strict";
import { test } from "node:test";
import { submit, transition, allowedActions } from "../server/domain.ts";
const input = {
  role: "requester",
  provider: "AWS",
  service: "Application workspace",
  region: "Asia Pacific (Singapore)",
  team: "Fictional Studio",
  purpose: "Test a fictional workflow for the demo.",
  environment: "Development",
};
test("valid request starts pending with traceable submission", () => {
  const r = submit(input);
  assert.equal(r.status, "Pending approval");
  assert.equal(r.events[0].actor, "requester");
  assert.equal(r.events.length, 1);
});
test("provider choices cannot be mixed", () => {
  assert.throws(() => submit({ ...input, region: "West Europe" }), /belong to/);
  assert.throws(() => submit({ ...input, provider: "Other" }), /Choose AWS/);
});
test("validates input and role", () => {
  assert.throws(() => submit({ ...input, team: " " }), /Team/);
  assert.throws(() => submit({ ...input, purpose: "short" }), /Business purpose/);
  assert.throws(() => submit({ ...input, role: "reviewer" }), /requester/);
});
test("approval, simulated failure and recovery produce an ordered history", () => {
  let r = submit(input);
  assert.deepEqual(allowedActions(r, "reviewer"), ["approve", "reject"]);
  r = transition(r, { role: "reviewer", action: "approve", note: "Context checked" });
  r = transition(r, { role: "operator", action: "simulateFailure", note: "Fictional quota issue" });
  assert.equal(r.status, "Needs attention");
  r = transition(r, { role: "operator", action: "retry", note: "Mock recovery" });
  assert.equal(r.status, "Ready");
  assert.equal(r.events.length, 4);
  assert.equal(r.events[3].actor, "operator");
});
test("workflow guards reject inappropriate roles and invalid ordering", () => {
  const r = submit(input);
  assert.throws(
    () => transition(r, { role: "requester", action: "approve", note: "bad" }),
    /appropriate/,
  );
  assert.throws(
    () => transition(r, { role: "operator", action: "provision", note: "bad" }),
    /current status/,
  );
  assert.throws(
    () => transition(r, { role: "reviewer", action: "approve", note: " " }),
    /Decision note/,
  );
});
test("rejected request cannot provision", () => {
  const r = transition(submit(input), { role: "reviewer", action: "reject", note: "No approval" });
  assert.equal(r.status, "Rejected");
  assert.deepEqual(allowedActions(r, "operator"), []);
});
