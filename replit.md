# DSAFlow

DSAFlow is a Java-focused DSA learning platform: students learn a topic,
watch it animate in a purpose-built visualizer (array/binary tree/recursion),
write real Java against a practice problem in an in-browser editor, get
mock judge + AI-assistant feedback, and see the result on a database-backed
progress dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — build + run the API server (reads `PORT`, `DATABASE_URL` from env; this repl's convention is port 5000)
- `pnpm --filter @workspace/dsaflow run dev` — run the frontend dev server (reads `PORT`, `BASE_PATH` from env; proxies `/api/*` to `API_SERVER_PORT`, default 8787)
- `pnpm run typecheck` — full typecheck across all packages (builds `lib/*` first, then typechecks every app)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec after editing `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` (Postgres connection string), `PORT` on both apps, `BASE_PATH` on the frontend
- Optional env: `WEB_ORIGIN`, `NODE_ENV`, `AI_PROVIDER_API_KEY` (backend); `API_SERVER_PORT`, `VITE_AI_ASSISTANT_ENDPOINT` (frontend) — see each app's `.env.example`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, wouter (routing), TanStack Query, Monaco Editor
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec) → `lib/api-client-react` (React Query hooks) + `lib/api-zod`
- Auth: bcrypt password hashes, opaque DB-backed session tokens in httpOnly cookies (no JWT)
- Build: esbuild (API server, CJS bundle), Vite (frontend)

## Where things live

- Full architecture writeup: `README.md` at the repo root
- Interview/viva-ready explanation: `docs/PROJECT_OVERVIEW.md`
- DB schema (source of truth): `lib/db/src/schema/`
- API contract (source of truth): `lib/api-spec/openapi.yaml` — edit this, then run codegen
- Frontend pages: `artifacts/dsaflow/src/pages/` (one file per route)
- Backend routes/services: `artifacts/api-server/src/routes/`, `.../src/services/`
- Design tokens/theme: `artifacts/dsaflow/src/index.css` (CSS custom properties, light+dark)
- Mock services behind real interfaces: `components/code-editor/mock-execution-service.ts`, `components/ai-assistant/mock-ai-assistant-service.ts`

## Architecture decisions

- Session auth is cookie-based (opaque token + DB lookup), not JWT — simpler threat model, no signature scheme, and the session simply stops working the moment its DB row is deleted.
- `CodeExecutionService` and `AiAssistantService` are interfaces with a mock implementation behind them today; swapping in a real Java sandbox or a real LLM later is a one-file change, not a UI rewrite.
- All progress-derivation math (stats, topic %, weak areas, achievements) lives in pure functions in `progress-selectors.ts`, called identically by Dashboard/Progress/Practice — there is exactly one source of truth for these numbers.
- The frontend never talks to Postgres directly and never sees a DB credential; every DB access goes through `services/auth-service.ts` / `services/progress-service.ts` on the API server.
- API request/response types are generated from one OpenAPI spec rather than hand-written twice, so frontend and backend can't silently drift.

## Product

- **Learn**: a 17-topic catalog with lessons and per-topic progress.
- **Visualize**: Array, Binary Tree, and Recursion visualizers with step/play/pause/reset controls, built from a shared "steps → canvas → controls" pattern.
- **Practice**: a real Java code editor (Monaco) against an 8-problem catalog, with mock run/judge feedback and an AI assistant scoped to the open problem.
- **Progress**: authenticated, per-user, database-backed tracking of attempts, solves, difficulty/topic breakdown, activity streaks, and achievements — reflected live on the Dashboard.
- **Auth**: email/password sign up & login; every route except `/login`/`/signup` requires a session.

## User preferences

_None recorded yet — add explicit user instructions here as they come up across sessions._

## Gotchas

- After editing anything in `lib/db`, `lib/api-spec`, `lib/api-zod`, or `lib/api-client-react`, run `pnpm run typecheck` (or `npx tsc --build` at the root) before typechecking an app — those packages use TypeScript project references, so apps typecheck against their *compiled* `dist/*.d.ts`, not the source directly.
- Only `VITE_`-prefixed env vars are auto-loaded from a `.env` file by Vite. `PORT`/`BASE_PATH`/`API_SERVER_PORT` are read via plain `process.env` inside `vite.config.ts` and must be real exported environment variables. The API server has no dotenv loader at all — same rule applies there.
- `PORT` is required (not defaulted) by both apps' entry points and will throw on startup if missing.
- If `pnpm --filter @workspace/api-server run dev` fails with a "Cannot find module .../esbuild-plugin-pino/dist/..." error, it's a pnpm store inconsistency, not a code issue — run `pnpm install --force` from the repo root and try again. Running the server directly via `tsx src/index.ts` (see Run & Operate above) sidesteps the esbuild bundle step entirely and is a reliable fallback.
- The mock AI assistant and mock code judge are deterministic (hash-based), not random — the same submitted code always produces the same verdict, which is intentional for a believable demo.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
