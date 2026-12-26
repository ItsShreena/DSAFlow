# DSAFlow

[![CI](https://github.com/ItsShreena/DSAFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/ItsShreena/DSAFlow/actions/workflows/ci.yml)

**Learn. Visualize. Practice. Track progress.**

DSAFlow helps students learn data structures and algorithms in Java, for placements and
technical interviews. Each topic has a short lesson, an interactive visualizer that runs the
algorithm one step at a time, and practice problems with a Java editor and an AI assistant
that gives hints rather than full solutions.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Production build](#production-build)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Security](#security)
- [Known limitations](#known-limitations)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Licence](#licence)

## Features

- **Learn.** Topics with lessons, mark-as-complete progress, and links to related visualizers and problems.
- **Visualize.** Thirteen visualizers that run the real algorithms step by step: arrays, stacks,
  queues, linked lists, binary trees, heaps, tries, graph traversal (BFS and DFS), recursion,
  binary search, two pointers, merge sort and backtracking (N-Queens). Every visualizer has Play,
  Next, Previous, Restart and a speed control.
- **Practice.** A Java editor (Monaco) with saved drafts, test cases and hints. Runs are
  simulated; see [Known limitations](#known-limitations).
- **AI assistant.** Eight guided actions plus free-form questions, scoped to the open problem.
  It runs on built-in templates unless an AI provider key is configured.
- **Progress.** Solved problems, streaks, topic progress and a weekly goal, computed from real activity.
- **Accounts.** Sign-up, login, profile, password change, password reset by email, email
  verification and account deletion.

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, wouter, TanStack Query, Monaco editor |
| API | Node.js, Express 5, TypeScript, pino |
| Database | PostgreSQL with Drizzle ORM |
| API contract | OpenAPI, with a generated typed client and validators (Orval) |
| Monorepo | pnpm workspaces, TypeScript project references |
| Testing | `node:test` via `tsx`, Puppeteer for browser tests |
| CI | GitHub Actions, Dependabot |

## Quick start

**You need:** Node.js 22 or newer, pnpm 9 (`npm install -g pnpm@9`), and a PostgreSQL 16
database (local, or hosted such as Neon). The server creates its own tables.

```bash
git clone https://github.com/ItsShreena/DSAFlow.git
cd DSAFlow
pnpm install
```

Run the API server and the web app in two terminals.

**Terminal 1: API server**

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/dsaflow" PORT=8787 \
  pnpm --filter @workspace/api-server run dev
```

**Terminal 2: web app**

```bash
PORT=5173 BASE_PATH=/ API_SERVER_PORT=8787 \
  pnpm --filter @workspace/dsaflow run dev
```

Open <http://localhost:5173> and sign up. No migration step is needed: on first start the API
creates any missing tables and upgrades older databases in place.

> **Troubleshooting `pnpm install`.** If pnpm stops with `ERR_PNPM_IGNORED_BUILDS`, install with
> `pnpm install --ignore-scripts`. This is what CI does. The app builds and runs without the
> skipped install scripts.

## Configuration

Set variables in your shell or your host's settings. The apps don't read `.env` files
themselves. Example files are in each app folder.

### API server (`artifacts/api-server`)

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `PORT` | yes | Port the API listens on |
| `NODE_ENV` | production | Set to `production`. Turns on secure cookies and production security rules. |
| `AUTH_TOKEN_SECRET` | production | Signs password-reset and verification links. At least 16 characters. In development a secret is generated and stored locally. |
| `WEB_ORIGIN` | production | Comma-separated web app addresses allowed to call the API |
| `APP_URL` | optional | Public web app address used in emailed links |
| `RESEND_API_KEY`, `MAIL_FROM` | for email | Send real email through Resend. Without them, email is written to the log instead. |
| `AI_PROVIDER_API_KEY` | optional | Enables the Claude-backed assistant |
| `AI_PROVIDER_MODEL` | optional | Model name. Default `claude-sonnet-4-5`. |
| `TRUST_PROXY` | behind a proxy | Number of proxy hops, so rate limits see real visitor addresses |

### Web app (`artifacts/dsaflow`)

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | yes | Development server port |
| `BASE_PATH` | yes | `/` unless the app is served from a sub-path |
| `API_SERVER_PORT` | development | API port the dev server proxies `/api` to. Default `8787`. |
| `VITE_AI_ASSISTANT_ENDPOINT` | optional | Set to `/api/ai/assist` to use the real assistant |

## Production build

```bash
pnpm run build                                                    # typecheck, then build every package
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/dsaflow run build  # frontend, to artifacts/dsaflow/dist/public
pnpm --filter @workspace/api-server run build                     # API bundle
pnpm --filter @workspace/api-server run start                     # run the built API
```

Serve the frontend from `artifacts/dsaflow/dist/public`, and route `/api/*` to the API server.
Before going live:

- Set `NODE_ENV=production`, `AUTH_TOKEN_SECRET`, `WEB_ORIGIN`, and `TRUST_PROXY` if you're behind a proxy.
- Set `RESEND_API_KEY` and `MAIL_FROM`, or accept that emails won't be sent.
- Serve over HTTPS. Secure cookies require it.

## Testing

```bash
pnpm run typecheck    # every package
pnpm test             # frontend and API test suites
pnpm e2e              # browser smoke test; needs both servers running
```

| Suite | Count | What it covers |
|---|---|---|
| Frontend | 155 | Visualizer algorithms checked against reference implementations, progress and filter logic, and rendering of every route |
| API | 85 | The real app against a real PostgreSQL database: auth, progress, account features, security rules, rate limits, and the AI route with a stubbed provider |
| Browser (`pnpm e2e`) | 108 | Sign-up, every visualizer, the editor, and layout at six screen widths |

The API tests need `DATABASE_URL`. Without it they skip. The browser test needs Chrome or
Chromium, and `CHROME_PATH` can point to it if it isn't found.

CI runs typecheck, both test suites against a PostgreSQL service, a production dependency
audit, and both builds on every push and pull request.

## Project structure

```
artifacts/
  dsaflow/            web app (React, Vite)
    src/pages/        one file per route
    src/components/   UI, editor, visualizers and their pure logic modules
    src/lib/          progress, drafts, lessons, preferences, auth client
  api-server/         API (Express)
    src/routes/       HTTP endpoints, with integration tests
    src/services/     auth, progress, tokens, email, AI
lib/
  db/                 database schema and startup schema setup
  api-spec/           OpenAPI contract, the source of truth for the API
  api-client-react/   typed client generated from the contract
  api-zod/            validators generated from the contract
scripts/e2e/          browser smoke test
docs/                 architecture, security, QA checklist, demo script, viva Q&A, diagrams
.github/              CI workflow and Dependabot configuration
```

## Security

- Passwords are hashed with bcrypt. Sessions are random tokens in HttpOnly, SameSite cookies.
- Cross-site state-changing requests are rejected. Rate limits protect sign-in, sign-up,
  password change, password reset and the AI endpoint.
- Emailed links are signed, expire, and work once.
- CI fails the build on a high or critical vulnerability in shipped dependencies. Production
  dependencies currently have none.

Measures and accepted risks are described in [`docs/SECURITY.md`](docs/SECURITY.md). Please
report vulnerabilities privately, not in a public issue.

## Known limitations

- **Practice runs are simulated.** Student code isn't compiled or executed. Accepted and
  Wrong Answer results are illustrative, and students mark problems solved themselves. Real
  execution needs a sandboxed judge, which isn't included.
- **The AI assistant is a demo by default.** It uses built-in templates until a provider key is set.
- **Rate limits are in memory,** per server process. They don't share state across servers.
- **Drafts and lesson progress live in the browser,** so they don't follow a student to another device.
- **Eight practice problems** are included.
- **Browser tests use headless Chromium only.**

## Documentation

- [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md): architecture and design decisions
- [`docs/SECURITY.md`](docs/SECURITY.md): security measures and dependency status
- [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md): manual checks before a release
- [`docs/DIAGRAMS.md`](docs/DIAGRAMS.md): architecture, database and sequence diagrams
- [`docs/VIVA_QA.md`](docs/VIVA_QA.md) and [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md): for presentations

## Contributing

1. Fork the repository and create a branch.
2. Run `pnpm run typecheck` and `pnpm test` before opening a pull request.
3. Keep changes focused, and add or update tests for behaviour you change.

## Licence

No licence has been chosen yet. Add a `LICENSE` file before accepting outside contributions.
