import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completedLessonCount, lessonStorageKey, sanitizeLessonProgress, withLessonDone } from '@/lib/lesson-progress';

test('marking a lesson done adds it once, and undoing removes it', () => {
  let state = withLessonDone({}, 'arrays', 'l1', true);
  state = withLessonDone(state, 'arrays', 'l1', true);
  assert.deepEqual(state, { arrays: ['l1'] });
  state = withLessonDone(state, 'arrays', 'l2', true);
  assert.deepEqual(state.arrays, ['l1', 'l2']);
  state = withLessonDone(state, 'arrays', 'l1', false);
  assert.deepEqual(state, { arrays: ['l2'] });
  state = withLessonDone(state, 'arrays', 'l2', false);
  assert.deepEqual(state, {}, 'an empty topic entry should disappear');
});

test('updates never mutate the previous state', () => {
  const before = { arrays: ['l1'] };
  const snapshot = JSON.stringify(before);
  withLessonDone(before, 'arrays', 'l2', true); withLessonDone(before, 'arrays', 'l1', false); withLessonDone(before, 'trees', 'x', true);
  assert.equal(JSON.stringify(before), snapshot);
});

test('topics are tracked independently', () => {
  const state = withLessonDone(withLessonDone({}, 'arrays', 'l1', true), 'trees', 'l1', true);
  assert.deepEqual(state, { arrays: ['l1'], trees: ['l1'] });
  assert.equal(completedLessonCount(state, 'arrays', ['l1', 'l2']), 1);
});

test('only lessons that still exist count (ids of removed lessons are ignored)', () => {
  const state = { arrays: ['old-removed', 'l1'] };
  assert.equal(completedLessonCount(state, 'arrays', ['l1', 'l2', 'l3']), 1);
  assert.equal(completedLessonCount(state, 'missing-topic', ['l1']), 0);
  assert.equal(completedLessonCount({}, 'arrays', []), 0);
});

test('sanitize drops anything that is not { topic: [string ids] }, de-duplicates, and caps sizes', () => {
  assert.deepEqual(sanitizeLessonProgress(null), {});
  assert.deepEqual(sanitizeLessonProgress('x'), {});
  assert.deepEqual(sanitizeLessonProgress([]), {});
  assert.deepEqual(sanitizeLessonProgress({ a: ['x', 'x', 5, null, '', 'y'], b: 'nope', c: [], d: [{}] }), { a: ['x', 'y'] });
  const big = sanitizeLessonProgress({ a: Array.from({ length: 500 }, (_, i) => `l${i}`) });
  assert.equal(big.a.length, 100);
  const manyTopics = sanitizeLessonProgress(Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`t${i}`, ['x']])));
  assert.equal(Object.keys(manyTopics).length, 100);
});

test('storage keys are per user and unambiguous', () => {
  assert.notEqual(lessonStorageKey('u1'), lessonStorageKey('u2'));
  assert.notEqual(lessonStorageKey('a/b'), lessonStorageKey('a'));
  assert.equal(lessonStorageKey('u1'), 'dsaflow.lessons.v1/u1');
});
