// -----------------------------------------------------------------------
// Which visualizers explain which Learn topic / Practice problem topic.
// This is the single place the Learn and Practice pages read from to offer
// a "visualize this" link, so adding a visualizer to a topic is one line.
// Every `route` must exist in App.tsx — topic-visualizers.test.ts enforces it.
// -----------------------------------------------------------------------

export type VisualizerLink = { id: string; title: string; route: string };

const VISUALIZERS = {
  array: { id: 'array', title: 'Array', route: '/visualize/array' },
  'binary-search': { id: 'binary-search', title: 'Binary Search', route: '/visualize/binary-search' },
  'two-pointers': { id: 'two-pointers', title: 'Two Pointers', route: '/visualize/two-pointers' },
  'merge-sort': { id: 'merge-sort', title: 'Merge Sort', route: '/visualize/merge-sort' },
  stack: { id: 'stack', title: 'Stack', route: '/visualize/stack' },
  queue: { id: 'queue', title: 'Queue', route: '/visualize/queue' },
  'linked-list': { id: 'linked-list', title: 'Linked List', route: '/visualize/linked-list' },
  'binary-tree': { id: 'binary-tree', title: 'Binary Tree', route: '/visualize/binary-tree' },
  heap: { id: 'heap', title: 'Heap', route: '/visualize/heap' },
  trie: { id: 'trie', title: 'Trie', route: '/visualize/trie' },
  graph: { id: 'graph', title: 'Graph (BFS & DFS)', route: '/visualize/graph' },
  recursion: { id: 'recursion', title: 'Recursion', route: '/visualize/recursion' },
  backtracking: { id: 'backtracking', title: 'Backtracking', route: '/visualize/backtracking' },
} as const satisfies Record<string, VisualizerLink>;
export const ALL_VISUALIZERS: VisualizerLink[] = Object.values(VISUALIZERS);

type VisualizerId = keyof typeof VISUALIZERS;
const pick = (...ids: VisualizerId[]): VisualizerLink[] => ids.map((id) => VISUALIZERS[id]);

/** Keyed by Learn topic id (`learnTopics[].id`). Topics with no matching visualizer are simply absent. */
export const LEARN_TOPIC_VISUALIZERS: Record<string, VisualizerLink[]> = {
  arrays: pick('array', 'binary-search', 'two-pointers', 'merge-sort'),
  strings: pick('array'),
  'two-pointers': pick('two-pointers'),
  'sliding-window': pick('array'),
  stack: pick('stack'),
  queue: pick('queue'),
  'linked-list': pick('linked-list'),
  'binary-tree': pick('binary-tree'),
  'binary-search-tree': pick('binary-tree'),
  heap: pick('heap'),
  trie: pick('trie'),
  graph: pick('graph'),
  backtracking: pick('backtracking'),
  recursion: pick('recursion'),
  'dynamic-programming': pick('recursion', 'backtracking'),
};

/** Keyed by a Practice problem's `topic` label (`problems[].topic`). */
export const PROBLEM_TOPIC_VISUALIZERS: Record<string, VisualizerLink[]> = {
  Arrays: pick('array', 'binary-search'),
  'Two Pointers': pick('two-pointers'),
  'Sliding Window': pick('array'),
  Stacks: pick('stack'),
  Trees: pick('binary-tree'),
  Graphs: pick('graph'),
  'Dynamic Programming': pick('recursion'),
};

export const getVisualizersForLearnTopic = (topicId: string): VisualizerLink[] => LEARN_TOPIC_VISUALIZERS[topicId] ?? [];
export const getVisualizersForProblemTopic = (topic: string): VisualizerLink[] => PROBLEM_TOPIC_VISUALIZERS[topic] ?? [];
