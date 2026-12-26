// -----------------------------------------------------------------------
// The set of problems a user can actually attempt in the app — i.e. the ones
// that have full content in the frontend's `src/data/problem-details.ts`.
// The progress endpoint rejects anything else, so a hand-crafted request
// can't mark a made-up problem as "solved".
//
// This list is intentionally duplicated here (the API server can't import
// frontend code). `artifacts/dsaflow/src/data/problem-catalog.test.ts`
// fails if the two ever drift apart, so adding a problem means updating
// both — and the test will tell you if you forgot.
// -----------------------------------------------------------------------
export const KNOWN_PROBLEM_IDS: readonly string[] = [
  "two-sum",
  "valid-parentheses",
  "best-time-stock",
  "longest-substring",
  "binary-tree-level",
  "course-schedule",
  "trapping-rain",
  "edit-distance",
];

export function isKnownProblemId(problemId: string): boolean {
  return KNOWN_PROBLEM_IDS.includes(problemId);
}
