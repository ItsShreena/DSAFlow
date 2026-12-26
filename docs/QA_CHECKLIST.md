# DSAFlow — Manual QA Checklist

Automated tests cover the *logic* and page rendering, and `pnpm e2e` drives a real Chrome
through auth, links, every visualizer, the editor, and an overflow check at six widths
(run it first — it covers most of the sections below mechanically). This checklist is
what's left: whether things look *right*, other browsers, real devices, and the parts
only a person can judge. **Budget: ~25 minutes.**
When something fails, note the page, the exact steps, what you expected, and what
happened (a screenshot of the browser console helps a lot) and send it back.

## 0. Setup

```bash
pnpm install
DATABASE_URL="<your Neon URL>" PORT=8787 pnpm --filter @workspace/api-server run dev      # terminal 1
PORT=5173 BASE_PATH=/ API_SERVER_PORT=8787 pnpm --filter @workspace/dsaflow run dev       # terminal 2
pnpm test        # should report 133 passing
pnpm e2e         # real-browser smoke test (needs both servers running; ~4 min)
```

Open <http://localhost:5173> in a **private window** with DevTools → Console open.
Keep the console visible throughout: any red error is a finding.

## 1. Fresh visitor & account  (the original bug — check carefully)

- [ ] Visiting `/` while logged out redirects to the login page (no data shown)
- [ ] Sign up with a **new** email → lands on the Dashboard
- [ ] Dashboard: solved **0**, attempted **0**, streak **0**, activity chart empty
- [ ] **Learn**: every topic card says "Problems solved 0 / N" — no percentages
- [ ] Learn → open *Arrays*: sidebar says "0 / N", **no** lesson has a check-mark
- [ ] Learn filter **In progress** shows nothing; **Not started** shows everything
- [ ] **Progress** page: zeros, no invented history
- [ ] Refresh the page → still signed in, still zeros
- [ ] Log out → redirected to login; Back button does not reveal data
- [ ] Log in again → works; wrong password shows a readable error (not a crash)

## 2. Learn → Visualize → Practice links

- [ ] Learn → *Arrays*: "Visualize Array" opens `/visualize/array`; chips for Binary Search / Two Pointers / Merge Sort each open the right page
- [ ] A topic with no visualizer (e.g. *Greedy*) says "Browse visualizers" and opens the landing page
- [ ] *Related problems* open the **specific** problem (e.g. `/practice/two-sum`), not the generic list
- [ ] Practice → *Two Sum*: "Watch it run" links (Array, Binary Search) work; *Valid Parentheses* → Stack; *Course Schedule* → Graph
- [ ] Every visualizer's **Back to visualizers** link returns to `/visualize`; browser Back/Forward also behave

## 3. Visualize landing page

- [ ] 13 working destinations, two sections (Data Structures / Algorithms & Patterns), **no** "Coming soon" cards, no dead clicks
- [ ] The Graph and Breadth-First Search cards both open the Graph page (intentional)

## 4. Each visualizer — do ALL of these on each page

For every page: ① run an operation ② press **Play** and let it finish ③ press **Next Step**
manually ④ press Reset/Restart mid-way ⑤ enter bad input (blank, text, huge number) ⑥ check
the console. The "Reset" button restores starting data on some pages and says **Restart**
(rewinds the run) on others — the label should match what it does.

| Page | Specific things to check |
|---|---|
| Array | Insert/delete/update/search all change the picture; delete shows **no** "Element value" box; empty array shows a notice, not an error |
| Stack | Push 9 items → "Stack overflow" after 8; pop an empty stack → "underflow"; TOP tag follows the top |
| Queue | Same limits; FRONT/REAR labels; dequeue removes the **left** element |
| Linked List | Insert head/tail, delete (head, middle, tail, missing), search; HEAD/CURR/TAIL tags move; 8-node limit |
| Binary Search | Target present/absent; L/M/H tags; discarded cells fade; "Generate sorted array" works |
| Two Pointers | Run with 25 (found), 2 (not found); LEFT/RIGHT move toward each other |
| Merge Sort | Run on the default; custom `5, 3, 8, 1` (try with blanks/letters → message); buffer row fills; ends "Sorted in N comparisons" |
| Binary Tree | Insert/search/delete; all 4 traversals animate; badge shows the real node count |
| Heap | Insert a value smaller than the root (sifts all the way up); extract-min repeatedly down to empty; tree and array views agree |
| Trie | Insert `care`, search `car` (found), search `ca` (path exists but not a word), prefix `ca`; ringed nodes mark word ends; "Clear trie" works |
| Graph | BFS from A → ABCDEFG; DFS from A → ABDEFCG; queue/stack strip updates; changing start node resets |
| Recursion | All 4 examples; call stack pushes/pops; Fibonacci draws a branching tree |
| Backtracking | 4×4 solves; **3×3 ends "No solution"**; 6×6 takes ~200 steps (use Play) |

Also check **Play → navigate away mid-animation → come back** (no console errors, no stuck timer).

## 5. Practice

- [ ] Open *Two Sum*: amber **"Simulated judge"** notice is visible under the editor toolbar; the Output panel has a **Simulated** badge
- [ ] Press Run: output appears; while running it says "Simulating a run…" (never "Compiling…")
- [ ] Dashboard/Progress after Run: problem is **attempted**, **not solved**
- [ ] Press **Mark as solved**: status becomes solved; Dashboard/Progress/Learn update; button becomes "Solved" and disables
- [ ] Format / Copy / Reset buttons work; edit code and refresh (code is not persisted — expected)
- [ ] Hints reveal one at a time
- [ ] **AI assistant**: all 8 quick actions answer; free-text works; Esc closes the panel. (Demo mode unless you set an API key.)
- [ ] `/practice/not-a-problem` → "Problem not found" screen with a way back
- [ ] Practice list: search and difficulty filter work

## 6. Profile

- [ ] **Edit name** → save → name updates in the sidebar immediately; blank name shows an error
- [ ] **Change password**: wrong current password → clear error; mismatch → error; success → confirmation. Then log in from a **second browser/profile** first, change the password in the first, and confirm the second is signed out on its next action
- [ ] **Compact problem rows** toggle → Practice list rows get tighter; refresh keeps it
- [ ] **Weekly goal** select changes the "X of N" text and the bar
- [ ] There are no buttons that do nothing

## 7. Failure behavior

- [ ] Stop the API server, then reload: you get a "Couldn't reach DSAFlow" screen with **Try again** (not the login page)
- [ ] Restart the API, press Try again → recovers
- [ ] Open `/this/does/not/exist` → friendly not-found page
- [ ] Sign up 11 times quickly from one browser → the 11th shows a "Too many sign-up attempts" message (rate limit)

## 8. Responsive (DevTools device toolbar)

Test **1440, 1280, 1024, 768, 430, 390 px**. At each width, on Dashboard, Learn, Practice list, a problem page, Visualize, two visualizers (one SVG-based: Graph; one cell-based: Merge Sort), and Profile:

- [ ] No horizontal page scroll (wide visualizers may scroll *inside* their own box)
- [ ] Nothing clipped or overlapping; buttons stay inside cards
- [ ] Sidebar becomes a menu on small screens and works
- [ ] Practice page: the three panels stack sensibly; editor is usable at 390 px
- [ ] Icons are vertically centered with their labels

## 9. Console & network

- [ ] No red errors anywhere above (a `401` on `/api/auth/me` while logged out is expected)
- [ ] No request repeating in a loop (Network tab)
- [ ] First visit to a visualizer loads a small extra chunk (expected — they're lazy-loaded)
