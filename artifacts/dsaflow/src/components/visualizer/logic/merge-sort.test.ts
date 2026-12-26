import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, randomInt } from '../../../testing/seeded-random';
import { INITIAL_VALUES, MAX_LENGTH, makeMergeSortFrames, parseArrayInput } from './merge-sort';

const last = <T,>(items: T[]) => items[items.length - 1];
const sortedCopy = (values: number[]) => [...values].sort((a, b) => a - b);

test('sorts the demo array and ends in the Done state', () => {
  const end = last(makeMergeSortFrames(INITIAL_VALUES));
  assert.deepEqual(end.values, sortedCopy(INITIAL_VALUES));
  assert.equal(end.status, 'Done');
});

test('300 random arrays (negatives and duplicates included): sorted, every frame a permutation, within the n·log n bound', () => {
  const rand = seededRandom(3);
  for (let run = 0; run < 300; run += 1) {
    const input = Array.from({ length: randomInt(rand, 2, 10) }, () => randomInt(rand, -5, 15));
    const frames = makeMergeSortFrames(input);
    const end = last(frames);
    assert.deepEqual(end.values, sortedCopy(input));
    for (const frame of frames) {
      assert.deepEqual(sortedCopy(frame.values), sortedCopy(input), 'a frame lost or invented a value');
      if (frame.lo !== null && frame.hi !== null) assert.ok(frame.lo <= frame.hi && frame.hi < input.length);
      if (frame.i !== null && frame.mid !== null) assert.ok(frame.i <= frame.mid);
      if (frame.j !== null && frame.hi !== null) assert.ok(frame.j <= frame.hi);
      if (frame.status === 'Merged') {
        const merged = frame.values.slice(frame.lo!, frame.hi! + 1);
        assert.deepEqual(merged, sortedCopy(merged));
      }
    }
    assert.ok(end.comparisons <= input.length * Math.ceil(Math.log2(input.length)));
  }
});

test('comparison counter never goes down', () => {
  const frames = makeMergeSortFrames([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  for (let i = 1; i < frames.length; i += 1) assert.ok(frames[i].comparisons >= frames[i - 1].comparisons);
});

test('a single element is already sorted', () => {
  const frames = makeMergeSortFrames([4]);
  assert.equal(last(frames).status, 'Done');
  assert.equal(last(frames).comparisons, 0);
});

test('parseArrayInput accepts whole numbers and rejects everything else', () => {
  assert.deepEqual(parseArrayInput('3, 1,2 ,'), [3, 1, 2]);
  assert.deepEqual(parseArrayInput('-4, 0'), [-4, 0]);
  assert.equal(parseArrayInput(''), null);
  assert.equal(parseArrayInput('   '), null);
  assert.equal(parseArrayInput('1,a,2'), null);
  assert.equal(parseArrayInput('1.5,2'), null);
  assert.equal(parseArrayInput('1,2,3,4,5,6,7,8,9,10,11,12')!.length, MAX_LENGTH);
});
