import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, randomInt } from '../../../testing/seeded-random';
import { INITIAL_HEAP, MAX_SIZE, makeExtractFrames, makeInsertFrames, nodePosition, randomHeap } from './heap';

const last = <T,>(items: T[]) => items[items.length - 1];
const isMinHeap = (a: number[]) => a.every((value, i) => i === 0 || a[Math.floor((i - 1) / 2)] <= value);
const sorted = (a: number[]) => [...a].sort((x, y) => x - y);

test('the demo heap and every generated heap satisfy the heap property', () => {
  assert.ok(isMinHeap(INITIAL_HEAP));
  for (let i = 0; i < 100; i += 1) assert.ok(isMinHeap(randomHeap()));
});

test('400 random insert/extract sequences keep the heap valid and track the exact multiset of values', () => {
  const rand = seededRandom(5);
  for (let run = 0; run < 400; run += 1) {
    let heap = run % 2 ? randomHeap() : [];
    const reference = [...heap];
    for (let op = 0; op < 25; op += 1) {
      if (rand() < 0.55) {
        const value = randomInt(rand, -10, 30);
        const end = last(makeInsertFrames(heap, value));
        if (heap.length >= MAX_SIZE) { assert.equal(end.status, 'Full'); continue; }
        heap = end.finalValues!; reference.push(value);
      } else {
        const frames = makeExtractFrames(heap);
        if (heap.length === 0) { assert.equal(last(frames).status, 'Underflow'); continue; }
        const min = Math.min(...reference);
        assert.equal(heap[0], min, 'the root must be the minimum');
        reference.splice(reference.indexOf(min), 1);
        heap = last(frames).finalValues!;
      }
      assert.ok(isMinHeap(heap), JSON.stringify(heap));
      assert.deepEqual(sorted(heap), sorted(reference));
    }
  }
});

test('draining the heap by repeated extract-min produces ascending order (heap sort)', () => {
  const rand = seededRandom(9);
  for (let run = 0; run < 100; run += 1) {
    const input = Array.from({ length: randomInt(rand, 1, 15) }, () => randomInt(rand, 0, 50));
    let heap: number[] = [];
    input.forEach((value) => { heap = last(makeInsertFrames(heap, value)).finalValues!; });
    const out: number[] = [];
    while (heap.length) { out.push(heap[0]); heap = last(makeExtractFrames(heap)).finalValues!; }
    assert.deepEqual(out, sorted(input));
  }
});

test('frames never point at a node that does not exist', () => {
  for (let i = 0; i < 50; i += 1) {
    const heap = randomHeap();
    for (const frame of [...makeInsertFrames(heap, 3), ...makeExtractFrames(heap)]) {
      frame.active.forEach((index) => assert.ok(index >= 0 && index < frame.values.length));
    }
  }
});

test('tree layout: 15 nodes never overlap and stay inside the 560px canvas', () => {
  const positions = Array.from({ length: MAX_SIZE }, (_, i) => nodePosition(i));
  positions.forEach((p) => { assert.ok(p.x > 22 && p.x < 560 - 22); });
  for (let i = 0; i < positions.length; i += 1) {
    for (let j = i + 1; j < positions.length; j += 1) {
      if (positions[i].y === positions[j].y) assert.ok(Math.abs(positions[i].x - positions[j].x) >= 44, `${i} vs ${j}`);
    }
  }
});
