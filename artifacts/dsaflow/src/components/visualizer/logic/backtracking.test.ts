import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, findAttacker, makeQueensFrames } from './backtracking';

const last = <T,>(items: T[]) => items[items.length - 1];

// Brute force: try every column assignment in lexicographic order, return the first valid one.
function bruteForceFirstSolution(n: number): number[] | null {
  for (let k = 0; k < n ** n; k += 1) {
    const cols = Array.from({ length: n }, (_, i) => Math.floor(k / n ** (n - 1 - i)) % n);
    const ok = cols.every((c, r) => cols.every((d, s) => s <= r || (c !== d && Math.abs(c - d) !== s - r)));
    if (ok) return cols;
  }
  return null;
}

test('finds exactly the first lexicographic solution that brute force finds (or correctly reports none)', () => {
  for (const n of SIZES) {
    const expected = bruteForceFirstSolution(n);
    const end = last(makeQueensFrames(n));
    assert.equal(end.status, expected ? 'Solved' : 'No solution', `n=${n}`);
    if (expected) assert.deepEqual(end.queens, expected, `n=${n}`);
  }
});

test('known answers: 3x3 has no solution, 4x4 first solution is [1,3,0,2]', () => {
  assert.equal(last(makeQueensFrames(3)).status, 'No solution');
  assert.deepEqual(last(makeQueensFrames(4)).queens, [1, 3, 0, 2]);
});

test('in every frame no two queens on the board attack each other', () => {
  for (const n of SIZES) {
    for (const frame of makeQueensFrames(n)) {
      assert.ok(frame.queens.length <= n);
      frame.queens.forEach((col, row) => assert.equal(findAttacker(frame.queens, row, col), null));
    }
  }
});

test('conflict frames name a real attacker; placed frames really were safe', () => {
  for (const frame of makeQueensFrames(6)) {
    if (frame.status === 'Conflict') {
      assert.deepEqual(frame.attacker, findAttacker(frame.queens, frame.cursor![0], frame.cursor![1]));
      assert.notEqual(frame.attacker, null);
    }
    if (frame.status === 'Placed') assert.equal(findAttacker(frame.queens.slice(0, -1), frame.cursor![0], frame.cursor![1]), null);
  }
});

test('the attempt and backtrack counters never decrease', () => {
  for (const n of SIZES) {
    const frames = makeQueensFrames(n);
    for (let i = 1; i < frames.length; i += 1) {
      assert.ok(frames[i].attempts >= frames[i - 1].attempts);
      assert.ok(frames[i].backtracks >= frames[i - 1].backtracks);
    }
  }
});
