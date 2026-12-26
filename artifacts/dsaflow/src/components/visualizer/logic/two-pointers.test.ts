import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_VALUES, makeTwoPointerFrames } from './two-pointers';

const last = <T,>(items: T[]) => items[items.length - 1];
const hasPair = (values: number[], target: number) => values.some((x, i) => values.some((y, j) => j > i && x + y === target));

test('agrees with brute-force pair search for every target', () => {
  for (let target = 0; target <= 45; target += 1) {
    const end = last(makeTwoPointerFrames(INITIAL_VALUES, target));
    assert.equal(end.status === 'Found', hasPair(INITIAL_VALUES, target), `target ${target}`);
    if (end.foundPair) assert.equal(INITIAL_VALUES[end.foundPair[0]] + INITIAL_VALUES[end.foundPair[1]], target);
  }
});

test('the pointers only move toward each other and never cross', () => {
  const frames = makeTwoPointerFrames(INITIAL_VALUES, 2).filter((frame) => frame.left !== null && frame.right !== null);
  for (let i = 1; i < frames.length; i += 1) {
    assert.ok(frames[i].left! >= frames[i - 1].left!);
    assert.ok(frames[i].right! <= frames[i - 1].right!);
    assert.ok(frames[i].left! < frames[i].right!);
  }
});

test('degenerate inputs finish cleanly', () => {
  assert.equal(last(makeTwoPointerFrames([], 5)).status, 'Not found');
  assert.equal(last(makeTwoPointerFrames([5], 5)).status, 'Not found');
});
