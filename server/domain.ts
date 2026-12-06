import { randomUUID } from "node:crypto";
import { ApiError, required } from "./http.ts";
export type Role = "contributor" | "reviewer";
export type CheckState = "Not reviewed" | "Pass" | "Fail";
export type ReviewStatus = "In review" | "Changes requested" | "Approved";
export type Check = {
  id: string;
  title: string;
  required: boolean;
  requirement: string;
  design: string;
  implementation: string;
  state: CheckState;
  finding: string;
};
export type Comment = { id: string; at: string; actor: Role; text: string };
export type ReviewEvent = { id: string; at: string; actor: Role; action: string; note: string };
export type Review = {
  id: string;
  title: string;
  owner: string;
  release: string;
  status: ReviewStatus;
  checks: Check[];
  comments: Comment[];
  events: ReviewEvent[];
};
const event = (actor: Role, action: string, note: string): ReviewEvent => ({
  id: randomUUID(),
  at: new Date().toISOString(),
  actor,
  action,
  note,
});
export function progress(row: Review) {
  return {
    reviewed: row.checks.filter((c) => c.state !== "Not reviewed").length,
    total: row.checks.length,
    passed: row.checks.filter((c) => c.state === "Pass").length,
    requiredOpen: row.checks.filter((c) => c.required && c.state !== "Pass").length,
  };
}
export function updateCheck(row: Review, checkId: string, input: Record<string, unknown>): Review {
  if (input.role !== "reviewer") throw new ApiError(403, "Switch to the reviewer demo role.");
  if (row.status === "Approved") throw new ApiError(409, "An approved review is locked.");
  if (!row.checks.some((c) => c.id === checkId)) throw new ApiError(404, "Check not found.");
  const state = input.state;
  if (state !== "Not reviewed" && state !== "Pass" && state !== "Fail")
    throw new ApiError(400, "Choose a valid check status.");
  const finding = state === "Not reviewed" ? "" : required(input.finding, "Evidence note", 4, 500);
  return {
    ...row,
    status: "In review",
    checks: row.checks.map((c) => (c.id === checkId ? { ...c, state, finding } : c)),
    events: [...row.events, event("reviewer", "Check updated", `${checkId}: ${state}`)],
  };
}
export function addComment(row: Review, input: Record<string, unknown>): Review {
  if (input.role !== "reviewer" && input.role !== "contributor")
    throw new ApiError(403, "Choose a demo role.");
  const text = required(input.text, "Comment", 2, 500);
  return {
    ...row,
    comments: [
      ...row.comments,
      { id: randomUUID(), at: new Date().toISOString(), actor: input.role, text },
    ],
    events: [...row.events, event(input.role, "Comment added", text)],
  };
}
export function decide(row: Review, input: Record<string, unknown>): Review {
  if (input.role !== "reviewer")
    throw new ApiError(403, "Only the reviewer demo role can make a decision.");
  if (row.status === "Approved") throw new ApiError(409, "An approved review is locked.");
  const action = input.action;
  if (action !== "approve" && action !== "requestChanges")
    throw new ApiError(400, "Choose approve or request changes.");
  if (action === "approve" && progress(row).requiredOpen > 0)
    throw new ApiError(409, "Every required check must pass before approval.");
  const note = required(input.note, "Decision note", 4, 500);
  return {
    ...row,
    status: action === "approve" ? "Approved" : "Changes requested",
    events: [
      ...row.events,
      event("reviewer", action === "approve" ? "Approved" : "Changes requested", note),
    ],
  };
}
function check(
  id: string,
  title: string,
  required: boolean,
  requirement: string,
  design: string,
  implementation: string,
  state: CheckState = "Not reviewed",
  finding = "",
): Check {
  return { id, title, required, requirement, design, implementation, state, finding };
}
const entry = (
  id: string,
  title: string,
  owner: string,
  release: string,
  checks: Check[],
): Review => ({
  id,
  title,
  owner,
  release,
  status: "In review",
  checks,
  comments: [],
  events: [
    {
      id: "seed-" + id,
      at: "2026-01-12T09:00:00.000Z",
      actor: "contributor",
      action: "Review created",
      note: "Fictional review record.",
    },
  ],
});
export const seedReviews: Review[] = [
  entry("qc-01", "Account request journey", "Atlas Studio", "v1.4", [
    check(
      "REQ-01",
      "Required input",
      true,
      "A team and business purpose are required.",
      "Fields marked with clear guidance.",
      "The form validates both inputs.",
      "Pass",
      "Required fields prevent incomplete submission.",
    ),
    check(
      "REQ-02",
      "Error state",
      true,
      "An invalid request must explain what to fix.",
      "Inline error below the field.",
      "Generic alert appears at the top.",
      "Fail",
      "Inline guidance is missing in the implementation.",
    ),
    check(
      "REQ-03",
      "Keyboard flow",
      true,
      "Every action can be reached with a keyboard.",
      "Focus order follows the form.",
      "Focus outline is visible on the submit control.",
    ),
    check(
      "REQ-04",
      "Confirmation copy",
      false,
      "Confirm request submission.",
      "Confirmation shows the request reference.",
      "The status view shows a reference.",
    ),
  ]),
  entry("qc-02", "Dashboard filtering", "Orchid Collective", "v2.1", [
    check(
      "REQ-01",
      "Clear empty state",
      true,
      "Show a meaningful empty result.",
      "Empty result provides a reset action.",
      "No results shown when filters exclude all records.",
    ),
    check(
      "REQ-02",
      "Filter reset",
      true,
      "Reset clears all filters.",
      "Reset button is next to active filters.",
      "Button resets selection.",
      "Pass",
      "Filter state resets consistently.",
    ),
    check(
      "REQ-03",
      "Mobile controls",
      true,
      "Filters are reachable on small screens.",
      "Controls stack vertically.",
      "Compact filter controls are present.",
    ),
  ]),
  entry("qc-03", "Service intake confirmation", "Northstar Labs", "v0.8", [
    check(
      "REQ-01",
      "Reference number",
      true,
      "Show a stable request reference.",
      "Confirmation screen shows reference.",
      "Reference is included in confirmation.",
    ),
    check(
      "REQ-02",
      "Status tracking",
      true,
      "Explain the next action.",
      "Status badge and next step are shown.",
      "Submitted state includes next action.",
    ),
    check(
      "REQ-03",
      "Support guidance",
      false,
      "Explain how to request support.",
      "Help link appears under status.",
      "Support section is visible.",
    ),
  ]),
];
const cell = (value: string) =>
  '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value).replaceAll('"', '""') + '"';
export function exportCsv(row: Review): string {
  return [
    [
      "Check",
      "Title",
      "Required",
      "State",
      "Requirement",
      "Design",
      "Implementation",
      "Evidence note",
    ],
    ...row.checks.map((c) => [
      c.id,
      c.title,
      String(c.required),
      c.state,
      c.requirement,
      c.design,
      c.implementation,
      c.finding,
    ]),
  ]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
}
