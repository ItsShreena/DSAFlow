# DSAFlow — Diagrams

All diagrams are [Mermaid](https://mermaid.js.org/), which GitHub and most Markdown
viewers render directly. To put them in a report, paste the code into
<https://mermaid.live> and export PNG/SVG.

## 1. System architecture

```mermaid
flowchart LR
  subgraph Browser["Browser — React SPA (artifacts/dsaflow)"]
    UI["Pages & components"]
    VIZ["13 visualizers<br/>(pure logic modules + SVG/DOM views)"]
    EDITOR["Monaco code editor"]
    JUDGE["CodeExecutionService<br/>(simulated)"]
    AIS["AiAssistantService<br/>(mock or remote)"]
    SEL["Progress selectors<br/>(pure functions)"]
    PREFS[("localStorage<br/>per-user display prefs")]
  end
  subgraph Server["Express API (artifacts/api-server)"]
    MW["attachUser / requireAuth<br/>rate limiting"]
    AUTH["auth-service"]
    PROG["progress-service"]
    AIR["/api/ai/assist<br/>ai-provider-service"]
  end
  DB[("PostgreSQL<br/>users · sessions ·<br/>problem_progress · activity_days")]
  LLM["Anthropic API<br/>(only if AI_PROVIDER_API_KEY set)"]

  UI --> VIZ
  UI --> EDITOR --> JUDGE
  UI --> AIS
  UI --> SEL
  UI -.-> PREFS
  UI -- "fetch /api/*  (cookie)" --> MW
  MW --> AUTH --> DB
  MW --> PROG --> DB
  MW --> AIR -.-> LLM
  AIS -. "if VITE_AI_ASSISTANT_ENDPOINT" .-> AIR
```

## 2. Database (ER diagram)

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "has"
  USERS ||--o{ PROBLEM_PROGRESS : "tracks"
  USERS ||--o{ ACTIVITY_DAYS : "logs"

  USERS {
    uuid id PK
    text name
    text email UK
    text password_hash "bcrypt"
    timestamptz created_at
  }
  SESSIONS {
    text id PK "opaque random token"
    uuid user_id FK "ON DELETE CASCADE"
    timestamptz created_at
    timestamptz expires_at
  }
  PROBLEM_PROGRESS {
    uuid user_id PK,FK
    text problem_id PK "must be in the server allowlist"
    text status "attempted | solved"
    int attempts
    timestamptz first_attempted_at
    timestamptz solved_at
  }
  ACTIVITY_DAYS {
    uuid user_id PK,FK
    date date PK
    int problems_attempted
    int problems_solved
  }
```

## 3. Sign-up, session, and protected requests

```mermaid
sequenceDiagram
  actor U as Student
  participant FE as React app
  participant API as Express API
  participant DB as PostgreSQL

  U->>FE: submit sign-up form
  FE->>API: POST /api/auth/signup (rate-limited)
  API->>DB: INSERT user (bcrypt hash)
  API->>DB: INSERT session (random token)
  API-->>FE: 201 + Set-Cookie dsaflow_sid (httpOnly)
  Note over FE,API: later requests carry the cookie automatically
  FE->>API: GET /api/progress
  API->>DB: session lookup → user id (expiry checked)
  API->>DB: SELECT progress WHERE user_id = session user
  API-->>FE: this user's progress only
  U->>FE: change password
  FE->>API: POST /api/auth/change-password
  API->>DB: verify current, UPDATE hash, DELETE other sessions
  API-->>FE: 204 (this device stays signed in)
```

## 4. Running code and recording progress (simulated judge)

```mermaid
sequenceDiagram
  actor U as Student
  participant FE as Practice page
  participant J as MockCodeExecutionService
  participant API as Express API
  participant DB as PostgreSQL

  U->>FE: click Run
  FE->>J: run(code, testCases)
  J-->>FE: simulated verdict (code is NOT executed)
  FE->>FE: show output + "Simulated" notice
  FE->>API: POST /api/progress/runs {problemId, passed:false}
  API->>DB: upsert attempt, bump today's activity
  Note over FE: a simulated run only counts as an attempt
  U->>FE: click "Mark as solved"
  FE->>API: POST /api/progress/runs {problemId, passed:true}
  API->>DB: status → solved (never downgraded)
  API-->>FE: updated progress
  FE->>FE: Dashboard / Progress / Learn recompute from the same selectors
```

## 5. How every visualizer is built

```mermaid
flowchart LR
  IN["User input<br/>(value, target, array…)"] --> GEN["Pure step generator<br/>components/visualizer/logic/*.ts"]
  GEN --> FR["Ordered list of immutable frames<br/>(state snapshot + plain-English message)"]
  FR --> VIEW["Page renders ONE frame<br/>(SVG or styled cells)"]
  CTRL["Play · Pause · Next · Reset/Restart<br/>shared VisualizerControls"] -- "moves an index" --> VIEW
  FR --> TEST["Unit tests compare against<br/>reference implementations"]
```

## 6. Where the Learn → Visualize → Practice links come from

```mermaid
flowchart TD
  MAP["data/topic-visualizers.ts<br/>(single mapping)"]
  LEARN["Learn topic page"] -->|"visualize this topic"| MAP --> V["/visualize/&lt;name&gt;"]
  LEARN -->|"related problems"| P["/practice/&lt;problem-id&gt;"]
  P -->|"watch the pattern run"| MAP
  V -->|"Back to visualizers"| LAND["/visualize (registry of 13)"]
  TEST2["topic-visualizers.test.ts"] -. "every route must exist in App.tsx" .-> MAP
```
