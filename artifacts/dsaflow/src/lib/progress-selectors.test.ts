import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { learnTopics } from '@/data/mock-data';
import {
  computeAchievements, computeActivitySeries, computeDashboardStats, computeSolvedInLastDays, computeTopicProgress, computeWeakAreas,
} from '@/lib/progress-selectors';
import type { ProgressState } from '@/lib/progress-types';

const EMPTY: ProgressState = { problems: {}, activity: {} };
const today = () => new Date().toISOString().slice(0, 10);
const withSolved = (problemId: string): ProgressState => ({
  problems: { [problemId]: { problemId, status: 'solved', attempts: 1, firstAttemptedAt: today(), solvedAt: today() } },
  activity: { [today()]: { date: today(), problemsAttempted: 1, problemsSolved: 1 } },
});

// Regression: a brand-new account used to show invented progress (static "baseline"
// percentages and a pseudo-random activity history) on top of its empty real data.
describe('a brand-new account shows zero everywhere', () => {
  test('dashboard stats', () => {
    const stats = computeDashboardStats(EMPTY);
    assert.equal(stats.totalSolved, 0);
    assert.equal(stats.totalAttempted, 0);
    assert.equal(stats.easySolved + stats.mediumSolved + stats.hardSolved, 0);
    assert.equal(stats.currentStreak, 0);
    assert.equal(stats.bestStreak, 0);
    assert.equal(stats.overallProgressPercent, 0);
  });

  test('every topic is 0 solved / 0%, with its real catalog size as the total', () => {
    const topics = computeTopicProgress(EMPTY);
    assert.equal(topics.length, learnTopics.length);
    for (const topic of topics) {
      assert.equal(topic.solved, 0, topic.id);
      assert.equal(topic.percent, 0, topic.id);
      assert.equal(topic.total, learnTopics.find((t) => t.id === topic.id)!.problems);
    }
  });

  test('the activity chart is empty (no invented history)', () => {
    for (const day of computeActivitySeries(EMPTY, 14)) {
      assert.equal(day.attempted, 0);
      assert.equal(day.solved, 0);
    }
  });

  test('no achievements are unlocked', () => {
    assert.ok(computeAchievements(EMPTY).every((achievement) => !achievement.achieved));
  });

  test('nothing counts toward the weekly goal', () => {
    assert.equal(computeSolvedInLastDays(EMPTY, 7), 0);
  });
});

describe('real activity is reflected, and only real activity', () => {
  test('solving Two Sum counts once, in Arrays, as an easy problem', () => {
    const stats = computeDashboardStats(withSolved('two-sum'));
    assert.equal(stats.totalSolved, 1);
    assert.equal(stats.easySolved, 1);
    assert.equal(stats.currentStreak, 1);
    const arrays = computeTopicProgress(withSolved('two-sum')).find((topic) => topic.id === 'arrays')!;
    assert.equal(arrays.solved, 1);
    const others = computeTopicProgress(withSolved('two-sum')).filter((topic) => topic.id !== 'arrays');
    assert.ok(others.every((topic) => topic.solved === 0));
  });

  test('the first solve unlocks the first-solve achievement', () => {
    const unlocked = computeAchievements(withSolved('two-sum')).filter((a) => a.achieved).map((a) => a.id);
    assert.ok(unlocked.includes('first-solve'));
  });

  test('an attempted-but-unsolved problem counts as attempted, not solved', () => {
    const state: ProgressState = { problems: { 'two-sum': { problemId: 'two-sum', status: 'attempted', attempts: 3, firstAttemptedAt: today(), solvedAt: null } }, activity: {} };
    const stats = computeDashboardStats(state);
    assert.equal(stats.totalAttempted, 1);
    assert.equal(stats.totalSolved, 0);
  });

  test('weak areas are derived from real (zero) progress, not catalog numbers', () => {
    assert.ok(computeWeakAreas(EMPTY).every((area) => area.percent === 0));
  });
});

test('weekly goal window: today and the 6 days before count, the 7th day back does not', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  const key = (daysAgo: number) => { const d = new Date(now); d.setDate(d.getDate() - daysAgo); return d.toISOString().slice(0, 10); };
  const day = (daysAgo: number, solved: number) => [key(daysAgo), { date: key(daysAgo), problemsAttempted: solved, problemsSolved: solved }] as const;
  const state: ProgressState = { problems: {}, activity: Object.fromEntries([day(0, 1), day(6, 2), day(7, 50)]) };
  assert.equal(computeSolvedInLastDays(state, 7, now), 3);
});
