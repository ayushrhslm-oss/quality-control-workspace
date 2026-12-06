import { useEffect, useState, type FormEvent } from "react";
import type { Review, Check, CheckState, Role } from "../server/domain.ts";
const progress = (r: Review) => ({
  reviewed: r.checks.filter((c) => c.state !== "Not reviewed").length,
  total: r.checks.length,
  passed: r.checks.filter((c) => c.state === "Pass").length,
  open: r.checks.filter((c) => c.required && c.state !== "Pass").length,
});
const color = (status: string) =>
  status === "Pass" || status === "Approved"
    ? "success"
    : status === "Fail" || status === "Changes requested"
      ? "danger"
      : "warning";
const time = (at: string) =>
  new Date(at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: "Unable to connect." }));
    throw new Error(data.error || "Request failed.");
  }
  return response.json() as Promise<T>;
}
export default function App() {
  const [rows, setRows] = useState<Review[]>([]),
    [id, setId] = useState(""),
    [checkId, setCheckId] = useState(""),
    [role, setRole] = useState<Role>("reviewer"),
    [state, setState] = useState<CheckState>("Not reviewed"),
    [finding, setFinding] = useState(""),
    [comment, setComment] = useState(""),
    [decision, setDecision] = useState(""),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState(""),
    [busy, setBusy] = useState(false);
  const load = async () => {
    try {
      const r = await api<Review[]>("/api/reviews");
      setRows(r);
      setId((prev) => (r.some((x) => x.id === prev) ? prev : r[0]?.id || ""));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const review = rows.find((r) => r.id === id),
    check = review?.checks.find((c) => c.id === checkId) || review?.checks[0];
  useEffect(() => {
    if (check) {
      setState(check.state);
      setFinding(check.finding);
    }
  }, [check]);
  const chooseReview = (r: Review) => {
    setId(r.id);
    setCheckId(r.checks[0]?.id || "");
    setError("");
    setDecision("");
    setComment("");
  };
  const update = async (path: string, method: string, body: unknown, message: string) => {
    if (!review) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const next = await api<Review>("/api/reviews/" + review.id + "/" + path, method, body);
      setRows((prev) => prev.map((x) => (x.id === next.id ? next : x)));
      setFeedback(message);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const checkSave = async (e: FormEvent) => {
    e.preventDefault();
    if (check)
      await update(
        "checks/" + check.id,
        "PATCH",
        { role, state, finding },
        "Evidence check updated.",
      );
  };
  const sendComment = async (e: FormEvent) => {
    e.preventDefault();
    if (await update("comments", "POST", { role, text: comment }, "Comment added.")) setComment("");
  };
  const makeDecision = async (action: string) => {
    if (
      await update(
        "decision",
        "POST",
        { role, action, note: decision },
        "Review decision recorded.",
      )
    )
      setDecision("");
  };
  const counts = review ? progress(review) : null;
  return (
    <div className="shell">
      <header className="header">
        <a
          href="https://rational-speech-231307.framer.app/quality-control-workspace"
          className="brand"
        >
          <span className="logo">a.</span>
          <span>
            <strong>Aiu Lab</strong>
            <small>Engineering portfolio</small>
          </span>
        </a>
        <div className="head-right">
          <span className="demo-pill">✳ Fictional demo</span>
          <label className="role">
            Demo role{" "}
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role);
                setError("");
              }}
            >
              <option value="reviewer">Reviewer</option>
              <option value="contributor">Contributor</option>
            </select>
          </label>
        </div>
      </header>
      <main className="main">
        <div className="intro">
          <div>
            <div className="eyebrow">02 / QUALITY & DELIVERY</div>
            <h1>
              Quality control workspace<span>.</span>
            </h1>
            <p>
              Connect requirements, design intent and implementation evidence in a single review
              workflow.
            </p>
          </div>
          {review && (
            <a className="secondary" href={"/api/reviews/" + review.id + "/export"}>
              ↓ Export evidence CSV
            </a>
          )}
        </div>
        <div className="notice">
          <strong>Try a review.</strong> Select a check, record the evidence, then approve only when
          all required checks pass. This workspace uses fictional records and does not connect to
          external tools.
        </div>
        {error && (
          <div className="alert danger" role="alert">
            {error}{" "}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}
        {feedback && (
          <div className="alert success" role="status">
            {feedback}{" "}
            <button onClick={() => setFeedback("")} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}
        <div className="stats">
          {[
            [rows.length, "Review workspaces", "#BCA6FF"],
            [counts?.reviewed || 0, "Checks reviewed", "#9DDBFF"],
            [counts?.passed || 0, "Checks passed", "#D6FF54"],
            [counts?.open || 0, "Open required checks", "#FF7496"],
          ].map(([n, label, c]) => (
            <div className="stat" key={label} style={{ background: String(c) }}>
              <span>{label}</span>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        <div className="workspace qc-workspace">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">REVIEW QUEUE</span>
                <h2>Workspaces</h2>
              </div>
              <button className="secondary" onClick={() => void load()}>
                ↻
              </button>
            </div>
            <div className="request-list">
              {rows.map((r) => {
                const p = progress(r);
                return (
                  <button
                    key={r.id}
                    className={"request-row " + (id === r.id ? "selected" : "")}
                    onClick={() => chooseReview(r)}
                  >
                    <div className="row-top">
                      <span className="chip">{r.release}</span>
                      <span className={"status " + color(r.status)}>{r.status}</span>
                    </div>
                    <strong>{r.title}</strong>
                    <div className="muted">{r.owner}</div>
                    <div
                      className="progress"
                      aria-label={p.reviewed + " of " + p.total + " checks reviewed"}
                    >
                      <i style={{ width: (100 * p.reviewed) / p.total + "%" }} />
                    </div>
                    <small>
                      {p.reviewed}/{p.total} checked
                    </small>
                  </button>
                );
              })}
            </div>
          </section>
          <div className="stack">
            {review && counts ? (
              <>
                <section className="panel detail">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">TRACEABILITY · {review.release}</span>
                      <h2>{review.title}</h2>
                    </div>
                    <span className={"status " + color(review.status)}>{review.status}</span>
                  </div>
                  <div className="checks" aria-label="Choose an evidence check">
                    {review.checks.map((c) => (
                      <button
                        className={"check-tab " + (check?.id === c.id ? "selected" : "")}
                        key={c.id}
                        onClick={() => setCheckId(c.id)}
                      >
                        <span>{c.id}</span>
                        <strong>{c.title}</strong>
                        <span className={"status " + color(c.state)}>{c.state}</span>
                        {c.required && <small>Required</small>}
                      </button>
                    ))}
                  </div>
                  {check && (
                    <>
                      <div className="evidence-title">
                        <div>
                          <span className="eyebrow">
                            {check.id} · {check.required ? "REQUIRED" : "OPTIONAL"}
                          </span>
                          <h3>{check.title}</h3>
                        </div>
                        <span className={"status " + color(check.state)}>{check.state}</span>
                      </div>
                      <div className="evidence-grid">
                        {[
                          ["01", "Requirement", "Confluence style requirement", check.requirement],
                          ["02", "Design", "Figma style design specification", check.design],
                          ["03", "Implementation", "Staging observation", check.implementation],
                        ].map(([n, title, label, body]) => (
                          <article key={n} className="evidence">
                            <span className="eyebrow">
                              {n} / {title}
                            </span>
                            <div className="mini-illustration" aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </div>
                            <small>{label}</small>
                            <p>{body}</p>
                          </article>
                        ))}
                      </div>
                      <form className="next" onSubmit={checkSave}>
                        <label className="eyebrow">REVIEW EVIDENCE</label>
                        <div className="form-grid">
                          <label>
                            Check status
                            <select
                              value={state}
                              onChange={(e) => setState(e.target.value as CheckState)}
                              disabled={role !== "reviewer" || review.status === "Approved"}
                            >
                              <option>Not reviewed</option>
                              <option>Pass</option>
                              <option>Fail</option>
                            </select>
                          </label>
                          <label className="full">
                            Evidence note
                            <textarea
                              value={finding}
                              onChange={(e) => setFinding(e.target.value)}
                              required={state !== "Not reviewed"}
                              minLength={4}
                              maxLength={500}
                              placeholder="Record a specific observation or discrepancy"
                              disabled={role !== "reviewer" || review.status === "Approved"}
                            />
                          </label>
                        </div>
                        <div className="form-footer">
                          <small>
                            {role === "contributor"
                              ? "Switch to Reviewer to update a check."
                              : review.status === "Approved"
                                ? "Approved evidence is locked."
                                : "Record findings before making a release decision."}
                          </small>
                          <button
                            className="primary"
                            disabled={busy || role !== "reviewer" || review.status === "Approved"}
                          >
                            Save check ✓
                          </button>
                        </div>
                      </form>
                    </>
                  )}
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">RELEASE GATE</span>
                      <h2>Review decision</h2>
                    </div>
                    <span className={"status " + (counts.open ? "warning" : "success")}>
                      {counts.open ? counts.open + " open required" : "Ready for review"}
                    </span>
                  </div>
                  <p className="muted">
                    Approval requires all required checks to pass. A decision note is recorded in
                    the activity history.
                  </p>
                  <label>
                    Decision note
                    <textarea
                      value={decision}
                      onChange={(e) => setDecision(e.target.value)}
                      maxLength={500}
                      placeholder="Summarise the outcome and next steps"
                      disabled={role !== "reviewer" || review.status === "Approved"}
                    />
                  </label>
                  <div className="action-row">
                    <button
                      className="primary"
                      disabled={
                        busy ||
                        role !== "reviewer" ||
                        review.status === "Approved" ||
                        counts.open > 0 ||
                        decision.trim().length < 4
                      }
                      onClick={() => void makeDecision("approve")}
                    >
                      Approve review ✓
                    </button>
                    <button
                      className="secondary"
                      disabled={
                        busy ||
                        role !== "reviewer" ||
                        review.status === "Approved" ||
                        decision.trim().length < 4
                      }
                      onClick={() => void makeDecision("requestChanges")}
                    >
                      Request changes
                    </button>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">COLLABORATION</span>
                      <h2>Discussion & activity</h2>
                    </div>
                  </div>
                  <form onSubmit={sendComment}>
                    <label>
                      Comment
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        required
                        minLength={2}
                        maxLength={500}
                        placeholder="Add a note for the team"
                      />
                    </label>
                    <div className="form-footer">
                      <small>{review.comments.length} comments</small>
                      <button className="secondary" disabled={busy}>
                        Post comment ↗
                      </button>
                    </div>
                  </form>
                  <ol className="timeline">
                    {[...review.events].reverse().map((e) => (
                      <li key={e.id}>
                        <div>
                          <strong>{e.action}</strong>
                          <span>
                            {e.actor} · {time(e.at)}
                          </span>
                        </div>
                        <p>{e.note}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            ) : (
              <section className="panel">
                <p className="empty">Select a workspace to start reviewing.</p>
              </section>
            )}
          </div>
        </div>
      </main>
      <footer>Aiu Lab ✳ Independent portfolio project · Fictional records only</footer>
    </div>
  );
}
