import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, randomInt } from '../../../testing/seeded-random';
import { INITIAL_QUEUE, MAX_SIZE, makeDequeueFrames, makeEnqueueFrames, makePeekFrames } from './queue';

const last = <T,>(items: T[]) => items[items.length - 1];

test('enqueue joins the rear, dequeue leaves from the front (FIFO)', () => {
  assert.deepEqual(last(makeEnqueueFrames([1, 2], 9)).finalValues, [1, 2, 9]);
  const dequeue = makeDequeueFrames([1, 2, 3]);
  assert.deepEqual(last(dequeue).finalValues, [2, 3]);
  assert.match(dequeue[0].message, /1/);
});

test('peek looks at the front and changes nothing', () => {
  const frames = makePeekFrames([7, 8]);
  assert.equal(frames[0].activeIndex, 0);
  assert.equal(frames[0].finalValues, undefined);
});

test('underflow and overflow are reported, never silently ignored', () => {
  assert.equal(last(makeDequeueFrames([])).status, 'Underflow');
  assert.equal(last(makePeekFrames([])).status, 'Underflow');
  assert.equal(last(makeEnqueueFrames(Array.from({ length: MAX_SIZE }, (_, i) => i), 1)).status, 'Overflow');
});

test('inputs are never mutated', () => {
  const input = [...INITIAL_QUEUE];
  makeEnqueueFrames(input, 1); makeDequeueFrames(input); makePeekFrames(input);
  assert.deepEqual(input, INITIAL_QUEUE);
});

test('random operation sequences match a real queue', () => {
  const rand = seededRandom(11);
  for (let run = 0; run < 200; run += 1) {
    let queue: number[] = [];
    const model: number[] = [];
    for (let step = 0; step < 30; step += 1) {
      if (randomInt(rand, 0, 1) === 0) {
        const value = randomInt(rand, 0, 50);
        const frames = makeEnqueueFrames(queue, value);
        if (queue.length < MAX_SIZE) { queue = last(frames).finalValues!; model.push(value); }
      } else {
        const frames = makeDequeueFrames(queue);
        if (queue.length) { queue = last(frames).finalValues!; model.shift(); }
      }
      assert.deepEqual(queue, model);
    }
  }
});
