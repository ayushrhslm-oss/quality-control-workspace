import assert from "node:assert/strict";
import { test } from "node:test";
import {
  seedReviews,
  progress,
  updateCheck,
  addComment,
  decide,
  exportCsv,
} from "../server/domain.ts";
test("release gate counts failed or unreviewed required checks", () => {
  const r = seedReviews[0];
  assert.deepEqual(progress(r), { reviewed: 2, total: 4, passed: 1, requiredOpen: 2 });
  assert.throws(
    () => decide(r, { role: "reviewer", action: "approve", note: "Cannot approve yet" }),
    /required check/,
  );
});
test("check updates require reviewer and evidence", () => {
  const r = seedReviews[0];
  assert.throws(
    () =>
      updateCheck(r, "REQ-02", { role: "contributor", state: "Pass", finding: "Some evidence" }),
    /reviewer/,
  );
  assert.throws(
    () => updateCheck(r, "REQ-02", { role: "reviewer", state: "Pass", finding: " " }),
    /Evidence note/,
  );
  assert.throws(
    () => updateCheck(r, "missing", { role: "reviewer", state: "Pass", finding: "Evidence" }),
    /not found/,
  );
});
test("a review approves only after required checks pass; optional checks may remain open", () => {
  let r = seedReviews[0];
  r = updateCheck(r, "REQ-02", { role: "reviewer", state: "Pass", finding: "Fixed inline state" });
  r = updateCheck(r, "REQ-03", {
    role: "reviewer",
    state: "Pass",
    finding: "Keyboard checks pass",
  });
  assert.equal(progress(r).requiredOpen, 0);
  r = decide(r, { role: "reviewer", action: "approve", note: "Required evidence verified" });
  assert.equal(r.status, "Approved");
  assert.throws(
    () => updateCheck(r, "REQ-01", { role: "reviewer", state: "Fail", finding: "Locked review" }),
    /locked/,
  );
  assert.equal(r.events.length, 4);
});
test("change request and subsequent evidence review are traceable", () => {
  let r = decide(seedReviews[0], {
    role: "reviewer",
    action: "requestChanges",
    note: "Fix validation",
  });
  assert.equal(r.status, "Changes requested");
  r = updateCheck(r, "REQ-02", { role: "reviewer", state: "Pass", finding: "Fixed inline state" });
  assert.equal(r.status, "In review");
  r = addComment(r, { role: "contributor", text: "Retested the interaction." });
  assert.equal(r.comments.length, 1);
  assert.equal(r.events.at(-1)?.actor, "contributor");
});
test("CSV preserves quotes and treats leading formula characters as text", () => {
  const r = updateCheck(seedReviews[0], "REQ-02", {
    role: "reviewer",
    state: "Pass",
    finding: '=Example "text"',
  });
  const csv = exportCsv(r);
  assert.match(csv, /"Evidence note"/);
  assert.match(csv, /"'=Example ""text"""/);
});
