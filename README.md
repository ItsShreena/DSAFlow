# DSAFlow

**Learn â†’ Visualize â†’ Practice â†’ Track Progress.**

DSAFlow is a web platform that helps B.Tech / college students build genuine
Data Structures & Algorithms understanding for placements and technical
interviews â€” not by handing over solutions, but by making algorithms
*visible*, giving real (if lightweight) practice feedback, and turning an
AI assistant into a tutor that teaches rather than answers.

---

## Table of contents

- [Overview](#overview)
- [Problem statement](#problem-statement)
- [Solution](#solution)
- [Key features](#key-features)
- [Unique selling point](#unique-selling-point)
- [Target users](#target-users)
- [Tech stack](#tech-stack)
- [System architecture](#system-architecture)
- [Main application modules](#main-application-modules)
- [Visualizer architecture](#visualizer-architecture)
- [Practice workflow](#practice-workflow)
- [AI Assistant architecture](#ai-assistant-architecture)
- [Authentication & database architecture](#authentication--database-architecture)
- [Progress tracking](#progress-tracking)
- [Project folder structure](#project-folder-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running locally](#running-locally)
- [Building the project](#building-the-project)
- [Testing](#testing)
- [Future scope](#future-scope)

---

## Overview

Most DSA prep resources fall into one of two camps: a wall of text explaining
an algorithm, or a raw code editor with no explanation at all. DSAFlow sits
in between â€” every topic pairs a short lesson with an **interactive
visualizer** that animates the algorithm step by step, and every practice
problem pairs a **real Java code editor** with a **guided AI assistant**
that nudges rather than solves.

## Problem statement

Students preparing for placements typically struggle with three things:

1. **Algorithms are taught statically.** Recursion, tree traversals, and
   pointer movement are inherently step-by-step processes, but most
   materials explain them as prose or a single static diagram.
2. **Practice platforms are either too permissive or too opaque.** Copying
   a solution teaches nothing; a black-box judge with no explanation
   teaches almost as little.
3. **Progress is invisible.** Without a per-topic, per-difficulty view of
   what's actually been solved, it's hard to know what to study next.

## Solution

DSAFlow addresses each of these directly:

- **Visualize** â€” dedicated, from-scratch visualizers for arrays, binary
  trees, and recursion, each with play/pause/step controls and a live
  explanation of the current step.
- **Practice, don't copy** â€” a real Java code editor (Monaco) with a mock
  judge that gives per-test-case pass/fail feedback, plus an AI assistant
  that is deliberately instructed to hint before it ever explains a full
  solution.
- **Track, don't guess** â€” every run against a problem updates a
  per-user, database-backed record of attempts, solves, topic coverage,
  streaks, and achievements, all visible on the Dashboard and Progress
  pages.

## Key features

- Java-focused **Practice arena** with a real problem catalog (statement,
  examples, constraints, hints, starter code, test cases)
- Reusable **CodeEditor** component (Monaco): syntax highlighting, line
  numbers, a lightweight bracket-based formatter, copy, reset, and a mock
  run/judge flow
- **AI DSA Assistant** with eight guided actions (Explain Problem, Give
  Hint, Explain Approach, Find Bug, Explain My Code, Time Complexity,
  Space Complexity, Better Approach) plus free-form chat, all scoped to
  the problem currently open
- **Array Visualizer** â€” access, search, insert, delete, update, with
  step controls and playback
- **Binary Tree Visualizer** â€” insert, search, delete, four traversals,
  step-by-step animation
- **Recursion Visualizer** â€” factorial, sum, Fibonacci, reverse string,
  with a live call stack and a branching recursion tree
- **Authentication** â€” email/password sign up & login, hashed passwords,
  database-backed sessions in httpOnly cookies
- **Progress tracking** â€” attempted/solved counts, per-difficulty
  breakdown, per-topic progress, activity/streaks, weak-area detection,
  and simple achievements, all persisted per user in Postgres
- **Dashboard** wired to that same real progress data (not separate mock
  numbers)

## Unique selling point

DSAFlow's USP is the combination of **visualization + guided AI + real
progress tracking in one coherent workflow**, built specifically around
**Java**, the language most Indian college placement drives are conducted
in â€” rather than being a generic multi-language judge or a static
"algorithm explainer" video series. The AI Assistant in particular is
explicitly designed to teach: every prompt used to build its response
logic prioritizes hints and explanations over full solutions.

## Target users

- B.Tech / college students preparing for placement interviews
- Anyone learning DSA in Java for the first time who wants to *see* an
  algorithm run, not just read about it
- Students who want practice feedback and a study nudge (streaks, weak
  areas) without a heavyweight LMS

## Tech stack

| Layer | Technology |
|---|---|
| Frontend framework | React 19 + TypeScript, Vite |
| Routing | wouter |
| Data fetching / cache | TanStack Query (React Query) |
| Code editor | Monaco Editor (`@monaco-editor/react`) |
| Styling | Hand-written CSS design system (custom properties, dark mode), Tailwind utilities in a few shared UI primitives |
| Icons | lucide-react |
| Backend | Node.js + Express 5 |
| Database | PostgreSQL via Drizzle ORM |
| Auth | Custom email/password auth â€” bcrypt password hashing, opaque DB-backed session tokens in httpOnly cookies |
| API contract | OpenAPI spec â†’ `orval` codegen â†’ typed React Query hooks + Zod schemas |
| Monorepo tooling | pnpm workspaces, TypeScript project references |
| Logging | pino / pino-http |

## System architecture

DSAFlow is a pnpm-workspace monorepo with two independently-run
applications and several shared packages:

```
Browser (React SPA, artifacts/dsaflow)
        â”‚  fetch("/api/...", { credentials: "include" })
        â–¼
Express API server (artifacts/api-server)
        â”‚  Drizzle ORM
        â–¼
PostgreSQL (users, sessions, problem_progress, activity_days)
```

- In **development**, the Vite dev server proxies `/api/*` to the locally
  running Express server (see `API_SERVER_PORT` below).
- In **production** (configure your hosting platform or reverse proxy
  router), `/api/*` is routed to the API server and everything else to the
  static frontend build, so the frontend can always call relative
  `/api/...` URLs without knowing the API server's actual address.
- Session auth is **cookie-based**, not token-based: the frontend's shared
  fetch wrapper (`lib/api-client-react/src/custom-fetch.ts`) sends
  `credentials: "include"` on every request, and the API server reads a
  session id from an httpOnly cookie â€” no token is ever stored in
  `localStorage` or JavaScript-accessible state.

## Main application modules

| Module | Where |
|---|---|
| Dashboard | `artifacts/dsaflow/src/pages/dashboard.tsx` |
| Learn (topic catalog + lessons) | `.../pages/learn.tsx`, `.../pages/topic.tsx`, `.../components/topic-page.tsx` |
| Practice (problem list + detail) | `.../pages/practice.tsx`, `.../pages/problem-detail.tsx` |
| Code Editor | `.../components/code-editor/` |
| AI Assistant | `.../components/ai-assistant/` |
| Visualizers | `.../pages/array-visualizer.tsx`, `.../pages/binary-tree-visualizer.tsx`, `.../pages/recursion-visualizer.tsx`, plus shared pieces in `.../components/visualizer/` |
| Progress | `.../pages/progress.tsx`, `.../lib/progress-selectors.ts` |
| Profile | `.../pages/profile.tsx` |
| Auth (frontend) | `.../lib/auth-context.tsx`, `.../pages/login.tsx`, `.../pages/signup.tsx` |
| Auth + progress (backend) | `artifacts/api-server/src/services/`, `.../src/routes/` |
| Database schema | `lib/db/src/schema/` |

## Visualizer architecture

Each visualizer follows the same shape, kept intentionally independent so
one visualizer's logic never leans on another's:

1. **Pure step-generation logic** â€” given an input (an array, a set of
   tree values, a recursion example's argument), a function builds an
   ordered list of immutable "frames"/"steps" describing exactly what
   changed and why, with no UI code involved.
2. **A canvas component** that renders one frame (SVG for the tree and
   recursion visualizers; styled divs for the array visualizer).
3. **Shared playback controls** (`components/visualizer/visualizer-controls.tsx`)
   â€” Play, Pause, Next, Reset â€” driving an index into the frame list.
4. **An explanation panel** that echoes the current frame's plain-English
   message.

This is why, for example, the Recursion Visualizer can show both a call
stack and a branching recursion tree from the *same* underlying step data
â€” Fibonacci's two recursive calls per frame just produce a wider tree than
Factorial's single-call chain, with no special-casing needed downstream.

## Practice workflow

1. `practice.tsx` lists the problem catalog (`src/data/mock-data.ts`) with
   a live status pill per problem, sourced from the user's real progress.
2. Opening a problem (`problem-detail.tsx`) loads its full content â€”
   statement, examples, constraints, progressive hints, starter code, and
   test cases â€” from `src/data/problem-details.ts`.
3. The **CodeEditor** holds the student's Java code in memory (per
   session, not persisted â€” see Future scope).
4. **Run** calls a `CodeExecutionService`. Today that's
   `MockCodeExecutionService` (`components/code-editor/mock-execution-service.ts`):
   it does not compile or execute Java. It detects an untouched starter
   stub, otherwise deterministically (not randomly) derives a per-test
   pass/fail from a hash of the submitted code, and returns a rough
   time/space complexity estimate from simple loop/data-structure
   heuristics. The service is defined behind a small interface
   (`CodeExecutionService` in `code-editor-types.ts`) specifically so a
   real sandboxed Java runner can be swapped in later without touching any
   UI component.
5. Whatever the result, `recordProblemRun(problemId, passed)` is sent to
   the backend, which updates that user's `problem_progress` and
   `activity_days` rows.

## AI Assistant architecture

- `components/ai-assistant/ai-assistant-types.ts` defines the
  `AiAssistantService` interface â€” one method, `sendMessage(request)` â€”
  and the eight quick actions.
- `components/ai-assistant/ai-assistant-service-factory.ts` is the single
  place that decides which implementation to use: if
  `VITE_AI_ASSISTANT_ENDPOINT` (a public URL, not a secret) is set, it
  uses `RemoteAiAssistantService`, which POSTs to that endpoint; otherwise
  it falls back to `MockAiAssistantService`.
- `MockAiAssistantService` is template- and heuristic-driven: it builds
  genuinely context-aware responses from the real problem statement,
  hints, and the student's actual code (via light static analysis in
  `java-code-heuristics.ts` â€” stub detection, loop nesting, data
  structures used, bracket balance, missing-return checks) â€” but it is
  explicitly **not** a language model. Every response is written to teach
  incrementally: hints reveal one at a time, and "Find Bug"/"Explain My
  Code" never rewrite the student's solution for them.
- `artifacts/api-server/src/routes/ai-assist.ts` is a real, working
  backend route (`POST /api/ai/assist`) already wired up to receive the
  same request shape â€” it currently responds that no provider is
  configured. Pointing `VITE_AI_ASSISTANT_ENDPOINT` at it (once a provider
  key is added server-side) switches the whole app over to real AI
  responses with **no frontend changes**. The provider key would live
  only in the API server's environment, never in frontend code.

## Authentication & database architecture

- **Passwords** are hashed with bcrypt (12 rounds) â€” plain text is never
  stored, and a dummy-hash comparison on unknown emails keeps login timing
  from revealing whether an account exists.
- **Sessions** are an opaque random token (not a JWT) stored in the
  `sessions` table and set as an httpOnly, `SameSite=Lax` cookie. A
  tampered or forged cookie value simply fails a database lookup â€” no
  cryptographic signature to defeat, because no claims are encoded in the
  cookie itself.
- **Route protection**: every route except `/login` and `/signup` is
  gated by `RequireAuth` in `App.tsx`, which checks the session via
  `GET /auth/me` and redirects to `/login` (preserving the originally
  requested path) if there's no valid session.
- **Database access** is centralized in two service modules â€”
  `services/auth-service.ts` and `services/progress-service.ts` in
  `artifacts/api-server` â€” so route handlers never write raw queries
  inline, and the logic is reusable/testable independent of Express.
- **Schema** (Drizzle, see `lib/db/src/schema/`):

  | Table | Purpose |
  |---|---|
  | `users` | id, name, email (unique), password hash, created_at |
  | `sessions` | id (token), user_id (FK, cascade delete), expires_at |
  | `problem_progress` | per-user, per-problem status/attempts/timestamps |
  | `activity_days` | per-user, per-day attempted/solved counts |

  Every progress query is scoped by the authenticated user's id (taken
  from the session, never from client input), so one user's data cannot
  be read or written by another.

## Progress tracking

- `progress-service.ts` (backend) upserts `problem_progress` and
  `activity_days` inside a transaction whenever a run is recorded, and
  returns the user's full progress state in one shape:
  `{ problems: Record<id, record>, activity: Record<date, day> }`.
- `progress-selectors.ts` (frontend, pure functions) derives everything
  the UI shows from that one shape: dashboard stats, per-topic progress
  (blended with the existing topic-catalog baseline), weak-area detection
  (topics below 40%), a 14-day activity series, and achievement unlock
  state. Dashboard, Progress, and Practice all call the *same* selectors
  on the *same* fetched state, so the numbers can never disagree with each
  other.
- A pre-Prompt-10 localStorage-backed version of this same state shape
  (`lib/progress-store.ts`, `hooks/use-progress.ts`) is still present in
  the codebase, unused by any page, kept only as a reference for how the
  feature worked before the database existed.

## Project folder structure

```
DSAFlow-Learning-Platform/
â”œâ”€â”€ artifacts/
â”‚   â”œâ”€â”€ dsaflow/                 # React + Vite frontend
â”‚   â”‚   â””â”€â”€ src/
â”‚   â”‚       â”œâ”€â”€ pages/           # one file per route
â”‚   â”‚       â”œâ”€â”€ components/
â”‚   â”‚       â”‚   â”œâ”€â”€ ai-assistant/
â”‚   â”‚       â”‚   â”œâ”€â”€ code-editor/
â”‚   â”‚       â”‚   â”œâ”€â”€ visualizer/
â”‚   â”‚       â”‚   â”œâ”€â”€ practice/
â”‚   â”‚       â”‚   â”œâ”€â”€ auth/
â”‚   â”‚       â”‚   â””â”€â”€ ui/          # shared low-level primitives
â”‚   â”‚       â”œâ”€â”€ data/            # mock problem/topic/lesson catalogs
â”‚   â”‚       â”œâ”€â”€ hooks/
â”‚   â”‚       â””â”€â”€ lib/             # auth context, progress selectors/store
â”‚   â””â”€â”€ api-server/              # Express backend
â”‚       â””â”€â”€ src/
â”‚           â”œâ”€â”€ routes/
â”‚           â”œâ”€â”€ services/        # auth-service.ts, progress-service.ts
â”‚           â””â”€â”€ middlewares/
â”œâ”€â”€ lib/
â”‚   â”œâ”€â”€ db/                      # Drizzle schema + client
â”‚   â”œâ”€â”€ api-spec/                # OpenAPI spec (source of truth for the API contract)
â”‚   â”œâ”€â”€ api-zod/                 # generated Zod schemas
â”‚   â””â”€â”€ api-client-react/        # generated React Query hooks + shared fetch wrapper
â”œâ”€â”€ docs/
â”‚   â””â”€â”€ PROJECT_OVERVIEW.md      # interview/viva-ready explanation
â””â”€â”€ scripts/
```

## Getting started

### Prerequisites

- Node.js 24+
- pnpm (`npm install -g pnpm`)
- A PostgreSQL database (local install, Docker, or a hosted instance â€”
  e.g. Neon, Supabase, or another PostgreSQL provider)

### Install

From the repository root:

```bash
pnpm install
```

### Set up the database

```bash
# with DATABASE_URL pointing at your Postgres instance
pnpm --filter @workspace/db run push
```

This creates the `users`, `sessions`, `problem_progress`, and
`activity_days` tables. No seed data is required â€” a fresh account starts
empty (aside from two problems flagged solved in the local demo catalog).

## Environment variables

See `.env.example` in each app directory. **Nothing here is a real
secret** â€” copy the example file and fill in your own local values.

âš ï¸ Only `VITE_`-prefixed variables are automatically read from a `.env`
file (Vite's built-in behavior). `PORT`, `BASE_PATH`, and `API_SERVER_PORT`
are read directly from the shell in `vite.config.ts`, so they must be
actual exported environment variables (or supplied by your host, e.g.
hosting platform environment variables) â€” this backend does not use a dotenv loader either.

**`artifacts/api-server/.env.example`**

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string |
| `PORT` | Yes | Port the API server listens on |
| `WEB_ORIGIN` | No | Comma-separated allowed CORS origins (defaults to reflecting the request's own origin) |
| `NODE_ENV` | No | Set to `production` to enable secure, HTTPS-only cookies |
| `AI_PROVIDER_API_KEY` | No | Real AI provider key for `/api/ai/assist`. Leave unset to keep the mock assistant |

**`artifacts/dsaflow/.env.example`**

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | Yes | Vite dev/preview server port |
| `BASE_PATH` | Yes | Base path the app is served from (`/` for local dev) |
| `API_SERVER_PORT` | No | Local api-server port, used by the dev-time `/api` proxy (default `8787`) |
| `VITE_AI_ASSISTANT_ENDPOINT` | No | Public URL of a real AI backend. Leave unset to keep the mock assistant |

## Running locally

Two processes, run in separate terminals from the repository root. Each
app's own `dev` script is the idiomatic way to run it:

```bash
# Terminal 1 â€” API server (rebuilds + starts; reads PORT, DATABASE_URL from env)
DATABASE_URL="postgresql://user:pass@localhost:5432/dsaflow" PORT=8787 \
  pnpm --filter @workspace/api-server run dev

# Terminal 2 â€” frontend dev server (proxies /api to the server above)
PORT=5173 BASE_PATH=/ API_SERVER_PORT=8787 \
  pnpm --filter @workspace/dsaflow run dev
```

Then open `http://localhost:5173`.

For faster backend iteration without rebuilding on every change, you can
run the API server directly through `tsx` instead of the `dev` script:

```bash
DATABASE_URL="postgresql://user:pass@localhost:5432/dsaflow" PORT=8787 \
  pnpm --filter @workspace/api-server exec tsx src/index.ts
```

## Building the project

Shared libraries use TypeScript project references and must be built
before the apps are typechecked or built:

```bash
pnpm run typecheck    # builds lib/* then typechecks every app
pnpm run build         # typecheck, then builds every app that has a build script
```

To build just the frontend for production:

```bash
cd artifacts/dsaflow
PORT=5173 BASE_PATH=/ pnpm exec vite build
```

## Testing

There is no automated test suite (unit/e2e) in this project yet â€” testing
so far has been manual/scripted verification during development:
`tsc --noEmit` across every package, `vite build` for production-bundle
sanity, and direct HTTP-level testing of the auth and progress endpoints
(signup/login/logout, protected-route 401s, multi-user data isolation,
and persistence across logout/login) against a real Postgres instance.
Adding an automated test suite is listed under Future scope.

## Future scope

- **Real Java code execution** â€” replace `MockCodeExecutionService` with
  an actual sandboxed compiler/runner behind the same
  `CodeExecutionService` interface (no UI changes required)
- **Real AI provider integration** â€” implement the provider call in the
  already-stubbed `POST /api/ai/assist` route and point
  `VITE_AI_ASSISTANT_ENDPOINT` at it
- **More visualizers** â€” sorting algorithms, graph traversal (BFS/DFS),
  dynamic programming tables, backtracking (several already appear as
  "coming soon" entries on the Visualize page)
- **A larger problem library** â€” today's 8-problem catalog is intentionally
  small; the data model (`problem-details.ts`) is designed to scale
  directly
- **More languages** â€” the editor and judge interfaces are Java-first by
  design but not Java-only in their typing (`SupportedLanguage`)
- **Automated tests** â€” unit tests for the visualizer step-generators and
  progress selectors, integration tests for the auth/progress API
- **Advanced analytics** â€” richer trends over time, difficulty-adjusted
  scoring, comparison against peers
- **Personalized learning paths** â€” sequencing topics based on measured
  weak areas rather than a fixed curriculum order
- **Stronger AI tutoring** â€” once a real model is connected, deeper
  Socratic-style follow-up questioning
- **Deployment/scaling** â€” connection pooling tuned for serverless/
  autoscale, CDN-fronted static assets, horizontal scaling of the API
  server
- **Real-time collaborative learning** â€” shared practice rooms, live
  pair-programming on a problem
