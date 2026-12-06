import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.ts";
test("HTTP intake, role guards, simulated provisioning and persistence", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cloud-demo-"));
  const file = join(dir, "data.json");
  let server = createApp(file);
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    let address = server.address();
    assert(address && typeof address !== "string");
    let base = "http://127.0.0.1:" + address.port;
    const post = (path: string, body: unknown) =>
      fetch(base + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    assert.equal((await fetch(base + "/api/health")).status, 200);
    assert.equal((await fetch(base + "/api/catalogue")).status, 200);
    const response = await post("/api/requests", {
      role: "requester",
      provider: "Azure",
      service: "Web app workspace",
      region: "Southeast Asia",
      environment: "Test",
      team: "Fictional Lab",
      purpose: "Exercise a fictional cloud intake workflow.",
    });
    assert.equal(response.status, 201);
    const row = await response.json();
    let path = "/api/requests/" + row.id + "/actions";
    assert.equal(
      (await post(path, { role: "operator", action: "provision", note: "Invalid ordering" }))
        .status,
      409,
    );
    assert.equal(
      (await post(path, { role: "requester", action: "approve", note: "Wrong role" })).status,
      403,
    );
    assert.equal(
      (await post(path, { role: "reviewer", action: "approve", note: "Approved for demo" })).status,
      200,
    );
    let result = await post(path, {
      role: "operator",
      action: "provision",
      note: "Simulation only",
    });
    assert.equal((await result.json()).status, "Ready");
    assert.equal(
      (
        await post("/api/requests/absent/actions", {
          role: "reviewer",
          action: "approve",
          note: "no record",
        })
      ).status,
      404,
    );
    await new Promise<void>((resolve) => server.close(() => resolve()));
    server = createApp(file);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    address = server.address();
    assert(address && typeof address !== "string");
    base = "http://127.0.0.1:" + address.port;
    const persisted = await (await fetch(base + "/api/requests")).json();
    assert.equal(persisted.find((x: { id: string }) => x.id === row.id).status, "Ready");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(dir, { recursive: true, force: true });
  }
});
