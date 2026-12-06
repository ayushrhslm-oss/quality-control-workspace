# Architecture and delivery decisions

## Product problem

When requirements, design specifications and implemented behaviour live apart, quality review becomes a manual comparison process. This workspace makes the three pieces of evidence visible together and records what a reviewer concluded.

## Success criteria

- A reviewer can inspect and update each evidence check.
- A required failure or unreviewed item blocks approval.
- A contributor can discuss evidence but cannot alter its review result.
- Decisions and comments leave a timestamped audit trail.
- An approved check cannot be changed, and evidence can be exported.

## Review model

```mermaid
stateDiagram-v2
    [*] --> InReview
    InReview --> ChangesRequested: request changes
    ChangesRequested --> InReview: update check
    InReview --> Approved: all required checks pass
```

Optional checks do not block approval. A reviewer must write a finding for a pass or failure and a note for a release decision. Approved review evidence is locked; comments remain available.

The demo role is caller selected. This models role dependent workflow behaviour, not authentication or production permission enforcement.

## API contract

| Method | Path                             | Purpose                            |
| ------ | -------------------------------- | ---------------------------------- |
| GET    | /api/health                      | Local health status                |
| GET    | /api/reviews                     | Review queue, evidence and history |
| PATCH  | /api/reviews/:id/checks/:checkId | Update check evidence              |
| POST   | /api/reviews/:id/comments        | Record a comment                   |
| POST   | /api/reviews/:id/decision        | Approve or request changes         |
| GET    | /api/reviews/:id/export          | Download CSV evidence              |

The API validates request data, roles and state. Invalid inputs return 400, disallowed roles 403, missing records 404, and blocked state changes 409. CSV values are quoted and formula like cells are prefixed as text.

## Decisions

1. **Three source evidence model**: a check carries requirement, design and implementation observations. They are fictional text rather than private screenshots or live integration results.
2. **Server side release gate**: client controls explain availability, but the domain module validates whether approval is allowed.
3. **Persistence over transient UI**: local JSON records survive refresh and restart. Writes are atomic within one process.
4. **Traceable review decisions**: action, note, role and time are retained in history, and checks also carry their latest finding.
5. **Portable tooling**: React and TypeScript are bundled with esbuild's WebAssembly distribution.

## Quality and deployment

Domain and HTTP tests cover the workflow and failure conditions. CI runs type checks, tests and build. This repository is the local implementation; the separate [hosted adapter](https://github.com/ayushrhslm-oss/engineering-demo-lab) reuses the rules with isolated, revision-aware database sessions. Inspect the [hosted architecture](https://github.com/ayushrhslm-oss/engineering-demo-lab/blob/main/docs/architecture.md), [live quality workspace](https://aiu-lab-engineering-demos.ayu-aiulab.chatgpt.site/quality) and [delivery evidence](https://aiu-lab-engineering-demos.ayu-aiulab.chatgpt.site/delivery). A real service would additionally require server-managed identity, authorization, evidence storage, integration contracts, audit retention and observability. No proprietary systems or screenshots are needed.
