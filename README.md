# Quality control workspace

**Aiu Lab · Full stack portfolio demonstration**

A traceability workspace for reviewing requirements, design intent and implementation evidence together. Review a fictional release, mark checks as pass or fail, record evidence and decide whether changes are required or the release can be approved.

[Try the live demo](https://aiu-lab-engineering-demos.ayu-aiulab.chatgpt.site/quality) · [Read the portfolio case study](https://ayushahirahsalem.framer.website/quality-control-workspace) · [Architecture and decisions](docs/architecture.md) · [Verification evidence](docs/verification.md)

The [hosted implementation](https://github.com/ayushrhslm-oss/engineering-demo-lab) reuses this interface and review rules with anonymous, isolated database sessions. The hosted smoke test verifies the release gate, approval locking, evidence export, session separation and reset. No sign in is required.

> This is an independent educational reconstruction. All records, requirements and visual examples are fictional. It does not connect to employer systems, Figma, Confluence, staging environments or internal data. Demo role selection is not authentication.

## Recruiter quick read

| Evidence             | What to inspect                                                                  |
| -------------------- | -------------------------------------------------------------------------------- |
| Product ownership    | Acceptance criteria, evidence review and explicit release decisions              |
| Software engineering | Typed review state, Node HTTP API, local persistence and CSV export              |
| Delivery governance  | Required check gate, review notes, approval lock and activity history            |
| Quality verification | Six passing automated checks covering review rules and persistent HTTP workflows |
| Boundaries           | Independent demonstration; no employer integrations or production authentication |

## What works

- Three fictional review workspaces and release versions
- Requirement, design and implementation evidence displayed side by side
- Required and optional checks, pass or fail assessment, and review notes
- Reviewer and contributor demo roles
- Server enforced release gate and immutable approved check states
- Comments, timestamped activity history, local persistence and CSV evidence export
- Responsive layout and keyboard accessible controls

## Run locally

Requires Node.js 24+ and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open **http://127.0.0.1:4102**. The server listens on loopback only. Changes persist in the ignored `.data/reviews.json` file. To reset the fictional example records, stop the server and remove that single generated file.

## Try a complete review

1. Open Account request journey. Review the existing failed and unreviewed required checks.
2. Compare the three evidence sources, choose a result and add a specific observation. Save the checks.
3. Try approving before the required checks pass to observe the release gate.
4. Mark the required checks as passing after reviewing the example evidence, record a decision note and approve.
5. Export the evidence as CSV and inspect the activity history. Switch to Contributor to add a comment without editing approved evidence.

## System architecture

```mermaid
flowchart LR
    U[React and TypeScript client] --> A[Node HTTP API]
    A --> D[Review rules and release gate]
    D --> S[Local JSON store]
    D --> H[Traceable activity]
    A --> E[CSV export]
```

See [architecture and decisions](docs/architecture.md) for tradeoffs, API routes and what a real enterprise implementation would need.

## Verification

```sh
pnpm check
pnpm build
```

Six automated tests cover evidence requirements, reviewer rules, required check gates, approval locking, comments, CSV formatting and a real HTTP workflow with persisted history. GitHub Actions repeats the checks and build.

## Evidence and ownership

This independent portfolio reconstruction was developed with AI assisted coding (Codex) from the portfolio product brief. Its implementation, regression checks and architectural decisions are publicly available for technical review. The repository documents the actual behaviour and limitations of the demonstration, including what is simulated.

This implementation demonstrates traceability, product ownership through acceptance criteria, typed API contracts, full stack implementation, validation and documented release decisions. It is not the proprietary deployed workspace discussed in the case study. No employer implementation, confidential data or business metrics are included.

## Next iteration

- Server managed authentication and permissions
- Versioned requirements, evidence attachments and durable data storage
- Review assignment, notifications, and integration adapters using explicitly approved test environments
- End to end tests and multi user concurrency handling
