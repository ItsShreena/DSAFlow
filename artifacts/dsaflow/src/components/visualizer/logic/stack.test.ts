import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, randomInt } from '../../../testing/seeded-random';
import { INITIAL_STACK, MAX_SIZE, makePeekFrames, makePopFrames, makePushFrames } from './stack';

const last = <T,>(items: T[]) => items[items.length - 1];

test('push adds to the top and is committed by the last frame', () => {
  const frames = makePushFrames([1, 2], 9);
  assert.deepEqual(last(frames).finalValues, [1, 2, 9]);
  assert.equal(last(frames).activeIndex, 2);
});

test('pop removes the top (LIFO) and reports it', () => {
  const frames = makePopFrames([1, 2, 3]);
  assert.deepEqual(last(frames).finalValues, [1, 2]);
  assert.match(frames[0].message, /3/);
});

test('peek never changes the stack', () => {
  const frames = makePeekFrames([4, 5]);
  assert.equal(frames.length, 1);
  assert.equal(frames[0].finalValues, undefined);
  assert.equal(frames[0].activeIndex, 1);
});

test('pop/peek on an empty stack is an underflow, push beyond capacity is an overflow', () => {
  assert.equal(last(makePopFrames([])).status, 'Underflow');
  assert.equal(last(makePeekFrames([])).status, 'Underflow');
  const full = Array.from({ length: MAX_SIZE }, (_, i) => i);
  const frames = makePushFrames(full, 1);
  assert.equal(last(frames).status, 'Overflow');
  assert.equal(last(frames).finalValues, undefined);
});

test('operations never mutate their input', () => {
  const input = [...INITIAL_STACK];
  makePushFrames(input, 1); makePopFrames(input); makePeekFrames(input);
  assert.deepEqual(input, INITIAL_STACK);
});

test('random operation sequences behave exactly like a real array-backed stack', () => {
  const rand = seededRandom(7);
  for (let run = 0; run < 200; run += 1) {
    let stack: number[] = [];
    const model: number[] = [];
    for (let step = 0; step < 30; step += 1) {
      const op = randomInt(rand, 0, 2);
      if (op === 0) {
        const value = randomInt(rand, -20, 20);
        const frames = makePushFrames(stack, value);
        if (stack.length < MAX_SIZE) { stack = last(frames).finalValues!; model.push(value); } else assert.equal(last(frames).status, 'Overflow');
      } else if (op === 1) {
        const frames = makePopFrames(stack);
        if (stack.length) { stack = last(frames).finalValues!; model.pop(); } else assert.equal(last(frames).status, 'Underflow');
      } else {
        makePeekFrames(stack);
      }
      assert.deepEqual(stack, model);
    }
  }
});
