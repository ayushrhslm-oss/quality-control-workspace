import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.ts";
test("HTTP review lifecycle, approval gate, export and persisted history", async () => {
  const dir = mkdtempSync(join(tmpdir(), "qc-demo-"));
  const file = join(dir, "data.json");
  let server = createApp(file);
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    let address = server.address();
    assert(address && typeof address !== "string");
    let base = "http://127.0.0.1:" + address.port;
    const route = "/api/reviews/qc-01/";
    const send = (path: string, body: unknown, method = "POST") =>
      fetch(base + route + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    assert.equal((await fetch(base + "/api/health")).status, 200);
    assert.equal((await fetch(base + "/api/reviews")).status, 200);
    assert.equal(
      (await send("decision", { role: "reviewer", action: "approve", note: "Premature approval" }))
        .status,
      409,
    );
    assert.equal(
      (
        await send(
          "checks/REQ-02",
          { role: "contributor", state: "Pass", finding: "Wrong role" },
          "PATCH",
        )
      ).status,
      403,
    );
    for (const id of ["REQ-02", "REQ-03"])
      assert.equal(
        (
          await send(
            "checks/" + id,
            { role: "reviewer", state: "Pass", finding: "Verified fictional implementation" },
            "PATCH",
          )
        ).status,
        200,
      );
    assert.equal(
      (await send("comments", { role: "contributor", text: "Review evidence ready" })).status,
      200,
    );
    const approval = await send("decision", {
      role: "reviewer",
      action: "approve",
      note: "Required checks all passed",
    });
    assert.equal(approval.status, 200);
    assert.equal((await approval.json()).status, "Approved");
    const csv = await fetch(base + route + "export");
    assert.match(csv.headers.get("content-type") || "", /text\/csv/);
    assert.match(await csv.text(), /REQ-03/);
    assert.equal(
      (
        await send(
          "checks/REQ-01",
          { role: "reviewer", state: "Fail", finding: "Locked review" },
          "PATCH",
        )
      ).status,
      409,
    );
    await new Promise<void>((resolve) => server.close(() => resolve()));
    server = createApp(file);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    address = server.address();
    assert(address && typeof address !== "string");
    base = "http://127.0.0.1:" + address.port;
    const persisted = await (await fetch(base + "/api/reviews")).json();
    assert.equal(persisted.find((x: { id: string }) => x.id === "qc-01").status, "Approved");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(dir, { recursive: true, force: true });
  }
});
