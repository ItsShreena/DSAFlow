import type { TestCase } from '@/components/code-editor/code-editor-types';

export type ProblemExample = {
  input: string;
  output: string;
  explanation?: string;
};

export type ProblemDetail = {
  /** Matches an id in `problems` from mock-data.ts. */
  id: string;
  statement: string[];
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  /** Plain-language description of the intended technique — no code. Powers "Explain Approach". */
  approachSummary: string;
  /** A nudge toward the optimal technique, phrased for someone with a working-but-slow solution. Powers "Better Approach". */
  optimizationTip: string;
  starterCode: string;
  testCases: TestCase[];
  expectedComplexity: { time: string; space: string };
};

function makeTestCases(problemId: string, cases: Array<{ input: string; output: string; hidden?: boolean }>): TestCase[] {
  return cases.map((testCase, index) => ({
    id: `${problemId}-${index + 1}`,
    label: `Test case ${index + 1}`,
    input: testCase.input,
    expectedOutput: testCase.output,
    hidden: testCase.hidden,
  }));
}

export const problemDetails: Record<string, ProblemDetail> = {
  'two-sum': {
    id: 'two-sum',
    statement: [
      'Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target.',
      'You may assume each input has exactly one solution, and you may not use the same element twice. Return the answer in any order.',
    ],
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] == 9' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
      { input: 'nums = [3,3], target = 6', output: '[0,1]' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Exactly one valid answer exists.'],
    hints: [
      'A brute-force pair check is O(n^2). Can you trade space for speed?',
      'A HashMap lets you remember every value you have already seen, and the index it appeared at.',
      'For each number, check whether target minus that number is already in the map.',
    ],
    approachSummary: 'This is a classic "have I seen the complement before?" problem. As you scan the array once, ask for each number: is (target - this number) something I already passed? A hash map lets you answer that in constant time instead of rescanning the array.',
    optimizationTip: 'If your current solution compares every pair with two nested loops, that\'s O(n^2). Try storing each number and its index in a HashMap as you go — then each lookup for the complement is O(1), bringing the whole thing down to O(n).',
    starterCode: [
      'class Solution {',
      '    public int[] twoSum(int[] nums, int target) {',
      '        return new int[]{};',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('two-sum', [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
      { input: 'nums = [3,3], target = 6', output: '[0,1]' },
      { input: 'nums = [1,5,3,9], target = 12', output: '[1,3]', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
  },

  'valid-parentheses': {
    id: 'valid-parentheses',
    statement: [
      "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
      'A string is valid when every opening bracket is closed by the same type of bracket, and brackets close in the correct order.',
    ],
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 10^4', "s consists only of the characters '()[]{}'."],
    hints: [
      'Think about what data structure naturally matches "last opened, first closed."',
      'Push every opening bracket onto a stack. When you hit a closing bracket, compare it to the top of the stack.',
      'The string is invalid if you need to pop an empty stack, or if the stack is non-empty once the string ends.',
    ],
    approachSummary: 'Brackets close in the reverse order they open, which is exactly how a stack behaves — last in, first out. Walk the string once: push openers, and on a closer, check it matches whatever is currently on top of the stack.',
    optimizationTip: 'If you\'re not using a stack yet, that\'s the key structural change to make — comparing characters with fixed-offset indexing or counters won\'t generalize to nested/mixed bracket types. A stack already gets you the optimal O(n) time, O(n) space, so there isn\'t a faster approach beyond that — focus on getting the stack logic exactly right.',
    starterCode: [
      'class Solution {',
      '    public boolean isValid(String s) {',
      '        return false;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('valid-parentheses', [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
      { input: 's = "([)]"', output: 'false' },
      { input: 's = "{[]}"', output: 'true', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
  },

  'best-time-stock': {
    id: 'best-time-stock',
    statement: [
      'You are given an array prices where prices[i] is the price of a stock on day i.',
      'Choose a single day to buy and a later day to sell to maximize profit. Return the maximum profit, or 0 if no profit is possible.',
    ],
    examples: [
      { input: 'prices = [7,1,5,3,6,4]', output: '5', explanation: 'Buy on day 2 (price 1), sell on day 5 (price 6).' },
      { input: 'prices = [7,6,4,3,1]', output: '0', explanation: 'Prices only fall, so no transaction is profitable.' },
    ],
    constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
    hints: [
      'Track the lowest price seen so far as you scan from left to right.',
      'At each day, the best possible profit if you sold today is price[today] - lowestSoFar.',
      'One linear pass is enough — no nested loops required.',
    ],
    approachSummary: 'You only ever need to know the lowest price seen so far and the best profit you could lock in by selling today. Carry both forward as you scan once, left to right — no need to look back or compare every pair of days.',
    optimizationTip: 'If you\'re comparing every buy day against every sell day with nested loops, that\'s O(n^2). Instead track the minimum price seen so far in a single variable as you scan once — that gets you to O(n) time, O(1) space.',
    starterCode: [
      'class Solution {',
      '    public int maxProfit(int[] prices) {',
      '        return 0;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('best-time-stock', [
      { input: 'prices = [7,1,5,3,6,4]', output: '5' },
      { input: 'prices = [7,6,4,3,1]', output: '0' },
      { input: 'prices = [1,2]', output: '1' },
      { input: 'prices = [2,4,1,7]', output: '6', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(1)' },
  },

  'longest-substring': {
    id: 'longest-substring',
    statement: ['Given a string s, find the length of the longest substring without repeating characters.'],
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc".' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3', explanation: 'The answer is "wke".' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols, and spaces.'],
    hints: [
      'Keep a sliding window that always contains unique characters.',
      'A set (or a map from character to last-seen index) tells you when the window has a repeat.',
      'When you find a repeat, shrink the window from the left until the repeat is gone, then keep growing.',
    ],
    approachSummary: 'Grow a window over the string from the left, and shrink it from the left only when you hit a character already inside the window. A set or a map from character to its last index tells you instantly whether the window currently contains a repeat.',
    optimizationTip: 'If you\'re re-checking every substring from scratch (nested loops), that\'s O(n^2) or worse. A sliding window that only moves forward — expanding on new characters, contracting on repeats — visits each character a bounded number of times, giving O(n).',
    starterCode: [
      'class Solution {',
      '    public int lengthOfLongestSubstring(String s) {',
      '        return 0;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('longest-substring', [
      { input: 's = "abcabcbb"', output: '3' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3' },
      { input: 's = ""', output: '0', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(min(n, charset))' },
  },

  'binary-tree-level': {
    id: 'binary-tree-level',
    statement: [
      "Given the root of a binary tree, return the level order traversal of its nodes' values — left to right, level by level.",
      'TreeNode is provided by the judge with fields: int val; TreeNode left; TreeNode right;',
    ],
    examples: [
      { input: 'root = [3,9,20,null,null,15,7]', output: '[[3],[9,20],[15,7]]' },
      { input: 'root = [1]', output: '[[1]]' },
      { input: 'root = []', output: '[]' },
    ],
    constraints: ['The number of nodes is in the range [0, 2000].', '-1000 <= Node.val <= 1000'],
    hints: [
      'Breadth-first traversal naturally visits a tree level by level.',
      'A queue lets you fully process one level before starting the next.',
      "Record how many nodes are in the queue at the start of a level — that's exactly how many belong to it.",
    ],
    approachSummary: 'A level-by-level traversal is breadth-first search. Keep a queue of nodes to visit; before processing a level, note the queue\'s current size — that count tells you exactly how many nodes belong to this level before the next one starts arriving.',
    optimizationTip: 'A recursive depth-first approach can also collect levels (by passing the current depth down), but a queue-based BFS is usually the more natural fit here and keeps you at the optimal O(n) time, O(n) space — you visit every node exactly once either way.',
    starterCode: [
      'class Solution {',
      '    public List<List<Integer>> levelOrder(TreeNode root) {',
      '        return new ArrayList<>();',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('binary-tree-level', [
      { input: 'root = [3,9,20,null,null,15,7]', output: '[[3],[9,20],[15,7]]' },
      { input: 'root = [1]', output: '[[1]]' },
      { input: 'root = []', output: '[]' },
      { input: 'root = [1,2,3,4,null,null,5]', output: '[[1],[2,3],[4,5]]', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
  },

  'course-schedule': {
    id: 'course-schedule',
    statement: [
      'There are numCourses courses labeled 0 to numCourses - 1. You are given prerequisites where prerequisites[i] = [a, b] means course b must be taken before course a.',
      'Return true if it is possible to finish all courses, i.e. the prerequisite graph contains no cycle.',
    ],
    examples: [
      { input: 'numCourses = 2, prerequisites = [[1,0]]', output: 'true' },
      { input: 'numCourses = 2, prerequisites = [[1,0],[0,1]]', output: 'false', explanation: 'Course 0 needs course 1, and course 1 needs course 0 — a cycle.' },
    ],
    constraints: ['1 <= numCourses <= 2000', '0 <= prerequisites.length <= 5000'],
    hints: [
      'This is cycle detection on a directed graph.',
      "Kahn's algorithm (repeatedly removing nodes with in-degree 0) finishes only if there is no cycle.",
      'Alternatively, DFS with a "currently visiting" marker on the active path will expose any back-edge.',
    ],
    approachSummary: 'Reframe this as graph cycle detection: each course is a node, each prerequisite is a directed edge. If you can order all the nodes so every edge points forward (a topological order), there\'s no cycle and you can finish everything.',
    optimizationTip: 'If you\'re trying to brute-force every possible course order, that explodes combinatorially. Kahn\'s algorithm (repeatedly removing courses with no remaining prerequisites) or DFS with a "currently on this path" marker both detect cycles in O(V + E) — linear in the size of the graph.',
    starterCode: [
      'class Solution {',
      '    public boolean canFinish(int numCourses, int[][] prerequisites) {',
      '        return true;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('course-schedule', [
      { input: 'numCourses = 2, prerequisites = [[1,0]]', output: 'true' },
      { input: 'numCourses = 2, prerequisites = [[1,0],[0,1]]', output: 'false' },
      { input: 'numCourses = 3, prerequisites = [[1,0],[2,1]]', output: 'true' },
      { input: 'numCourses = 4, prerequisites = [[1,0],[2,1],[3,2],[1,3]]', output: 'false', hidden: true },
    ]),
    expectedComplexity: { time: 'O(V + E)', space: 'O(V + E)' },
  },

  'trapping-rain': {
    id: 'trapping-rain',
    statement: [
      'Given n non-negative integers representing an elevation map where each bar has width 1, compute how much rainwater it can trap after raining.',
    ],
    examples: [
      { input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' },
      { input: 'height = [4,2,0,3,2,5]', output: '9' },
    ],
    constraints: ['1 <= height.length <= 2 * 10^4', '0 <= height[i] <= 10^5'],
    hints: [
      'The water trapped above any bar is limited by the shorter of the tallest bar to its left and to its right.',
      'Precomputing a left-max and right-max array solves it in O(n) time and O(n) space.',
      'Two pointers moving inward from both ends get you the same answer in O(1) extra space.',
    ],
    approachSummary: 'Water sitting above any bar is capped by the shorter of the tallest wall to its left and the tallest wall to its right. If you know both of those for every position, the trapped water at that position is just the smaller wall minus the bar\'s own height.',
    optimizationTip: 'Precomputed left-max/right-max arrays get you O(n) time but use O(n) extra space. Two pointers starting from both ends — always advancing the side with the smaller max — get the same O(n) time in O(1) extra space, since you never need to store the whole array of maxes.',
    starterCode: [
      'class Solution {',
      '    public int trap(int[] height) {',
      '        return 0;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('trapping-rain', [
      { input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' },
      { input: 'height = [4,2,0,3,2,5]', output: '9' },
      { input: 'height = [1,1,1]', output: '0' },
      { input: 'height = [5,4,1,2]', output: '1', hidden: true },
    ]),
    expectedComplexity: { time: 'O(n)', space: 'O(1)' },
  },

  'edit-distance': {
    id: 'edit-distance',
    statement: [
      'Given two strings word1 and word2, return the minimum number of operations (insert one character, delete one character, or replace one character) required to convert word1 into word2.',
    ],
    examples: [
      { input: 'word1 = "horse", word2 = "ros"', output: '3' },
      { input: 'word1 = "intention", word2 = "execution"', output: '5' },
    ],
    constraints: ['0 <= word1.length, word2.length <= 500', 'word1 and word2 consist of lowercase English letters.'],
    hints: [
      'Define dp[i][j] as the edit distance between the first i characters of word1 and the first j characters of word2.',
      'If the current characters match, dp[i][j] = dp[i-1][j-1] — no operation needed.',
      'Otherwise dp[i][j] = 1 + min(insert, delete, replace) using the three neighboring subproblems.',
    ],
    approachSummary: 'Build a table where dp[i][j] is the edit distance between the first i characters of word1 and the first j characters of word2. Matching characters carry the answer forward for free; a mismatch costs one operation plus the best of the three neighboring subproblems.',
    optimizationTip: 'A naive recursive solution without memoization re-solves the same subproblems exponentially many times. Filling the dp table bottom-up (or memoizing the recursion) brings it down to O(m*n) time — that\'s the standard target for this problem.',
    starterCode: [
      'class Solution {',
      '    public int minDistance(String word1, String word2) {',
      '        return 0;',
      '    }',
      '}',
    ].join('\n'),
    testCases: makeTestCases('edit-distance', [
      { input: 'word1 = "horse", word2 = "ros"', output: '3' },
      { input: 'word1 = "intention", word2 = "execution"', output: '5' },
      { input: 'word1 = "", word2 = "abc"', output: '3' },
      { input: 'word1 = "abc", word2 = "abc"', output: '0', hidden: true },
    ]),
    expectedComplexity: { time: 'O(m * n)', space: 'O(m * n)' },
  },
};

export function getProblemDetail(problemId: string): ProblemDetail | undefined {
  return problemDetails[problemId];
}
