# DSAFlow — Project Overview (Interview / Viva Notes)

A condensed, talk-through version of DSAFlow, written so you can explain
the project confidently in a placement interview or project viva without
re-reading the whole codebase first.

---

## Problem Statement

Students preparing for coding interviews usually have to stitch together
three separate things themselves: a place to *learn* an algorithm, a place
to *see* how it actually behaves step by step, and a place to *practice*
it under something resembling real interview conditions — with feedback
that helps them improve rather than either spoon-feeding the answer or
giving no guidance at all. Most tools cover one of these well and ignore
the other two.

## Proposed Solution

DSAFlow combines all three into a single Java-focused workflow: **Learn →
Visualize → Practice → Track Progress**. A student reads a short topic
lesson, watches the algorithm run step-by-step in a purpose-built
visualizer, then writes real Java code against that problem in an
in-browser editor, gets pass/fail feedback per test case, can ask an AI
assistant for a *hint* rather than a *solution*, and sees the result
reflected immediately in a personal, database-backed progress dashboard.

## Why DSAFlow?

- It's built around **Java** specifically, because that's the language
  most Indian campus placement drives actually test in — not a generic
  multi-language platform.
- The **visualizers are hand-built for this project**, not embedded
  third-party widgets, and share one consistent architecture (pure
  step-generator → canvas → shared playback controls) across three very
  different algorithms.
- The **AI assistant is instructed to teach, not solve** — hints reveal
  progressively, and there's no single action that just hands over full
  working code.
- **Progress is real, not decorative** — it's backed by an actual
  Postgres database, scoped per authenticated user, and the same
  underlying numbers power the Dashboard, the Progress page, and the
  Practice page's status pills, so nothing can show contradictory stats.

## Key Features

- Array, Binary Tree, and Recursion visualizers with step/play/pause/reset
- A Java code editor (Monaco) with formatting, copy, reset, and mock
  run/judge feedback
- An 8-action AI DSA Assistant scoped to the current problem and the
  student's own code
- Authenticated accounts with per-user progress: attempts, solves,
  difficulty breakdown, per-topic coverage, streaks, weak-area detection,
  achievements
- A Dashboard and Progress page both reading the same real data

## Unique Selling Point (USP)

The combination itself is the USP: most student projects in this space
build *either* a visualizer *or* a judge *or* a chatbot. DSAFlow connects
all of them to one shared data model — solving a problem in Practice
immediately moves the needle on the Dashboard, the Progress page's topic
bars, and the weak-areas list, because they're all derived from the same
per-user database state rather than three independent mock datasets.

## Technology Choices (and why)

| Choice | Why |
|---|---|
| **React + TypeScript + Vite** | Fast dev loop, strong typing across a genuinely non-trivial amount of state (visualizer frames, progress data, auth) |
| **Monaco Editor** | The same editor that powers VS Code — real syntax highlighting and line numbers for Java, "for free" |
| **Express + PostgreSQL + Drizzle** | A conventional, explainable backend stack; Drizzle gives type-safe queries without hiding the SQL |
| **Cookie-based sessions, not JWT** | Simpler threat model for this project's scope — an opaque token that means nothing without a database lookup, so there's no signature scheme to get wrong |
| **OpenAPI → codegen (orval)** | The API contract (request/response shapes) is defined once and generates matching TypeScript types and React Query hooks on the frontend, so the two sides can't silently drift apart |
| **Mock services behind real interfaces** (`CodeExecutionService`, `AiAssistantService`) | Lets the whole UI/workflow be built and demoed *today* without a real Java sandbox or a paid LLM API key, while making the eventual swap-in a one-file change, not a rewrite |

## Architecture (one paragraph)

A React SPA talks to an Express API over `fetch` with credentials
included, using relative `/api/...` URLs. The API server validates the
session cookie against a `sessions` table, then reads/writes `users`,
`problem_progress`, and `activity_days` via Drizzle. Two library packages
(`lib/api-spec`, generating into `lib/api-client-react` / `lib/api-zod`)
keep the frontend's understanding of the API in sync with the backend's
actual routes. Everything lives in one pnpm workspace monorepo.

## How Visualizations Work

Every visualizer separates **what happened** from **how it's drawn**. A
pure function walks the algorithm (e.g. binary search insertion, or a
recursive call tree) and produces an ordered list of small, immutable
"frames" — each one a snapshot of state plus a plain-English message. A
canvas component renders exactly one frame at a time; Play/Pause/Next/
Reset just move an index through that list. This is *why* the Recursion
Visualizer can show a call stack and a branching tree from the same data:
Fibonacci's frames simply describe a wider tree than Factorial's, and the
rendering code doesn't need to know the difference.

## How Practice Works

Opening a problem loads its statement, examples, constraints, hints,
Java starter code, and test cases from a small local content module.
Pressing Run sends the student's code to a `CodeExecutionService`. The
current implementation is a **mock**: it doesn't compile Java, but it
does detect an untouched starter stub, deterministically derive
per-test-case pass/fail from the submitted code, and give a rough
complexity estimate from simple pattern heuristics (loop nesting, data
structures used). This keeps the whole practice loop demoable without a
real sandboxed compiler, behind an interface that a real one can drop
into later.

## How Progress Tracking Works

Every run — pass or fail — calls one backend endpoint that upserts a
`problem_progress` row (status moves not-attempted → attempted → solved,
never backwards) and an `activity_days` row for that calendar day, inside
a single transaction. The endpoint returns the user's full progress state
in one shape. A set of pure "selector" functions on the frontend turn that
one shape into everything displayed: solved/attempted counts, per-
difficulty breakdown, per-topic percentages, a 14-day activity chart, a
current/best streak, weak topics (below 40%), and achievement unlock
state. Dashboard, Progress, and Practice all call the *same* selectors, so
their numbers can't disagree.

## How AI Assistant Works

The assistant is built behind one interface —
`sendMessage(request): Promise<{ message }>` — with the current mock
implementation (`MockAiAssistantService`) generating grounded, teaching-
oriented responses from the real problem content (statement, hints,
approach summary) plus lightweight static analysis of the student's
actual code (is it still the placeholder? Does it use loops/recursion/a
HashMap? Are the braces balanced?). Hints reveal one at a time across a
session. A factory function decides at runtime whether to use the mock or
a real backend-proxied model, based on one environment variable — so
connecting a real LLM later is a configuration change, not a rewrite.

## Authentication Flow

Sign up hashes the password with bcrypt and creates a `users` row, then
creates a `sessions` row with a random opaque token and sets it as an
httpOnly cookie. Every subsequent request automatically includes that
cookie; a middleware looks the token up in the `sessions` table (and
checks it hasn't expired) to attach the current user before any route
handler runs. Logging out deletes the session row and clears the cookie.
Every route except `/login` and `/signup` requires a valid session,
enforced both by a frontend route guard (for UX — redirecting to
`/login`) and by the backend (for actual security — every progress
endpoint independently checks the session itself).

## Database Flow

```
users ──< sessions            (one user, many sessions/devices)
users ──< problem_progress    (one row per user per attempted problem)
users ──< activity_days       (one row per user per active day)
```

All three child tables cascade-delete if a user is removed, and every
query in `progress-service.ts` filters by the session's user id — never a
client-supplied id — which is what actually guarantees one user can never
read or write another's data.

## Challenges Faced

- **Keeping three visualizers visually and architecturally consistent**
  without literally sharing code that didn't actually apply to all three
  (a tree isn't an array isn't a call stack) — solved by sharing the
  *pattern* (steps → canvas → controls) rather than forcing a single
  shared component.
- **Building a believable mock judge and a believable mock AI** without
  either feeling obviously fake or over-promising — solved with
  deterministic (not random) heuristics grounded in the real problem data
  and the student's actual code, so behavior is consistent and explicable
  rather than arbitrary.
- **Session-cookie auth across a dev-time split frontend/backend** (two
  different ports locally) — solved with a Vite dev proxy plus
  `credentials: "include"` on every request, so the same code path works
  in local dev and in the single-origin production deployment.
- **Avoiding drift between frontend and backend types** — solved by
  generating the frontend's API types and hooks from one OpenAPI spec
  instead of hand-writing both sides.

## Important Technical Decisions

- **Interfaces before implementations** for anything not yet "real"
  (`CodeExecutionService`, `AiAssistantService`) — this was a deliberate
  choice so the entire product could be demoed end-to-end before a real
  Java sandbox or a paid AI API was ever wired up.
- **Pure, framework-agnostic selector functions** for all progress math,
  so the exact same logic worked against a localStorage prototype early
  on and against the real database later, with the database swap costing
  one hook, not a rewrite of every consuming page.
- **Cookie-based sessions over JWTs**, trading a small amount of
  statelessness for a much simpler, more auditable security model
  appropriate to this project's scale.

## Future Enhancements

- Real sandboxed Java execution behind the existing `CodeExecutionService`
  interface
- Real LLM integration behind the existing `AiAssistantService` interface
  and the already-stubbed backend route
- More visualizers (sorting, BFS/DFS, DP tables, backtracking)
- A larger problem catalog and more programming languages
- Automated unit/integration tests
- Personalized learning paths driven by measured weak areas
- Real-time collaborative practice sessions

---

*For full technical detail (folder structure, environment variables, how
to run the project locally), see the main [README](../README.md).*
