// Shapes of the progress data the server returns (and the selectors consume).
// These mirror the API contract in lib/api-spec; they live here, rather than in
// a store, because progress is owned by the database — the frontend only ever
// holds a fetched snapshot of it.

export type ProblemStatus = 'not-attempted' | 'attempted' | 'solved';

export type ProblemProgressRecord = {
  problemId: string;
  status: ProblemStatus;
  attempts: number;
  /** ISO date string (YYYY-MM-DD) of the first time this problem was run. */
  firstAttemptedAt: string | null;
  /** ISO date string (YYYY-MM-DD) of the first time this problem was solved. */
  solvedAt: string | null;
};

export type ActivityDay = {
  date: string;
  problemsAttempted: number;
  problemsSolved: number;
};

export type ProgressState = {
  problems: Record<string, ProblemProgressRecord>;
  activity: Record<string, ActivityDay>;
};
