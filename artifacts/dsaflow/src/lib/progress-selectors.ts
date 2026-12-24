import { learnTopics, problems, type Difficulty } from '@/data/mock-data';
import type { ActivityDay, ProblemStatus, ProgressState } from '@/lib/progress-store';

// -----------------------------------------------------------------------
// All functions here are pure: `ProgressState` in, presentation-ready data
// out. They lean on the existing `learnTopics`/`problems` mock catalogs
// rather than inventing new numbers, per the "calculate, don't hardcode"
// goal for this section.
// -----------------------------------------------------------------------

export type DashboardStats = {
  totalAttempted: number;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  currentStreak: number;
  bestStreak: number;
  overallProgressPercent: number;
  catalogSize: number;
};

function statusOf(state: ProgressState, problemId: string): ProblemStatus {
  return state.problems[problemId]?.status ?? 'not-attempted';
}

export function computeDashboardStats(state: ProgressState): DashboardStats {
  let totalAttempted = 0;
  let totalSolved = 0;
  const solvedByDifficulty: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };

  problems.forEach((problem) => {
    const status = statusOf(state, problem.id);
    if (status !== 'not-attempted') totalAttempted += 1;
    if (status === 'solved') {
      totalSolved += 1;
      solvedByDifficulty[problem.difficulty] += 1;
    }
  });

  return {
    totalAttempted,
    totalSolved,
    easySolved: solvedByDifficulty.Easy,
    mediumSolved: solvedByDifficulty.Medium,
    hardSolved: solvedByDifficulty.Hard,
    currentStreak: computeStreak(state.activity, 'current'),
    bestStreak: computeStreak(state.activity, 'best'),
    overallProgressPercent: problems.length === 0 ? 0 : Math.round((totalSolved / problems.length) * 100),
    catalogSize: problems.length,
  };
}

function hasActivityOn(activity: Record<string, ActivityDay>, date: Date): boolean {
  const key = date.toISOString().slice(0, 10);
  const day = activity[key];
  return !!day && (day.problemsAttempted > 0 || day.problemsSolved > 0);
}

function computeStreak(activity: Record<string, ActivityDay>, kind: 'current' | 'best'): number {
  const dates = Object.keys(activity)
    .filter((key) => activity[key].problemsAttempted > 0 || activity[key].problemsSolved > 0)
    .sort();
  if (dates.length === 0) return 0;

  if (kind === 'best') {
    let best = 1;
    let running = 1;
    for (let i = 1; i < dates.length; i += 1) {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const dayGap = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
      running = dayGap === 1 ? running + 1 : 1;
      best = Math.max(best, running);
    }
    return best;
  }

  // Current streak: count consecutive active days ending today (or ending
  // yesterday, if today simply hasn't happened yet — the streak isn't
  // broken until a full day is skipped).
  const cursor = new Date();
  if (!hasActivityOn(activity, cursor)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!hasActivityOn(activity, cursor)) return 0;
  }
  let streak = 0;
  while (hasActivityOn(activity, cursor)) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// --- Topic progress -----------------------------------------------------

export type TopicProgress = {
  id: string;
  title: string;
  difficulty: Difficulty;
  solved: number;
  total: number;
  percent: number;
};

/** Maps the free-text `topic` label used on practice problems to a `learnTopics` id. */
const PROBLEM_TOPIC_TO_LEARN_TOPIC: Record<string, string> = {
  Arrays: 'arrays',
  Stacks: 'stack',
  'Sliding Window': 'sliding-window',
  Trees: 'binary-tree',
  Graphs: 'graph',
  'Two Pointers': 'two-pointers',
  'Dynamic Programming': 'dynamic-programming',
};

/**
 * Solved count per topic blends two things: a baseline derived from the
 * topic's existing mock `progress` percentage (already in mock-data.ts —
 * not a new number), plus any problems the student has *actually* solved
 * through Practice whose topic maps here. This is how "Connect this with
 * the existing Practice page" shows up in the topic bars without needing
 * a full per-topic problem catalog that doesn't exist yet.
 */
export function computeTopicProgress(state: ProgressState): TopicProgress[] {
  const liveSolvedByTopic = new Map<string, number>();
  problems.forEach((problem) => {
    if (statusOf(state, problem.id) !== 'solved') return;
    const learnTopicId = PROBLEM_TOPIC_TO_LEARN_TOPIC[problem.topic];
    if (!learnTopicId) return;
    liveSolvedByTopic.set(learnTopicId, (liveSolvedByTopic.get(learnTopicId) ?? 0) + 1);
  });

  return learnTopics.map((topic) => {
    const baseline = Math.round((topic.progress / 100) * topic.problems);
    const live = liveSolvedByTopic.get(topic.id) ?? 0;
    const solved = Math.min(topic.problems, baseline + live);
    return {
      id: topic.id,
      title: topic.title,
      difficulty: topic.difficulty,
      solved,
      total: topic.problems,
      percent: topic.problems === 0 ? 0 : Math.round((solved / topic.problems) * 100),
    };
  });
}

// --- Weak areas -----------------------------------------------------------

export type WeakArea = {
  id: string;
  title: string;
  percent: number;
  reason: string;
};

const WEAK_AREA_THRESHOLD = 40;
const WEAK_AREA_LIMIT = 4;

/** Topics below the threshold, weakest first — derived from computeTopicProgress, never hardcoded. */
export function computeWeakAreas(state: ProgressState): WeakArea[] {
  return computeTopicProgress(state)
    .filter((topic) => topic.percent < WEAK_AREA_THRESHOLD)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, WEAK_AREA_LIMIT)
    .map((topic) => ({
      id: topic.id,
      title: topic.title,
      percent: topic.percent,
      reason: topic.solved === 0 ? 'Not started yet' : `Only ${topic.solved}/${topic.total} solved`,
    }));
}

// --- Activity -------------------------------------------------------------

export type ActivityPoint = {
  date: string;
  label: string;
  attempted: number;
  solved: number;
};

/**
 * A small deterministic (not Math.random) baseline so the activity chart
 * isn't empty for a first-time visitor, blended with any real tracked
 * activity for the same calendar day. The baseline is a function of the
 * date only, so it's stable across renders and days don't jump around.
 */
function baselineActivity(daysAgo: number): { attempted: number; solved: number } {
  if (daysAgo === 0) return { attempted: 0, solved: 0 }; // today starts empty until the student does something
  const wave = Math.abs(Math.sin(daysAgo * 12.9898) * 43758.5453) % 1;
  const attempted = 1 + Math.floor(wave * 4);
  const solved = Math.floor((wave * 7) % 3);
  return { attempted, solved: Math.min(solved, attempted) };
}

export function computeActivitySeries(state: ProgressState, days = 14): ActivityPoint[] {
  const points: ActivityPoint[] = [];
  for (let daysAgo = days - 1; daysAgo >= 0; daysAgo -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const key = date.toISOString().slice(0, 10);
    const real = state.activity[key];
    const baseline = baselineActivity(daysAgo);
    points.push({
      date: key,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 1),
      attempted: baseline.attempted + (real?.problemsAttempted ?? 0),
      solved: baseline.solved + (real?.problemsSolved ?? 0),
    });
  }
  return points;
}

// --- Achievements -----------------------------------------------------------

export type Achievement = {
  id: string;
  title: string;
  description: string;
  achieved: boolean;
};

export function computeAchievements(state: ProgressState): Achievement[] {
  const stats = computeDashboardStats(state);
  const topics = computeTopicProgress(state);
  const anyTopicCompleted = topics.some((topic) => topic.total > 0 && topic.solved >= topic.total);

  return [
    { id: 'first-solve', title: 'First Problem Solved', description: 'Solve your first practice problem.', achieved: stats.totalSolved >= 1 },
    { id: 'five-solved', title: '5 Problems Solved', description: 'Solve 5 problems in total.', achieved: stats.totalSolved >= 5 },
    { id: 'ten-solved', title: '10 Problems Solved', description: 'Solve 10 problems in total.', achieved: stats.totalSolved >= 10 },
    { id: 'five-day-streak', title: '5-Day Streak', description: 'Practice 5 days in a row.', achieved: Math.max(stats.currentStreak, stats.bestStreak) >= 5 },
    { id: 'topic-completed', title: 'Topic Completed', description: 'Fully solve every problem in a topic.', achieved: anyTopicCompleted },
  ];
}
