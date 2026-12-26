import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SPEED, SPEEDS, committedAtStep, sanitizeSpeed, scaleDelay } from './playback';
import { makePopFrames, makePushFrames } from './logic/stack';
import { makeDeleteFrames, makeInsertHeadFrames } from './logic/linked-list';
import { makeExtractFrames, makeInsertFrames } from './logic/heap';
import { makeInsertFrames as makeTrieInsert } from './logic/trie';

type Frame = { finalValues?: number[] };
const commit = (frame: Frame) => frame.finalValues;

test('before the commit frame the OLD data is in effect, from the commit frame on the NEW data is', () => {
  const base = [1, 2];
  const frames = makePushFrames(base, 9);
  const commitIndex = frames.findIndex((frame) => frame.finalValues);
  assert.ok(commitIndex > 0);
  for (let step = 0; step < commitIndex; step += 1) assert.deepEqual(committedAtStep(frames, step, base, commit), base);
  for (let step = commitIndex; step < frames.length; step += 1) assert.deepEqual(committedAtStep(frames, step, base, commit), [1, 2, 9]);
});

test('stepping forward to the end and then back to the start restores the original data (every step, both directions)', () => {
  const cases: Array<{ base: number[]; frames: Frame[] }> = [
    { base: [1, 2, 3], frames: makePopFrames([1, 2, 3]) },
    { base: [7, 15, 22, 9], frames: makeInsertHeadFrames([7, 15, 22, 9], 3) },
    { base: [7, 15, 22, 9], frames: makeDeleteFrames([7, 15, 22, 9], 22) },
    { base: [4, 9, 6, 15, 12, 8], frames: makeInsertFrames([4, 9, 6, 15, 12, 8], 2) },
    { base: [4, 9, 6, 15, 12, 8], frames: makeExtractFrames([4, 9, 6, 15, 12, 8]) },
  ];
  for (const { base, frames } of cases) {
    const finalData = committedAtStep(frames, frames.length - 1, base, commit);
    // Forward then backward, like a student clicking Next to the end and Previous all the way home.
    const seen: number[][] = [];
    for (let step = 0; step < frames.length; step += 1) seen.push(committedAtStep(frames, step, base, commit));
    for (let step = frames.length - 1; step >= 0; step -= 1) assert.deepEqual(committedAtStep(frames, step, base, commit), seen[step], `step ${step} differs on the way back`);
    assert.deepEqual(seen[0], base, 'step 0 must show the original data');
    assert.deepEqual(seen[seen.length - 1], finalData);
  }
});

test('a run that commits nothing (peek, search, a rejected operation) always leaves the data unchanged', () => {
  const base = [5, 6];
  for (const frames of [makePopFrames([]), makePushFrames(Array.from({ length: 8 }, (_, i) => i), 1)]) {
    for (let step = 0; step < frames.length; step += 1) assert.deepEqual(committedAtStep(frames, step, base, commit), base);
  }
});

test('works for the trie\'s committed word list too', () => {
  const base = ['car'];
  const frames = makeTrieInsert(base, 'cat');
  const get = (f: { finalWords?: string[] }) => f.finalWords;
  assert.deepEqual(committedAtStep(frames, 0, base, get), base);
  assert.deepEqual(committedAtStep(frames, frames.length - 1, base, get), ['car', 'cat']);
});

test('a committed value of null is a real commit (e.g. deleting the last tree node), not "no commit"', () => {
  const frames = [{ finalRoot: undefined as null | undefined | string }, { finalRoot: null as null | undefined | string }];
  const get = (f: { finalRoot: null | undefined | string }) => f.finalRoot;
  assert.equal(committedAtStep(frames, 0, 'tree', get), 'tree');
  assert.equal(committedAtStep(frames, 1, 'tree', get), null);
});

test('speed: only the supported values are accepted, anything else is the default', () => {
  for (const speed of SPEEDS) assert.equal(sanitizeSpeed(speed), speed);
  assert.equal(sanitizeSpeed('2'), 2);
  for (const bad of [0, -1, 3, NaN, 'fast', null, undefined, {}, '']) assert.equal(sanitizeSpeed(bad), DEFAULT_SPEED, String(bad));
});

test('speed scales the delay: 2x is half as long, 0.5x twice as long, and it never gets uncomfortably tiny', () => {
  assert.equal(scaleDelay(800, 1), 800);
  assert.equal(scaleDelay(800, 2), 400);
  assert.equal(scaleDelay(800, 0.5), 1600);
  assert.equal(scaleDelay(800, 1.5), 533);
  assert.ok(scaleDelay(10, 2) >= 60);
  assert.equal(scaleDelay(800, 999), 800, 'an unsupported speed behaves like 1x');
});
