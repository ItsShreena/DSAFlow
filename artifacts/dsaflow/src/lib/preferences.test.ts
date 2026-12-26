import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, WEEKLY_GOAL_RANGE, sanitizePreferences } from '@/lib/preferences';

test('anything that is not a preferences object falls back to the defaults', () => {
  for (const junk of [null, undefined, 'x', 42, [], true]) assert.deepEqual(sanitizePreferences(junk), DEFAULT_PREFERENCES);
});

test('weekly goal must be a whole number inside the allowed range', () => {
  for (const bad of [0, WEEKLY_GOAL_RANGE.max + 1, 2.5, 'abc', -3, NaN, null]) assert.equal(sanitizePreferences({ weeklyGoal: bad }).weeklyGoal, DEFAULT_PREFERENCES.weeklyGoal, String(bad));
  assert.equal(sanitizePreferences({ weeklyGoal: WEEKLY_GOAL_RANGE.min }).weeklyGoal, WEEKLY_GOAL_RANGE.min);
  assert.equal(sanitizePreferences({ weeklyGoal: WEEKLY_GOAL_RANGE.max }).weeklyGoal, WEEKLY_GOAL_RANGE.max);
  assert.equal(sanitizePreferences({ weeklyGoal: '7' }).weeklyGoal, 7); // numeric strings from storage are accepted
});

test('compactRows is true only for a literal boolean true', () => {
  assert.equal(sanitizePreferences({ compactRows: true }).compactRows, true);
  for (const notTrue of ['true', 1, 'yes', null, undefined]) assert.equal(sanitizePreferences({ compactRows: notTrue }).compactRows, false);
});

test('unknown keys are dropped', () => {
  assert.deepEqual(Object.keys(sanitizePreferences({ compactRows: true, weeklyGoal: 3, hacked: 'x' })).sort(), ['compactRows', 'weeklyGoal']);
});
