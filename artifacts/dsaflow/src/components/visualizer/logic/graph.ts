// Pure step-generation logic for the graph visualizer — no React, no DOM.
// The page (`pages/graph-visualizer.tsx`) renders these frames; `graph.test.ts` verifies them.

export type Algorithm = 'bfs' | 'dfs';
export type GraphStatus = 'Ready' | 'Visiting' | 'Discovering' | 'Skipping' | 'Pushing' | 'Done';

export type GraphFrame = {
  visited: number[]; // fully processed, in visit order
  frontier: number[]; // queue (front first) for BFS, stack (top first) for DFS
  current: number | null;
  edge: [number, number] | null;
  status: GraphStatus;
  message: string;
};

export const NODES = [
  { label: 'A', x: 280, y: 44 },
  { label: 'B', x: 140, y: 124 },
  { label: 'C', x: 420, y: 124 },
  { label: 'D', x: 64, y: 232 },
  { label: 'E', x: 214, y: 232 },
  { label: 'F', x: 346, y: 232 },
  { label: 'G', x: 496, y: 232 },
];
export const EDGES: Array<[number, number]> = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [4, 5]];
export const ADJACENCY: number[][] = NODES.map((_, index) =>
  EDGES.flatMap(([a, b]) => (a === index ? [b] : b === index ? [a] : [])).sort((x, y) => x - y),
);
export const ALGORITHM_LABELS: Record<Algorithm, string> = { bfs: 'Breadth-First (BFS)', dfs: 'Depth-First (DFS)' };
export const SNIPPETS: Record<Algorithm, string> = {
  bfs: [
    'void bfs(List<List<Integer>> g, int start) {',
    '    boolean[] seen = new boolean[g.size()];',
    '    Queue<Integer> queue = new ArrayDeque<>();',
    '    seen[start] = true; queue.add(start);',
    '    while (!queue.isEmpty()) {',
    '        int u = queue.poll();',
    '        for (int v : g.get(u))',
    '            if (!seen[v]) { seen[v] = true; queue.add(v); }',
    '    }',
    '}',
  ].join('\n'),
  dfs: [
    'void dfs(List<List<Integer>> g, int start) {',
    '    boolean[] seen = new boolean[g.size()];',
    '    Deque<Integer> stack = new ArrayDeque<>();',
    '    stack.push(start);',
    '    while (!stack.isEmpty()) {',
    '        int u = stack.pop();',
    '        if (seen[u]) continue;',
    '        seen[u] = true;',
    '        for (int v : g.get(u)) if (!seen[v]) stack.push(v);',
    '    }',
    '}',
  ].join('\n'),
};

export const name = (index: number) => NODES[index].label;
export const names = (list: number[]) => (list.length ? list.map(name).join(', ') : 'nothing');

export const idleFrame = (): GraphFrame => ({ visited: [], frontier: [], current: null, edge: null, status: 'Ready', message: 'Choose an algorithm and a start node, then press Run traversal.' });

export function makeBfsFrames(start: number): GraphFrame[] {
  const frames: GraphFrame[] = [idleFrame()];
  const discovered = new Set<number>([start]);
  const queue: number[] = [start];
  const visited: number[] = [];
  frames.push({ visited: [], frontier: [...queue], current: null, edge: null, status: 'Discovering', message: `Start at ${name(start)}: mark it discovered and add it to the queue` });
  while (queue.length) {
    const u = queue.shift() as number;
    visited.push(u);
    frames.push({ visited: [...visited], frontier: [...queue], current: u, edge: null, status: 'Visiting', message: `Take ${name(u)} from the front of the queue and visit it` });
    for (const v of ADJACENCY[u]) {
      if (!discovered.has(v)) {
        discovered.add(v);
        queue.push(v);
        frames.push({ visited: [...visited], frontier: [...queue], current: u, edge: [u, v], status: 'Discovering', message: `${name(v)} is new — mark it discovered and add it to the back of the queue` });
      } else {
        frames.push({ visited: [...visited], frontier: [...queue], current: u, edge: [u, v], status: 'Skipping', message: `${name(v)} was already discovered — skip it` });
      }
    }
  }
  frames.push({ visited: [...visited], frontier: [], current: null, edge: null, status: 'Done', message: `Queue empty — traversal complete. Visit order: ${visited.map(name).join(' → ')}` });
  return frames;
}

export function makeDfsFrames(start: number): GraphFrame[] {
  const frames: GraphFrame[] = [idleFrame()];
  const stack: number[] = [start]; // last element is the top
  const visited: number[] = [];
  const seen = new Set<number>();
  const view = () => [...stack].reverse(); // top first for display
  frames.push({ visited: [], frontier: view(), current: null, edge: null, status: 'Pushing', message: `Start by pushing ${name(start)} onto the stack` });
  while (stack.length) {
    const u = stack.pop() as number;
    if (seen.has(u)) {
      frames.push({ visited: [...visited], frontier: view(), current: u, edge: null, status: 'Skipping', message: `Pop ${name(u)} — already visited, discard it` });
      continue;
    }
    seen.add(u);
    visited.push(u);
    frames.push({ visited: [...visited], frontier: view(), current: u, edge: null, status: 'Visiting', message: `Pop ${name(u)} from the top of the stack and visit it` });
    const fresh = ADJACENCY[u].filter((v) => !seen.has(v));
    if (fresh.length) {
      [...fresh].reverse().forEach((v) => stack.push(v)); // smallest neighbour ends up on top
      frames.push({ visited: [...visited], frontier: view(), current: u, edge: [u, fresh[0]], status: 'Pushing', message: `Push unvisited neighbours of ${name(u)} (${names(fresh)}) — ${name(fresh[0])} ends up on top, so we go deeper there first` });
    }
  }
  frames.push({ visited: [...visited], frontier: [], current: null, edge: null, status: 'Done', message: `Stack empty — traversal complete. Visit order: ${visited.map(name).join(' → ')}` });
  return frames;
}
