# DSAFlow — 6-Minute Demo Script

**Before you start:** API + frontend running, a **fresh account** ready (so progress starts at zero),
browser zoom 100%, DevTools closed, one visualizer tab pre-warmed (open it once so its chunk is cached).
Practise it once end-to-end; the whole thing is ~6 minutes.

## The one-sentence pitch (say this first)
> "DSAFlow helps students prepare for coding interviews by letting them **see** each algorithm run step by step,
> **practice** it in a Java editor, and **track** real progress — all in one place."

## Flow

| Time | Do | Say |
|---|---|---|
| 0:00 | Sign up with a new account → Dashboard | "Everything you see is tied to this account in a real database. A new account starts at zero — no fake numbers." *(point at the 0s)* |
| 0:40 | **Learn** → *Arrays* | "Each topic has lessons, and links straight to the visualizers and the practice problems for that topic." Click **Visualize Array**. |
| 1:10 | **Array visualizer**: insert a value, press **Play** | "This runs the actual array operation one step at a time, with an explanation of each step." |
| 1:50 | **Visualize** landing → **Graph** → run **BFS** then **DFS** from A | "There are 13 visualizers. Watch the queue for BFS versus the stack for DFS — that difference is the whole algorithm." |
| 2:50 | **Heap** → insert `2` | "Same idea for a heap: it's shown both as a tree and as the array underneath, and you see the value sift up." |
| 3:30 | **Practice** → *Two Sum* → point at the **Simulated judge** notice | "I want to be upfront: the judge is **simulated** — it doesn't compile the Java, and the interface says so. It's built behind an interface so a real sandbox can be plugged in." |
| 4:00 | Edit code, **Run**, then **Mark as solved** | "Because the verdict isn't real, a run only counts as an attempt. The student marks it solved, and progress updates everywhere." |
| 4:30 | Open the **AI assistant** → *Give Hint* twice | "The assistant gives **hints before solutions**, one at a time. It's in demo mode now; the same interface can call a real language model through the server, with the key never in the browser." |
| 5:10 | **Progress** / **Dashboard** | "Solved count, topic progress and streak all update from the same data." |
| 5:40 | **Profile** → change name | "Real account features: change name and password. Changing the password signs out your other devices." |
| 6:00 | Close | "Next steps would be a real Java sandbox and a larger problem library." |

## If something goes wrong
- **A page errors / is blank:** refresh once. Say "that's a bug I'll note" and move on — don't debug live.
- **Backend down:** the app shows a "Couldn't reach DSAFlow" screen with *Try again* — it's a feature; restart the API and press it.
- **Asked "is the code execution real?":** "No — it's simulated and labelled as such. The architecture has a `CodeExecutionService` interface so a real sandbox such as Judge0 can replace it."
- **Asked "is the AI real?":** "By default it's a built-in demo assistant. There's a real model-backed route that turns on when an API key is configured on the server."

## Don't
- Don't click Run repeatedly hoping for "Accepted" — it's deliberately not real.
- Don't open a topic you haven't tried (e.g. *Greedy* has no visualizer — it falls back to the landing page).
- Don't claim "100% test coverage" — the *logic* and page rendering are tested (133 tests + a real-browser smoke test); clicks, animation timing and layout are verified manually.
