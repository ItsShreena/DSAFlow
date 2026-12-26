import { test } from 'node:test';
import assert from 'node:assert/strict';
import { learnTopics } from '@/data/mock-data';
import { computeTopicProgress } from '@/lib/progress-selectors';
import { filterLearnTopics } from '@/lib/learn-filters';
import type { ProgressState } from '@/lib/progress-types';

const mapFor = (state: ProgressState) => new Map(computeTopicProgress(state).map((item) => [item.id, item]));
const EMPTY: ProgressState = { problems: {}, activity: {} };
const SOLVED_TWO_SUM: ProgressState = {
  problems: { 'two-sum': { problemId: 'two-sum', status: 'solved', attempts: 1, firstAttemptedAt: '2026-01-01', solvedAt: '2026-01-01' } },
  activity: {},
};

// Regression: these filters used the static catalog percentages, so a new account
// saw topics under "In progress" and none under "Not started".
test('new account: "In progress" is empty and "Not started" is every topic', () => {
  const map = mapFor(EMPTY);
  assert.deepEqual(filterLearnTopics(learnTopics, map, '', 'In progress'), []);
  assert.equal(filterLearnTopics(learnTopics, map, '', 'Not started').length, learnTopics.length);
  assert.equal(filterLearnTopics(learnTopics, map, '', 'All topics').length, learnTopics.length);
});

test('after solving one Arrays problem, only Arrays is "In progress"', () => {
  const map = mapFor(SOLVED_TWO_SUM);
  assert.deepEqual(filterLearnTopics(learnTopics, map, '', 'In progress').map((t) => t.id), ['arrays']);
  assert.ok(!filterLearnTopics(learnTopics, map, '', 'Not started').some((t) => t.id === 'arrays'));
});

test('search is case-insensitive, trimmed, and combines with the progress filter', () => {
  const map = mapFor(SOLVED_TWO_SUM);
  assert.deepEqual(filterLearnTopics(learnTopics, map, '  ARRAYS ', 'All topics').map((t) => t.id), ['arrays']);
  assert.deepEqual(filterLearnTopics(learnTopics, map, 'arrays', 'Not started'), []);
  assert.deepEqual(filterLearnTopics(learnTopics, map, 'zzz-no-such-topic', 'All topics'), []);
});
