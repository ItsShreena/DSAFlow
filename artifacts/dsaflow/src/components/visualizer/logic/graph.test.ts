import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADJACENCY, NODES, makeBfsFrames, makeDfsFrames } from './graph';

const last = <T,>(items: T[]) => items[items.length - 1];

// Independent reference implementations (deliberately written differently from the module).
const referenceBfs = (start: number) => {
  const seen = new Set([start]); const queue = [start]; const order: number[] = [];
  while (queue.length) { const u = queue.shift()!; order.push(u); for (const v of ADJACENCY[u]) if (!seen.has(v)) { seen.add(v); queue.push(v); } }
  return order;
};
const referenceDfs = (start: number) => {
  const seen = new Set<number>(); const order: number[] = [];
  const visit = (u: number) => { seen.add(u); order.push(u); for (const v of ADJACENCY[u]) if (!seen.has(v)) visit(v); };
  visit(start);
  return order;
};

test('the graph is undirected and connected', () => {
  ADJACENCY.forEach((neighbours, u) => neighbours.forEach((v) => assert.ok(ADJACENCY[v].includes(u), `${u}-${v}`)));
  assert.equal(referenceBfs(0).length, NODES.length);
});

test('BFS visits nodes in the same order as the reference, from every start node', () => {
  NODES.forEach((_, start) => assert.deepEqual(last(makeBfsFrames(start)).visited, referenceBfs(start)));
});

test('DFS visits nodes in the same order as the reference, from every start node', () => {
  NODES.forEach((_, start) => assert.deepEqual(last(makeDfsFrames(start)).visited, referenceDfs(start)));
});

test('known orders from A: BFS ABCDEFG, DFS ABDEFCG', () => {
  const letters = (order: number[]) => order.map((i) => NODES[i].label).join('');
  assert.equal(letters(last(makeBfsFrames(0)).visited), 'ABCDEFG');
  assert.equal(letters(last(makeDfsFrames(0)).visited), 'ABDEFCG');
});

test('no node is ever visited twice, and both traversals end empty and "Done"', () => {
  NODES.forEach((_, start) => {
    for (const frames of [makeBfsFrames(start), makeDfsFrames(start)]) {
      frames.forEach((frame) => assert.equal(new Set(frame.visited).size, frame.visited.length));
      assert.equal(last(frames).status, 'Done');
      assert.deepEqual(last(frames).frontier, []);
    }
  });
});

test('BFS visits nodes in non-decreasing distance from the start (the defining BFS property)', () => {
  const distance = (start: number) => {
    const dist = new Map([[start, 0]]); const queue = [start];
    while (queue.length) { const u = queue.shift()!; for (const v of ADJACENCY[u]) if (!dist.has(v)) { dist.set(v, dist.get(u)! + 1); queue.push(v); } }
    return dist;
  };
  NODES.forEach((_, start) => {
    const dist = distance(start);
    const order = last(makeBfsFrames(start)).visited.map((node) => dist.get(node)!);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  });
});
