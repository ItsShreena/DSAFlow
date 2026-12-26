import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_NODES, makeDeleteFrames, makeInsertHeadFrames, makeInsertTailFrames, makeSearchFrames } from './linked-list';

const last = <T,>(items: T[]) => items[items.length - 1];
const result = (frames: ReturnType<typeof makeDeleteFrames>, base: number[]) => last(frames).finalValues ?? base;
const LIST = [7, 15, 22, 9];

test('insert at head and tail', () => {
  assert.deepEqual(result(makeInsertHeadFrames(LIST, 3), LIST), [3, 7, 15, 22, 9]);
  assert.deepEqual(result(makeInsertTailFrames(LIST, 3), LIST), [7, 15, 22, 9, 3]);
  assert.deepEqual(result(makeInsertTailFrames([], 5), []), [5]);
});

test('tail insertion walks the whole list before linking', () => {
  const traversal = makeInsertTailFrames(LIST, 3).filter((frame) => frame.status === 'Traversing');
  assert.deepEqual(traversal.map((frame) => frame.activeIndex), [0, 1, 2, 3]);
});

test('delete handles the head, middle, tail, and missing values', () => {
  assert.deepEqual(result(makeDeleteFrames(LIST, 7), LIST), [15, 22, 9]);
  assert.deepEqual(result(makeDeleteFrames(LIST, 22), LIST), [7, 15, 9]);
  assert.deepEqual(result(makeDeleteFrames(LIST, 9), LIST), [7, 15, 22]);
  assert.equal(last(makeDeleteFrames(LIST, 99)).status, 'Not found');
  assert.equal(last(makeDeleteFrames([], 1)).status, 'Not found');
});

test('deleting a duplicate removes only the first occurrence', () => {
  assert.deepEqual(result(makeDeleteFrames([4, 4, 4], 4), [4, 4, 4]), [4, 4]);
});

test('search reports where the value is, or that it is absent', () => {
  const found = last(makeSearchFrames(LIST, 22));
  assert.equal(found.status, 'Found');
  assert.equal(found.activeIndex, 2);
  assert.equal(last(makeSearchFrames(LIST, 99)).status, 'Not found');
});

test('a full list refuses new nodes; inputs are not mutated; indexes stay in range', () => {
  const full = Array.from({ length: MAX_NODES }, (_, i) => i);
  assert.equal(last(makeInsertHeadFrames(full, 1)).status, 'Full');
  assert.equal(last(makeInsertTailFrames(full, 1)).status, 'Full');
  const copy = [...LIST];
  const frames = [...makeInsertTailFrames(copy, 3), ...makeDeleteFrames(copy, 22), ...makeSearchFrames(copy, 9)];
  assert.deepEqual(copy, LIST);
  for (const frame of frames) {
    if (frame.activeIndex !== null) assert.ok(frame.activeIndex >= 0 && frame.activeIndex < frame.values.length);
  }
});
