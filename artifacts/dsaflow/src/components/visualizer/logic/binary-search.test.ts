import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom } from '../../../testing/seeded-random';
import { INITIAL_VALUES, makeBinarySearchFrames, randomSortedValues } from './binary-search';

const last = <T,>(items: T[]) => items[items.length - 1];
const comparisons = (frames: ReturnType<typeof makeBinarySearchFrames>) => frames.filter((frame) => frame.status === 'Checking').length;

test('every present value is found at its true index', () => {
  INITIAL_VALUES.forEach((value, index) => {
    const end = last(makeBinarySearchFrames(INITIAL_VALUES, value));
    assert.equal(end.status, 'Found');
    assert.equal(end.foundIndex, index);
  });
});

test('absent values (below, between, above the range) are reported not found', () => {
  for (const target of [1, 50, 999]) assert.equal(last(makeBinarySearchFrames(INITIAL_VALUES, target)).status, 'Not found');
});

test('uses at most ceil(log2(n+1)) comparisons', () => {
  const bound = Math.ceil(Math.log2(INITIAL_VALUES.length + 1));
  for (const target of [...INITIAL_VALUES, 1, 50, 999]) assert.ok(comparisons(makeBinarySearchFrames(INITIAL_VALUES, target)) <= bound);
});

test('edge cases: empty and single-element arrays', () => {
  assert.equal(last(makeBinarySearchFrames([], 1)).status, 'Not found');
  assert.equal(last(makeBinarySearchFrames([5], 5)).status, 'Found');
  assert.equal(last(makeBinarySearchFrames([5], 6)).status, 'Not found');
});

test('the search range only ever shrinks', () => {
  const frames = makeBinarySearchFrames(INITIAL_VALUES, 91).filter((frame) => frame.low !== null && frame.high !== null);
  for (let i = 1; i < frames.length; i += 1) {
    assert.ok(frames[i].low! >= frames[i - 1].low!);
    assert.ok(frames[i].high! <= frames[i - 1].high!);
  }
});

test('randomSortedValues really is sorted and duplicate-free', () => {
  for (let i = 0; i < 50; i += 1) {
    const values = randomSortedValues();
    assert.deepEqual(values, [...new Set(values)].sort((a, b) => a - b));
  }
  void seededRandom;
});
