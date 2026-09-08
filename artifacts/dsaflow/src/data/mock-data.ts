export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export const topics = [
  { id: 'arrays', title: 'Arrays & Strings', description: 'Build fluency with the structures behind most interview questions.', progress: 72, lessons: 18, completedLessons: 13, problemsSolved: 18, difficulty: 'Easy' as Difficulty, icon: 'brackets' },
  { id: 'linked-lists', title: 'Linked Lists', description: 'Pointers, reversal patterns, and the art of moving through nodes.', progress: 48, lessons: 12, completedLessons: 6, problemsSolved: 9, difficulty: 'Medium' as Difficulty, icon: 'link' },
  { id: 'stacks-queues', title: 'Stacks & Queues', description: 'Model order, history, and the data structures that power it.', progress: 35, lessons: 10, completedLessons: 4, problemsSolved: 7, difficulty: 'Easy' as Difficulty, icon: 'layers' },
  { id: 'trees', title: 'Trees & BSTs', description: 'Traverse, compare, and reason about hierarchical data.', progress: 24, lessons: 16, completedLessons: 4, problemsSolved: 5, difficulty: 'Medium' as Difficulty, icon: 'network' },
  { id: 'graphs', title: 'Graphs', description: 'Map relationships with BFS, DFS, and shortest paths.', progress: 12, lessons: 15, completedLessons: 2, problemsSolved: 3, difficulty: 'Hard' as Difficulty, icon: 'share' },
  { id: 'dynamic-programming', title: 'Dynamic Programming', description: 'Turn a big problem into a sequence of smaller decisions.', progress: 6, lessons: 20, completedLessons: 1, problemsSolved: 0, difficulty: 'Hard' as Difficulty, icon: 'grid' },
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