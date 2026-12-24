import { problems } from '@/data/mock-data';

// -----------------------------------------------------------------------
// Progress store
//
// This is the one place that owns "did the student attempt/solve this
// problem, and when." It persists to localStorage so progress survives a
// refresh, with no backend involved. Everything else in the Progress
// section (stats, topic bars, weak areas, achievements, activity) is a
// *derived* read of this state — see progress-selectors.ts.
//
// Swapping this for a real database later means replacing `loadState`,
// `persist`, and the mutation functions below with API calls; nothing
// that reads via `getProgressSnapshot`/`useProgress` needs to change,
// since they only ever see a plain `ProgressState` object.
// -----------------------------------------------------------------------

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

const STORAGE_KEY = 'dsaflow.progress.v1';
const STORAGE_VERSION = 1;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** A blank record for a problem the store has never seen before. */
function emptyRecord(problemId: string): ProblemProgressRecord {
  return { problemId, status: 'not-attempted', attempts: 0, firstAttemptedAt: null, solvedAt: null };
}

/**
 * A fresh install has no localStorage entry yet. Rather than starting
 * everyone at zero, seed from the existing mock `problems[].solved` flags
 * so the Practice page's pre-existing "solved" demo data keeps meaning —
 * consistent with treating the current mock data as the source of truth.
 * Seeded solves deliberately do NOT create activity-day entries, so they
 * don't inflate "today's activity" or the current streak.
 */
function buildSeedState(): ProgressState {
  const seedProblems: Record<string, ProblemProgressRecord> = {};
  problems.forEach((problem) => {
    seedProblems[problem.id] = problem.solved
      ? { problemId: problem.id, status: 'solved', attempts: 1, firstAttemptedAt: null, solvedAt: null }
      : emptyRecord(problem.id);
  });
  return { problems: seedProblems, activity: {} };
}

function isValidState(value: unknown): value is ProgressState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ProgressState>;
  return typeof candidate.problems === 'object' && typeof candidate.activity === 'object';
}

function loadState(): ProgressState {
  if (typeof window === 'undefined') return buildSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    const parsed = JSON.parse(raw);
    if (parsed?.version !== STORAGE_VERSION || !isValidState(parsed.state)) return buildSeedState();
    return parsed.state as ProgressState;
  } catch {
    // Corrupt or inaccessible localStorage (privacy mode, quota, bad JSON) — fall back to the seed rather than crash.
    return buildSeedState();
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, state }));
  } catch {
    // Storage unavailable/full — progress still works for the rest of this session, it just won't survive a refresh.
  }
}

let state: ProgressState = loadState();
const listeners = new Set<() => void>();

function setState(next: ProgressState) {
  state = next;
  persist();
  listeners.forEach((listener) => listener());
}

function bumpActivity(current: ProgressState, kind: 'attempt' | 'solve'): ProgressState {
  const key = todayKey();
  const existing = current.activity[key] ?? { date: key, problemsAttempted: 0, problemsSolved: 0 };
  const next: ActivityDay = {
    ...existing,
    problemsAttempted: existing.problemsAttempted + (kind === 'attempt' ? 1 : 0),
    problemsSolved: existing.problemsSolved + (kind === 'solve' ? 1 : 0),
  };
  return { ...current, activity: { ...current.activity, [key]: next } };
}

/** Subscribe to store changes. Returns an unsubscribe function — shape matches React's useSyncExternalStore. */
export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getProgressSnapshot(): ProgressState {
  return state;
}

/**
 * Record the outcome of running code against a problem's test cases.
 * Called from the Practice/problem-detail page after the (mock) judge
 * returns a result. Status only ever moves forward: not-attempted ->
 * attempted -> solved. A later failing run on an already-solved problem
 * does not un-solve it.
 */
export function recordProblemRun(problemId: string, passed: boolean): void {
  const today = todayKey();
  const existing = state.problems[problemId] ?? emptyRecord(problemId);
  const nextStatus: ProblemStatus = passed ? 'solved' : existing.status === 'solved' ? 'solved' : 'attempted';
  const updated: ProblemProgressRecord = {
    ...existing,
    status: nextStatus,
    attempts: existing.attempts + 1,
    firstAttemptedAt: existing.firstAttemptedAt ?? today,
    solvedAt: passed ? existing.solvedAt ?? today : existing.solvedAt,
  };
  let next: ProgressState = { ...state, problems: { ...state.problems, [problemId]: updated } };
  next = bumpActivity(next, 'attempt');
  if (passed) next = bumpActivity(next, 'solve');
  setState(next);
}

export function getProblemStatus(problemId: string): ProblemStatus {
  return state.problems[problemId]?.status ?? 'not-attempted';
}

/** Clears all locally stored progress. Exposed for testing/debugging — not wired to any UI button by default. */
export function resetProgress(): void {
  setState(buildSeedState());
}
