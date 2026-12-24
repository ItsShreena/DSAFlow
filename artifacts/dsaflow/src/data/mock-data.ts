export type Difficulty = 'Easy' | 'Medium' | 'Hard';

/** The one shared mapping from difficulty to its badge color class — used across every page that renders a difficulty badge. */
export const DIFFICULTY_BADGE_CLASS: Record<Difficulty, string> = {
  Easy: 'badge-teal',
  Medium: 'badge-amber',
  Hard: 'badge-red',
};
export type LearnTopic = {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  lessons: number;
  problems: number;
  progress: number;
  icon: string;
};

export type Lesson = {
  id: string;
  title: string;
  concept: string;
  keyPoints: string[];
  example: { title: string; code: string; explanation: string };
  complexity: { time: string; space: string };
  patterns: string[];
};

export const topics = [
  { id: 'arrays', title: 'Arrays & Strings', description: 'Build fluency with the structures behind most interview questions.', progress: 72, lessons: 18, completedLessons: 13, problemsSolved: 18, difficulty: 'Easy' as Difficulty, icon: 'brackets' },
  { id: 'linked-lists', title: 'Linked Lists', description: 'Pointers, reversal patterns, and the art of moving through nodes.', progress: 48, lessons: 12, completedLessons: 6, problemsSolved: 9, difficulty: 'Medium' as Difficulty, icon: 'link' },
  { id: 'stacks-queues', title: 'Stacks & Queues', description: 'Model order, history, and the data structures that power it.', progress: 35, lessons: 10, completedLessons: 4, problemsSolved: 7, difficulty: 'Easy' as Difficulty, icon: 'layers' },
  { id: 'trees', title: 'Trees & BSTs', description: 'Traverse, compare, and reason about hierarchical data.', progress: 24, lessons: 16, completedLessons: 4, problemsSolved: 5, difficulty: 'Medium' as Difficulty, icon: 'network' },
  { id: 'graphs', title: 'Graphs', description: 'Map relationships with BFS, DFS, and shortest paths.', progress: 12, lessons: 15, completedLessons: 2, problemsSolved: 3, difficulty: 'Hard' as Difficulty, icon: 'share' },
  { id: 'dynamic-programming', title: 'Dynamic Programming', description: 'Turn a big problem into a sequence of smaller decisions.', progress: 6, lessons: 20, completedLessons: 1, problemsSolved: 0, difficulty: 'Hard' as Difficulty, icon: 'grid' },
];

export const learnTopics: LearnTopic[] = [
  { id: 'arrays', title: 'Arrays', description: 'Build a strong base with indexing, traversal, and in-place transformations.', difficulty: 'Easy', lessons: 4, problems: 12, progress: 72, icon: 'brackets' },
  { id: 'strings', title: 'Strings', description: 'Learn the patterns behind parsing, matching, and transforming text.', difficulty: 'Easy', lessons: 3, problems: 10, progress: 58, icon: 'type' },
  { id: 'hashing', title: 'Hashing', description: 'Trade space for speed with maps, sets, and frequency counting.', difficulty: 'Easy', lessons: 4, problems: 11, progress: 45, icon: 'hash' },
  { id: 'two-pointers', title: 'Two Pointers', description: 'Move through sequences with coordinated pointers and clear invariants.', difficulty: 'Medium', lessons: 3, problems: 9, progress: 38, icon: 'pointers' },
  { id: 'sliding-window', title: 'Sliding Window', description: 'Maintain a changing range to solve subarray and substring problems.', difficulty: 'Medium', lessons: 3, problems: 8, progress: 64, icon: 'window' },
  { id: 'stack', title: 'Stack', description: 'Use last-in-first-out thinking for nested, ordered, and undoable work.', difficulty: 'Easy', lessons: 4, problems: 9, progress: 31, icon: 'layers' },
  { id: 'queue', title: 'Queue', description: 'Process data in order and model fair, breadth-first exploration.', difficulty: 'Easy', lessons: 3, problems: 7, progress: 22, icon: 'list' },
  { id: 'linked-list', title: 'Linked List', description: 'Build pointer fluency through nodes, links, and list transformations.', difficulty: 'Medium', lessons: 4, problems: 10, progress: 48, icon: 'link' },
  { id: 'binary-tree', title: 'Binary Tree', description: 'Traverse hierarchical data and reason about recursive structure.', difficulty: 'Medium', lessons: 4, problems: 14, progress: 24, icon: 'tree' },
  { id: 'binary-search-tree', title: 'Binary Search Tree', description: 'Keep ordered data searchable through left, root, and right relationships.', difficulty: 'Medium', lessons: 3, problems: 8, progress: 18, icon: 'binary' },
  { id: 'heap', title: 'Heap / Priority Queue', description: 'Always retrieve the highest-priority item with structured ordering.', difficulty: 'Medium', lessons: 4, problems: 9, progress: 14, icon: 'heap' },
  { id: 'trie', title: 'Trie', description: 'Represent words as prefixes for fast search and autocomplete.', difficulty: 'Medium', lessons: 3, problems: 6, progress: 8, icon: 'grid' },
  { id: 'graph', title: 'Graph', description: 'Map relationships with BFS, DFS, shortest paths, and connectivity.', difficulty: 'Hard', lessons: 5, problems: 15, progress: 12, icon: 'network' },
  { id: 'greedy', title: 'Greedy', description: 'Make locally optimal choices and prove when they lead to the answer.', difficulty: 'Medium', lessons: 4, problems: 11, progress: 10, icon: 'sparkles' },
  { id: 'backtracking', title: 'Backtracking', description: 'Explore choices systematically and undo decisions when paths close.', difficulty: 'Hard', lessons: 4, problems: 10, progress: 6, icon: 'undo' },
  { id: 'dynamic-programming', title: 'Dynamic Programming', description: 'Turn repeated subproblems into efficient, reusable decisions.', difficulty: 'Hard', lessons: 6, problems: 18, progress: 6, icon: 'brain' },
  { id: 'recursion', title: 'Recursion', description: 'Break a problem into smaller versions of itself with confidence.', difficulty: 'Medium', lessons: 3, problems: 8, progress: 18, icon: 'repeat' },
];

export const problems = [
  { id: 'two-sum', number: '001', title: 'Two Sum', topic: 'Arrays', difficulty: 'Easy' as Difficulty, acceptance: '52.4%', solved: true, time: '18 min' },
  { id: 'valid-parentheses', number: '020', title: 'Valid Parentheses', topic: 'Stacks', difficulty: 'Easy' as Difficulty, acceptance: '41.8%', solved: true, time: '14 min' },
  { id: 'best-time-stock', number: '121', title: 'Best Time to Buy and Sell Stock', topic: 'Arrays', difficulty: 'Easy' as Difficulty, acceptance: '54.1%', solved: false, time: '—' },
  { id: 'longest-substring', number: '003', title: 'Longest Substring Without Repeating Characters', topic: 'Sliding Window', difficulty: 'Medium' as Difficulty, acceptance: '37.2%', solved: false, time: '—' },
  { id: 'binary-tree-level', number: '102', title: 'Binary Tree Level Order Traversal', topic: 'Trees', difficulty: 'Medium' as Difficulty, acceptance: '69.5%', solved: false, time: '—' },
  { id: 'course-schedule', number: '207', title: 'Course Schedule', topic: 'Graphs', difficulty: 'Medium' as Difficulty, acceptance: '48.9%', solved: false, time: '—' },
  { id: 'trapping-rain', number: '042', title: 'Trapping Rain Water', topic: 'Two Pointers', difficulty: 'Hard' as Difficulty, acceptance: '64.7%', solved: false, time: '—' },
  { id: 'edit-distance', number: '072', title: 'Edit Distance', topic: 'Dynamic Programming', difficulty: 'Hard' as Difficulty, acceptance: '57.4%', solved: false, time: '—' },
];

export const recommendedProblems = [
  { id: 'best-time-stock', title: 'Best Time to Buy and Sell Stock', topic: 'Arrays', difficulty: 'Easy' as Difficulty, estimatedTime: '20 min', solved: false },
  { id: 'valid-anagram', title: 'Valid Anagram', topic: 'Hashing', difficulty: 'Easy' as Difficulty, estimatedTime: '15 min', solved: true },
  { id: 'longest-substring', title: 'Longest Substring Without Repeating Characters', topic: 'Sliding Window', difficulty: 'Medium' as Difficulty, estimatedTime: '25 min', solved: false },
  { id: 'binary-tree-level', title: 'Binary Tree Level Order Traversal', topic: 'Trees', difficulty: 'Medium' as Difficulty, estimatedTime: '30 min', solved: false },
  { id: 'course-schedule', title: 'Course Schedule', topic: 'Graphs', difficulty: 'Medium' as Difficulty, estimatedTime: '35 min', solved: false },
];

export const weakAreas = [
  { id: 'dynamic-programming', title: 'Dynamic Programming', reason: 'Only 6% complete', progress: 6, action: 'Start with the basics' },
  { id: 'graphs', title: 'Graphs', reason: '3 problems solved', progress: 12, action: 'Practice traversal patterns' },
  { id: 'trees', title: 'Trees & BSTs', reason: '24% topic mastery', progress: 24, action: 'Review core traversals' },
];

const detailedLessons: Record<string, Lesson[]> = {
  arrays: [
    {
      id: 'arrays-fundamentals',
      title: 'Array fundamentals',
      concept: 'An array stores values in contiguous memory, which gives you constant-time access when you know an index. Most interview problems start by asking you to scan, rearrange, or combine those values efficiently.',
      keyPoints: ['Indices start at 0 in most languages.', 'Reading or updating a known index is O(1).', 'A full scan is O(n); nested scans often become O(n²).'],
      example: { title: 'Find the largest value', code: 'let largest = nums[0];\\nfor (const value of nums) {\\n  largest = Math.max(largest, value);\\n}', explanation: 'Keep one piece of state while scanning once. The current best answer is always available for the next comparison.' },
      complexity: { time: 'O(n)', space: 'O(1)' },
      patterns: ['Linear scan', 'Running minimum / maximum', 'In-place updates'],
    },
    {
      id: 'arrays-prefix-sums',
      title: 'Prefix sums',
      concept: 'A prefix sum stores the total from the beginning of an array through each index. Once built, any contiguous range sum can be answered by subtracting two prefix values.',
      keyPoints: ['Build the prefix array in one pass.', 'Range sum from left to right is prefix[right] - prefix[left - 1].', 'Prefix structures turn repeated range work into constant-time queries.'],
      example: { title: 'Range sum query', code: 'const prefix = [0];\\nfor (const value of nums) {\\n  prefix.push(prefix.at(-1)! + value);\\n}\\nconst rangeSum = prefix[right + 1] - prefix[left];', explanation: 'The leading zero keeps the formula consistent even when the range begins at index 0.' },
      complexity: { time: 'O(n) build, O(1) query', space: 'O(n)' },
      patterns: ['Prefix sums', 'Difference arrays', 'Frequency arrays'],
    },
    {
      id: 'arrays-two-dimensional',
      title: 'In-place transformations',
      concept: 'Many array problems ask you to change the input without allocating a second array. Use indices to mark the portion already processed and the next position to write.',
      keyPoints: ['Separate read and write positions when filtering.', 'Swap values when order can change.', 'Clarify whether the output must preserve order.'],
      example: { title: 'Move zeroes to the end', code: 'let write = 0;\\nfor (const value of nums) {\\n  if (value !== 0) nums[write++] = value;\\n}\\nwhile (write < nums.length) nums[write++] = 0;', explanation: 'The write pointer marks the next location for a non-zero value while preserving the relative order of useful values.' },
      complexity: { time: 'O(n)', space: 'O(1)' },
      patterns: ['Read / write pointers', 'Swap and partition', 'Stable compaction'],
    },
  ],
  'two-pointers': [
    {
      id: 'two-pointers-invariant',
      title: 'The two-pointer invariant',
      concept: 'Two pointers let you reason about two positions at once. The key is to define what each pointer represents and why moving one pointer cannot discard a valid answer.',
      keyPoints: ['Write down the invariant before coding.', 'Move the pointer that cannot improve the current state.', 'Sorted input often makes pointer movement predictable.'],
      example: { title: 'Pair sum in a sorted array', code: 'let left = 0;\\nlet right = nums.length - 1;\\nwhile (left < right) {\\n  const sum = nums[left] + nums[right];\\n  if (sum === target) return [left, right];\\n  if (sum < target) left++;\\n  else right--;\\n}', explanation: 'If the sum is too small, increasing the left value is the only move that can help. If it is too large, move right.' },
      complexity: { time: 'O(n)', space: 'O(1)' },
      patterns: ['Opposite ends', 'Fast and slow pointers', 'Read / write pointers'],
    },
    {
      id: 'two-pointers-compaction',
      title: 'Partition and compaction',
      concept: 'A slow pointer can mark the boundary of a valid region while a fast pointer explores every value. This is useful for removing duplicates, filtering values, and partitioning data in place.',
      keyPoints: ['Fast pointer explores; slow pointer records.', 'Only write when the next value belongs in the output region.', 'Return the slow pointer as the new logical length when needed.'],
      example: { title: 'Remove duplicates', code: 'let write = 1;\\nfor (let read = 1; read < nums.length; read++) {\\n  if (nums[read] !== nums[read - 1]) {\\n    nums[write++] = nums[read];\\n  }\\n}\\nreturn write;', explanation: 'The sorted input means comparing with the previous value is enough to detect a new unique element.' },
      complexity: { time: 'O(n)', space: 'O(1)' },
      patterns: ['Sorted deduplication', 'Stable filtering', 'Partitioning'],
    },
  ],
  'sliding-window': [
    {
      id: 'sliding-window-basics',
      title: 'Window fundamentals',
      concept: 'A sliding window represents a contiguous range with a left and right boundary. Expand the right side to include new data, then shrink from the left whenever the window violates a rule.',
      keyPoints: ['Keep the window state explicit.', 'Expand first, then restore validity.', 'Each pointer moves forward at most n times.'],
      example: { title: 'Longest subarray under a limit', code: 'let left = 0;\\nlet total = 0;\\nfor (let right = 0; right < nums.length; right++) {\\n  total += nums[right];\\n  while (total > limit) total -= nums[left++];\\n  best = Math.max(best, right - left + 1);\\n}', explanation: 'The while loop restores the constraint before measuring the current valid window.' },
      complexity: { time: 'O(n)', space: 'O(1)' },
      patterns: ['Variable-size windows', 'Frequency maps', 'Constraint restoration'],
    },
    {
      id: 'sliding-window-substrings',
      title: 'Unique substring windows',
      concept: 'For substring problems, a set or map tracks which characters are inside the current window. When a duplicate appears, move the left boundary past its previous position.',
      keyPoints: ['Store the latest index for each character.', 'Jump left instead of removing one item at a time.', 'Never move the left pointer backward.'],
      example: { title: 'Longest substring without repeats', code: 'const lastSeen = new Map();\\nlet left = 0;\\nfor (let right = 0; right < text.length; right++) {\\n  if (lastSeen.has(text[right])) {\\n    left = Math.max(left, lastSeen.get(text[right])! + 1);\\n  }\\n  lastSeen.set(text[right], right);\\n}', explanation: 'The map tells us the earliest safe position for the left edge after a repeated character.' },
      complexity: { time: 'O(n)', space: 'O(k)' },
      patterns: ['Last-seen index', 'At-most-k constraints', 'Frequency counts'],
    },
  ],
  'binary-tree': [
    {
      id: 'binary-tree-vocabulary',
      title: 'Tree vocabulary',
      concept: 'A binary tree is made of nodes where each node has at most two children. Thinking recursively about a node, its left subtree, and its right subtree makes many tree problems easier to decompose.',
      keyPoints: ['The root is the entry point.', 'A leaf has no children.', 'Height measures the longest downward path from a node.'],
      example: { title: 'Tree node shape', code: 'type Node = {\\n  value: number;\\n  left: Node | null;\\n  right: Node | null;\\n};', explanation: 'Every subtree has the same shape as the whole tree, which is why recursive definitions fit naturally.' },
      complexity: { time: 'O(1) per node', space: 'O(h) recursion stack' },
      patterns: ['Recursive decomposition', 'Base case at null', 'Subtree answers'],
    },
    {
      id: 'binary-tree-dfs',
      title: 'Depth-first traversals',
      concept: 'Depth-first search explores a branch before moving to the next one. Changing when you process the current node produces preorder, inorder, or postorder traversal.',
      keyPoints: ['Preorder: node, left, right.', 'Inorder: left, node, right.', 'Postorder: left, right, node.'],
      example: { title: 'Inorder traversal', code: 'function inorder(node) {\\n  if (!node) return;\\n  inorder(node.left);\\n  visit(node);\\n  inorder(node.right);\\n}', explanation: 'Inorder traversal of a binary search tree visits values in sorted order.' },
      complexity: { time: 'O(n)', space: 'O(h)' },
      patterns: ['Preorder', 'Inorder', 'Postorder'],
    },
    {
      id: 'binary-tree-bfs',
      title: 'Breadth-first traversal',
      concept: 'Breadth-first search visits nodes level by level using a queue. It is the right starting point for level-order output and shortest paths measured in edges.',
      keyPoints: ['Seed the queue with the root.', 'Process one queue length at a time for levels.', 'Add children after processing their parent.'],
      example: { title: 'Level-order traversal', code: 'const queue = [root];\\nwhile (queue.length) {\\n  const levelSize = queue.length;\\n  for (let i = 0; i < levelSize; i++) {\\n    const node = queue.shift()!;\\n    if (node.left) queue.push(node.left);\\n    if (node.right) queue.push(node.right);\\n  }\\n}', explanation: 'Capturing the queue length before the inner loop gives you a clean boundary for each level.' },
      complexity: { time: 'O(n)', space: 'O(w)' },
      patterns: ['Level order', 'Minimum depth', 'Queue frontier'],
    },
  ],
  recursion: [
    {
      id: 'recursion-model',
      title: 'Think in smaller versions',
      concept: 'A recursive solution solves a problem by trusting that a smaller version can be solved, then combining that result with the current choice. Every recursive function needs a base case and progress toward it.',
      keyPoints: ['Define the smallest valid input.', 'Make the input smaller on every call.', 'Combine the recursive answer with current work.'],
      example: { title: 'Factorial', code: 'function factorial(n) {\\n  if (n <= 1) return 1;\\n  return n * factorial(n - 1);\\n}', explanation: 'The base case stops the chain. Each call reduces n until that base case is reached.' },
      complexity: { time: 'O(n)', space: 'O(n) call stack' },
      patterns: ['Base case', 'Recursive case', 'Call stack'],
    },
    {
      id: 'recursion-backtracking',
      title: 'Choose, explore, undo',
      concept: 'Backtracking is recursion with a reversible choice. Add a candidate, explore the resulting state, and remove it before trying the next candidate.',
      keyPoints: ['Keep the current path separate from the available choices.', 'Undo mutations before returning.', 'Prune branches as soon as they cannot produce a valid answer.'],
      example: { title: 'Generate binary choices', code: 'function explore(path) {\\n  if (path.length === n) { answers.push(path); return; }\\n  explore(path + "0");\\n  explore(path + "1");\\n}', explanation: 'The recursive tree represents every sequence of choices, and the base case records complete paths.' },
      complexity: { time: 'O(2^n)', space: 'O(n)' },
      patterns: ['Decision tree', 'Backtracking', 'Pruning'],
    },
  ],
};

function placeholderLesson(topic: LearnTopic, index: number): Lesson {
  const titles = ['Core concepts', 'Common patterns', 'Interview practice', 'Review checklist', 'Advanced problems', 'Final recap'];
  return {
    id: `${topic.id}-lesson-${index + 1}`,
    title: titles[index] ?? `Lesson ${index + 1}`,
    concept: `${topic.title} is a core interview topic. This lesson will introduce the mental model, vocabulary, and implementation choices you need before moving on to timed problems.`,
    keyPoints: ['Start with the simplest definition.', 'Identify the operation that must be fast.', 'Practice the pattern on a small example before optimizing.'],
    example: { title: `${topic.title} example coming soon`, code: '// Your worked example will appear here.', explanation: 'Detailed lesson content for this topic will be added in the next learning pass.' },
    complexity: { time: 'Depends on the pattern', space: 'Depends on the pattern' },
    patterns: ['Concept overview', 'Pattern recognition', 'Interview application'],
  };
}

export function getLessonsForTopic(topicId: string): Lesson[] {
  const topic = learnTopics.find((item) => item.id === topicId);
  if (!topic) return [];
  return detailedLessons[topicId] ?? Array.from({ length: topic.lessons }, (_, index) => placeholderLesson(topic, index));
}

export const visualizers = [
  { id: 'array-pointers', title: 'Two Pointer Technique', description: 'Watch left and right pointers close in on a solution.', icon: 'scan' },
  { id: 'binary-search', title: 'Binary Search', description: 'See a sorted search space shrink one decision at a time.', icon: 'search' },
  { id: 'bfs', title: 'Breadth-First Search', description: 'Explore a graph layer by layer from a starting node.', icon: 'route' },
  { id: 'merge-sort', title: 'Merge Sort', description: 'Split, sort, and merge an array with every comparison visible.', icon: 'split' },
  { id: 'heap', title: 'Heap Operations', description: 'Understand how a priority queue keeps its promise.', icon: 'arrow-up' },
  { id: 'backtracking', title: 'Backtracking', description: 'Trace choices forward, then step back when a path closes.', icon: 'undo' },
];

export const weekActivity = [
  { day: 'M', minutes: 34 }, { day: 'T', minutes: 52 }, { day: 'W', minutes: 20 },
  { day: 'T', minutes: 68 }, { day: 'F', minutes: 44 }, { day: 'S', minutes: 83 }, { day: 'S', minutes: 31 },
];

export const mastery = [
  { name: 'Arrays', value: 78 }, { name: 'Strings', value: 65 }, { name: 'Stacks', value: 59 },
  { name: 'Linked Lists', value: 48 }, { name: 'Trees', value: 32 }, { name: 'Graphs', value: 21 },
];