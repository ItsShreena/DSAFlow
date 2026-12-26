# DSAFlow — Viva / Interview Q&A

Short, honest answers. "Where to look" points at the code so you can show it.

## The project

**Q: What problem does it solve?**
Students learn algorithms from static text, practise on platforms that either hand out answers or give no feedback, and can't see their own progress. DSAFlow combines *visualize → practice → track* in one Java-focused workflow.

**Q: What's your USP?**
The three parts share one data model: solving a problem updates the Dashboard, topic bars and streak from the same database state. And the AI assistant is told to give *hints before solutions*.

**Q: What is real and what is simulated?** *(expect this one)*
Real: auth, database, per-user progress, all 13 visualizers (they run the real algorithms). Simulated: Java execution (a hash of the code decides the verdict — the UI says so). Demo-mode by default: the AI assistant (a real Claude-backed route exists and activates with a server API key). → `docs/PROJECT_OVERVIEW.md`

**Q: Why not just run the Java for real?**
Running untrusted code needs a sandbox (containers/seccomp, time and memory limits) — separate infrastructure and a real security risk if done carelessly. I chose to be honest about a simulation behind a clean interface rather than ship something unsafe. → `components/code-editor/code-editor-types.ts` (`CodeExecutionService.isSimulated`)

## Architecture

**Q: Describe the architecture.**
React SPA ↔ Express API ↔ PostgreSQL, in a pnpm monorepo. The API contract is written once in OpenAPI and generates the typed client and validators, so the two sides can't drift. → `docs/DIAGRAMS.md`

**Q: Why OpenAPI + code generation?**
One source of truth for request/response shapes; the frontend hooks and Zod schemas are generated (`lib/api-spec` → `lib/api-client-react`, `lib/api-zod`).

**Q: How do the visualizers work?**
Each has a *pure step generator* that turns an input into an ordered list of immutable frames (state + message). The page renders one frame at a time; Play/Next just move an index. That separation is what makes them testable. → `components/visualizer/logic/`

**Q: Why are the visualizer algorithms in separate files from the pages?**
So they can be tested without React or a browser: I compare each against an independent reference implementation (e.g. BFS/DFS against a recursive reference from every start node; N-Queens against brute force).

**Q: How is progress calculated?**
The server stores raw facts (per-problem status/attempts, per-day counts). The frontend derives everything — stats, topic %, streak, weak areas — with pure *selector* functions, so Dashboard, Learn and Progress can't disagree. → `lib/progress-selectors.ts`

## Auth & security

**Q: How does login work? Why not JWT?**
bcrypt-hashed passwords; on login the server creates a random opaque session token, stores it in the `sessions` table, and sets it in an httpOnly `SameSite=Lax` cookie. A JWT would add a signature scheme to get wrong and can't be revoked easily; here deleting the row ends the session — which is how "change password signs out other devices" works.

**Q: What stops one user seeing another's data?**
Every progress query filters by the user id taken from the *session*, never from the request body. Tested with two accounts.

**Q: What security measures did you add?**
Origin checking on state-changing requests (CSRF) and a locked-down production CORS policy; rate limits on sign-up/login/password-change/AI; problem-ID allowlist so a crafted request can't mark a made-up problem solved; the AI route requires login and caps input size; expired sessions are purged; secrets only in env vars. → README "Security notes"

**Q: What are the weaknesses?** *(say them before they ask)*
CSRF protection is an Origin check plus SameSite cookies rather than a per-request token; rate limits are in-memory, per-process; no email verification or reset-by-email; database changes use `drizzle-kit push` rather than versioned migrations.

**Q: How would you stop someone abusing the AI endpoint?**
Already: login required, per-user rate limit, input caps, known-problem check. Next: a daily budget per user and usage logging.

## Engineering decisions & honesty

**Q: What was the hardest bug?**
*Fake progress:* new accounts showed completed topics. Early prototypes had static "progress %" values to make an empty demo look full, and they survived into the real-account version. I found it by testing as a brand-new user, fixed it by **deleting those fields** so the compiler listed every consumer, and added regression tests asserting a new account shows zeros.

**Q: How did you test without a browser?**
Logic tests against reference implementations and brute force, seeded random inputs (reproducible), committed render tests that server-render every page to catch crashes and pin down fixed bugs, and scripted HTTP tests against a real Postgres. I also *mutation-checked* the tests: break the code on purpose, confirm the suite fails.

**Q: How many tests? What don't they cover?**
133 automated tests (pure logic checked against reference implementations, plus render tests that server-render every route) and a `pnpm e2e` real-browser smoke test. Not covered by committed tests: the HTTP API (verified by scripts), other browsers, real devices, and whether layouts look good rather than merely not overflowing. → `docs/QA_CHECKLIST.md`

**Q: Why does a run only count as an "attempt"?**
Because the verdict is simulated, letting it mark problems "solved" would make solved counts meaningless. The student self-reports with "Mark as solved". With a real judge, the verdict is used directly (`isSimulated = false`).

**Q: What would you do with another month?**
Real sandboxed Java execution (Judge0/Piston), a larger problem library, versioned DB migrations, CSRF protection, Redis-backed rate limits, component/E2E tests (Playwright), and deployment.

## Algorithms (be ready to explain any visualizer you show)

**Q: BFS vs DFS?** BFS uses a queue and visits nodes by distance from the start (shortest paths in unweighted graphs); DFS uses a stack and goes deep before backtracking. Both O(V+E).
**Q: Why is a heap's build/insert O(log n)?** The tree is complete, so its height is log₂ n; sift-up/down moves at most that far.
**Q: Binary search precondition?** The array must be sorted; each comparison discards half → O(log n).
**Q: Merge sort complexity and stability?** O(n log n) always, O(n) extra space; stable because ties take the left element.
**Q: What does a trie give you over a hash set?** Prefix queries in O(L) (L = word length), independent of how many words are stored.
**Q: What is backtracking?** Build a solution step by step; when a choice leads to a dead end, undo it and try the next — pruning whole branches (N-Queens).
