import { Activity, DiscussPost, LeaderboardEntry, MockTest, PracticeSet, Problem, Submission, Topic, User } from './types';

// Current user
export const currentUser: User = {
  id: 'user-1',
  username: 'alexchen',
  email: 'alex@example.com',
  avatar: undefined,
  plan: 'pro',
  role: 'user',
  streak: 15,
  totalSolved: 127,
  easySolved: 52,
  mediumSolved: 58,
  hardSolved: 17,
  points: 2450,
  rank: 1247,
  createdAt: '2024-01-15',
};

// Topics
export const topics: Topic[] = [
  { id: 'arrays', name: 'Arrays', icon: '📊', problemCount: 45 },
  { id: 'strings', name: 'Strings', icon: '📝', problemCount: 38 },
  { id: 'linked-list', name: 'Linked List', icon: '🔗', problemCount: 22 },
  { id: 'trees', name: 'Trees', icon: '🌳', problemCount: 35 },
  { id: 'graphs', name: 'Graphs', icon: '🕸️', problemCount: 28 },
  { id: 'dp', name: 'Dynamic Programming', icon: '🧮', problemCount: 42 },
  { id: 'binary-search', name: 'Binary Search', icon: '🔍', problemCount: 18 },
  { id: 'two-pointers', name: 'Two Pointers', icon: '👆', problemCount: 15 },
  { id: 'sliding-window', name: 'Sliding Window', icon: '🪟', problemCount: 12 },
  { id: 'stack', name: 'Stack', icon: '📚', problemCount: 16 },
  { id: 'queue', name: 'Queue', icon: '📋', problemCount: 10 },
  { id: 'heap', name: 'Heap', icon: '⛰️', problemCount: 14 },
  { id: 'hash-table', name: 'Hash Table', icon: '#️⃣', problemCount: 30 },
  { id: 'recursion', name: 'Recursion', icon: '🔄', problemCount: 20 },
  { id: 'backtracking', name: 'Backtracking', icon: '↩️', problemCount: 18 },
  { id: 'greedy', name: 'Greedy', icon: '💰', problemCount: 22 },
  { id: 'bit-manipulation', name: 'Bit Manipulation', icon: '🔢', problemCount: 12 },
  { id: 'math', name: 'Math', icon: '➕', problemCount: 25 },
];

// Problems
export const problems: Problem[] = [
  {
    id: 'prob-1',
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    topics: ['arrays', 'hash-table'],
    acceptance: 49.2,
    likes: 45230,
    dislikes: 1456,
    status: 'solved',
    description: `Given an array of integers \`nums\` and an integer \`target\`, return *indices of the two numbers such that they add up to \`target\`*.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

You can return the answer in any order.`,
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].',
      },
      {
        input: 'nums = [3,2,4], target = 6',
        output: '[1,2]',
      },
      {
        input: 'nums = [3,3], target = 6',
        output: '[0,1]',
      },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.',
    ],
    hints: [
      'A brute force approach would be to iterate through each element x and check if there exists another value target - x.',
      'Can we reduce the time complexity using a hash table?',
    ],
    solution: `function twoSum(nums: number[], target: number): number[] {
  const map = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement)!, i];
    }
    map.set(nums[i], i);
  }
  return [];
}`,
    starterCode: {
      javascript: `function twoSum(nums, target) {
  // Your code here
}`,
      python: `def twoSum(nums: List[int], target: int) -> List[int]:
    # Your code here
    pass`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Your code here
    }
};`,
    },
    pattern: 'Hash Map',
approaches: [
  {
    id: 'two-sum-naive',
    level: 'naive',
    title: 'Brute Force (Try all pairs)',
    idea: 'Check every pair (i, j) and return if nums[i] + nums[j] == target.',
    steps: [
      'Loop i from 0..n-1',
      'Loop j from i+1..n-1',
      'If nums[i] + nums[j] == target => return [i, j]',
    ],
    time: 'O(n²)',
    space: 'O(1)',
    commonMistakes: ['Returning values instead of indices', 'Forgetting i<j'],
    followUps: ['Can you do it in O(n)?'],
  },
  {
    id: 'two-sum-best',
    level: 'best',
    title: 'HashMap (One Pass)',
    idea: 'Store seen numbers in a map from value → index. For each x, check if (target-x) was seen.',
    steps: [
      'Create an empty map: value → index',
      'For each index i and value x:',
      '  need = target - x',
      '  if map has need => return [map[need], i]',
      '  else store map[x] = i',
    ],
    time: 'O(n)',
    space: 'O(n)',
    commonMistakes: [
      'Storing before checking (can break when target=2*x)',
      'Overwriting indices incorrectly',
    ],
    edgeCases: ['Duplicate numbers', 'Negative numbers', 'Same value used twice'],
    followUps: [
      'What if array is sorted?',
      'How would you return all pairs?',
      'What if you can’t use extra space?',
    ],
    visualSteps: [
      { id: 's1', kind: 'text', text: 'Initialize an empty map: value → index.' },
      { id: 's2', kind: 'state', text: 'i=0, x=2. need=7. Map does not have 7. Store 2→0.', state: { i: 0, x: 2, need: 7, map: { 2: 0 } } },
      { id: 's3', kind: 'state', text: 'i=1, x=7. need=2. Map has 2→0. Answer is [0,1].', state: { i: 1, x: 7, need: 2, map: { 2: 0 }, answer: [0, 1] } },
    ],    
  },
],

  },
  {
    id: 'prob-2',
    slug: 'best-time-to-buy-and-sell-stock',
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    topics: ['arrays', 'dp'],
    acceptance: 54.1,
    likes: 23456,
    dislikes: 834,
    status: 'solved',
    description: `You are given an array \`prices\` where \`prices[i]\` is the price of a given stock on the \`i-th\` day.

You want to maximize your profit by choosing a **single day** to buy one stock and choosing a **different day in the future** to sell that stock.

Return *the maximum profit you can achieve from this transaction*. If you cannot achieve any profit, return \`0\`.`,
    examples: [
      {
        input: 'prices = [7,1,5,3,6,4]',
        output: '5',
        explanation: 'Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6-1 = 5.',
      },
      {
        input: 'prices = [7,6,4,3,1]',
        output: '0',
        explanation: 'In this case, no transactions are done and the max profit = 0.',
      },
    ],
    constraints: [
      '1 <= prices.length <= 10^5',
      '0 <= prices[i] <= 10^4',
    ],
    hints: [
      'Find the minimum price so far and calculate potential profit at each step.',
    ],
    starterCode: {
      javascript: `function maxProfit(prices) {
  // Your code here
}`,
      python: `def maxProfit(prices: List[int]) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-3',
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topics: ['strings', 'stack'],
    acceptance: 40.7,
    likes: 18234,
    dislikes: 912,
    status: 'attempted',
    description: `Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: [
      '1 <= s.length <= 10^4',
      's consists of parentheses only \'()[]{}\'.',
    ],
    hints: ['Use a stack to keep track of opening brackets.'],
    starterCode: {
      javascript: `function isValid(s) {
  // Your code here
}`,
      python: `def isValid(s: str) -> bool:
    # Your code here
    pass`,
      java: `class Solution {
    public boolean isValid(String s) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    bool isValid(string s) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-4',
    slug: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    topics: ['arrays', 'sorting'],
    acceptance: 45.8,
    likes: 16789,
    dislikes: 623,
    status: 'unsolved',
    description: `Given an array of \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all overlapping intervals, and return *an array of the non-overlapping intervals that cover all the intervals in the input*.`,
    examples: [
      {
        input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
        output: '[[1,6],[8,10],[15,18]]',
        explanation: 'Since intervals [1,3] and [2,6] overlap, merge them into [1,6].',
      },
      {
        input: 'intervals = [[1,4],[4,5]]',
        output: '[[1,5]]',
        explanation: 'Intervals [1,4] and [4,5] are considered overlapping.',
      },
    ],
    constraints: [
      '1 <= intervals.length <= 10^4',
      'intervals[i].length == 2',
      '0 <= start_i <= end_i <= 10^4',
    ],
    hints: ['Sort the intervals by their start time first.'],
    starterCode: {
      javascript: `function merge(intervals) {
  // Your code here
}`,
      python: `def merge(intervals: List[List[int]]) -> List[List[int]]:
    # Your code here
    pass`,
      java: `class Solution {
    public int[][] merge(int[][] intervals) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-5',
    slug: 'binary-tree-level-order-traversal',
    title: 'Binary Tree Level Order Traversal',
    difficulty: 'Medium',
    topics: ['trees', 'bfs'],
    acceptance: 62.3,
    likes: 12456,
    dislikes: 245,
    status: 'solved',
    description: `Given the \`root\` of a binary tree, return *the level order traversal of its nodes' values*. (i.e., from left to right, level by level).`,
    examples: [
      {
        input: 'root = [3,9,20,null,null,15,7]',
        output: '[[3],[9,20],[15,7]]',
      },
      { input: 'root = [1]', output: '[[1]]' },
      { input: 'root = []', output: '[]' },
    ],
    constraints: [
      'The number of nodes in the tree is in the range [0, 2000].',
      '-1000 <= Node.val <= 1000',
    ],
    hints: ['Use BFS with a queue.'],
    starterCode: {
      javascript: `function levelOrder(root) {
  // Your code here
}`,
      python: `def levelOrder(root: Optional[TreeNode]) -> List[List[int]]:
    # Your code here
    pass`,
      java: `class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-6',
    slug: 'detect-cycle-in-linked-list',
    title: 'Linked List Cycle',
    difficulty: 'Easy',
    topics: ['linked-list', 'two-pointers'],
    acceptance: 47.2,
    likes: 11234,
    dislikes: 1123,
    status: 'unsolved',
    description: `Given \`head\`, the head of a linked list, determine if the linked list has a cycle in it.

There is a cycle in a linked list if there is some node in the list that can be reached again by continuously following the \`next\` pointer.

Return \`true\` if there is a cycle in the linked list. Otherwise, return \`false\`.`,
    examples: [
      {
        input: 'head = [3,2,0,-4], pos = 1',
        output: 'true',
        explanation: 'There is a cycle in the linked list, where the tail connects to the 1st node.',
      },
      {
        input: 'head = [1,2], pos = 0',
        output: 'true',
      },
      {
        input: 'head = [1], pos = -1',
        output: 'false',
      },
    ],
    constraints: [
      'The number of nodes in the list is in the range [0, 10^4].',
      '-10^5 <= Node.val <= 10^5',
      'pos is -1 or a valid index in the linked-list.',
    ],
    hints: ['Use Floyd\'s cycle detection algorithm (fast and slow pointers).'],
    starterCode: {
      javascript: `function hasCycle(head) {
  // Your code here
}`,
      python: `def hasCycle(head: Optional[ListNode]) -> bool:
    # Your code here
    pass`,
      java: `public class Solution {
    public boolean hasCycle(ListNode head) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    bool hasCycle(ListNode *head) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-7',
    slug: 'top-k-frequent-elements',
    title: 'Top K Frequent Elements',
    difficulty: 'Medium',
    topics: ['arrays', 'hash-table', 'heap'],
    acceptance: 65.4,
    likes: 13567,
    dislikes: 512,
    status: 'unsolved',
    description: `Given an integer array \`nums\` and an integer \`k\`, return *the \`k\` most frequent elements*. You may return the answer in **any order**.`,
    examples: [
      { input: 'nums = [1,1,1,2,2,3], k = 2', output: '[1,2]' },
      { input: 'nums = [1], k = 1', output: '[1]' },
    ],
    constraints: [
      '1 <= nums.length <= 10^5',
      '-10^4 <= nums[i] <= 10^4',
      'k is in the range [1, the number of unique elements in the array].',
      'It is guaranteed that the answer is unique.',
    ],
    hints: ['Use a hash map to count frequencies, then use a heap or bucket sort.'],
    starterCode: {
      javascript: `function topKFrequent(nums, k) {
  // Your code here
}`,
      python: `def topKFrequent(nums: List[int], k: int) -> List[int]:
    # Your code here
    pass`,
      java: `class Solution {
    public int[] topKFrequent(int[] nums, int k) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-8',
    slug: 'coin-change',
    title: 'Coin Change',
    difficulty: 'Medium',
    topics: ['dp', 'bfs'],
    acceptance: 41.2,
    likes: 15678,
    dislikes: 378,
    status: 'attempted',
    description: `You are given an integer array \`coins\` representing coins of different denominations and an integer \`amount\` representing a total amount of money.

Return *the fewest number of coins that you need to make up that amount*. If that amount of money cannot be made up by any combination of the coins, return \`-1\`.

You may assume that you have an infinite number of each kind of coin.`,
    examples: [
      {
        input: 'coins = [1,2,5], amount = 11',
        output: '3',
        explanation: '11 = 5 + 5 + 1',
      },
      { input: 'coins = [2], amount = 3', output: '-1' },
      { input: 'coins = [1], amount = 0', output: '0' },
    ],
    constraints: [
      '1 <= coins.length <= 12',
      '1 <= coins[i] <= 2^31 - 1',
      '0 <= amount <= 10^4',
    ],
    hints: ['Use dynamic programming. dp[i] represents the minimum coins needed for amount i.'],
    starterCode: {
      javascript: `function coinChange(coins, amount) {
  // Your code here
}`,
      python: `def coinChange(coins: List[int], amount: int) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int coinChange(int[] coins, int amount) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-9',
    slug: 'longest-common-subsequence',
    title: 'Longest Common Subsequence',
    difficulty: 'Medium',
    topics: ['dp', 'strings'],
    acceptance: 58.9,
    likes: 10234,
    dislikes: 123,
    status: 'unsolved',
    description: `Given two strings \`text1\` and \`text2\`, return *the length of their longest **common subsequence***. If there is no common subsequence, return \`0\`.

A **subsequence** of a string is a new string generated from the original string with some characters (can be none) deleted without changing the relative order of the remaining characters.

A **common subsequence** of two strings is a subsequence that is common to both strings.`,
    examples: [
      {
        input: 'text1 = "abcde", text2 = "ace"',
        output: '3',
        explanation: 'The longest common subsequence is "ace" and its length is 3.',
      },
      { input: 'text1 = "abc", text2 = "abc"', output: '3' },
      { input: 'text1 = "abc", text2 = "def"', output: '0' },
    ],
    constraints: [
      '1 <= text1.length, text2.length <= 1000',
      'text1 and text2 consist of only lowercase English characters.',
    ],
    hints: ['Use 2D DP where dp[i][j] is LCS of text1[0..i-1] and text2[0..j-1].'],
    starterCode: {
      javascript: `function longestCommonSubsequence(text1, text2) {
  // Your code here
}`,
      python: `def longestCommonSubsequence(text1: str, text2: str) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int longestCommonSubsequence(String text1, String text2) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int longestCommonSubsequence(string text1, string text2) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-10',
    slug: 'number-of-islands',
    title: 'Number of Islands',
    difficulty: 'Medium',
    topics: ['graphs', 'dfs', 'bfs'],
    acceptance: 55.7,
    likes: 18901,
    dislikes: 445,
    status: 'solved',
    description: `Given an \`m x n\` 2D binary grid \`grid\` which represents a map of \`'1'\`s (land) and \`'0'\`s (water), return *the number of islands*.

An **island** is surrounded by water and is formed by connecting adjacent lands horizontally or vertically. You may assume all four edges of the grid are all surrounded by water.`,
    examples: [
      {
        input: `grid = [
  ["1","1","1","1","0"],
  ["1","1","0","1","0"],
  ["1","1","0","0","0"],
  ["0","0","0","0","0"]
]`,
        output: '1',
      },
      {
        input: `grid = [
  ["1","1","0","0","0"],
  ["1","1","0","0","0"],
  ["0","0","1","0","0"],
  ["0","0","0","1","1"]
]`,
        output: '3',
      },
    ],
    constraints: [
      'm == grid.length',
      'n == grid[i].length',
      '1 <= m, n <= 300',
      'grid[i][j] is \'0\' or \'1\'.',
    ],
    hints: ['Use DFS or BFS to mark visited cells.'],
    starterCode: {
      javascript: `function numIslands(grid) {
  // Your code here
}`,
      python: `def numIslands(grid: List[List[str]]) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int numIslands(char[][] grid) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        // Your code here
    }
};`,
    },
    
  },
  {
    id: 'prob-11',
    slug: 'dijkstra-shortest-path',
    title: 'Network Delay Time',
    difficulty: 'Hard',
    topics: ['graphs', 'heap'],
    acceptance: 51.2,
    likes: 6789,
    dislikes: 312,
    status: 'unsolved',
    description: `You are given a network of \`n\` nodes, labeled from \`1\` to \`n\`. You are also given \`times\`, a list of travel times as directed edges \`times[i] = (u_i, v_i, w_i)\`, where \`u_i\` is the source node, \`v_i\` is the target node, and \`w_i\` is the time it takes for a signal to travel from source to target.

We will send a signal from a given node \`k\`. Return *the **minimum** time it takes for all the \`n\` nodes to receive the signal*. If it is impossible for all the \`n\` nodes to receive the signal, return \`-1\`.`,
    examples: [
      {
        input: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2',
        output: '2',
      },
      { input: 'times = [[1,2,1]], n = 2, k = 1', output: '1' },
      { input: 'times = [[1,2,1]], n = 2, k = 2', output: '-1' },
    ],
    constraints: [
      '1 <= k <= n <= 100',
      '1 <= times.length <= 6000',
      'times[i].length == 3',
      '1 <= u_i, v_i <= n',
      'u_i != v_i',
      '0 <= w_i <= 100',
      'All the pairs (u_i, v_i) are unique.',
    ],
    hints: ['Use Dijkstra\'s algorithm to find shortest paths from node k.'],
    starterCode: {
      javascript: `function networkDelayTime(times, n, k) {
  // Your code here
}`,
      python: `def networkDelayTime(times: List[List[int]], n: int, k: int) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int networkDelayTime(int[][] times, int n, int k) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        // Your code here
    }
};`,
    },
  },
  {
    id: 'prob-12',
    slug: 'trapping-rain-water',
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    topics: ['arrays', 'two-pointers', 'dp', 'stack'],
    acceptance: 58.4,
    likes: 25678,
    dislikes: 378,
    status: 'unsolved',
    description: `Given \`n\` non-negative integers representing an elevation map where the width of each bar is \`1\`, compute how much water it can trap after raining.`,
    examples: [
      {
        input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]',
        output: '6',
        explanation: 'The elevation map is represented by array [0,1,0,2,1,0,1,3,2,1,2,1]. In this case, 6 units of rain water are being trapped.',
      },
      { input: 'height = [4,2,0,3,2,5]', output: '9' },
    ],
    constraints: [
      'n == height.length',
      '1 <= n <= 2 * 10^4',
      '0 <= height[i] <= 10^5',
    ],
    hints: ['For each position, water trapped = min(maxLeft, maxRight) - height[i].'],
    starterCode: {
      javascript: `function trap(height) {
  // Your code here
}`,
      python: `def trap(height: List[int]) -> int:
    # Your code here
    pass`,
      java: `class Solution {
    public int trap(int[] height) {
        // Your code here
    }
}`,
      cpp: `class Solution {
public:
    int trap(vector<int>& height) {
        // Your code here
    }
};`,
    },
    pattern: "Two Pointers",
approaches: [
  {
    id: "trap-best",
    level: "best",
    title: "Two Pointers (leftMax / rightMax)",
    idea:
      "Use two pointers and maintain leftMax/rightMax. Always move the pointer with the smaller boundary, because that side limits the water.",
    steps: [
      "Initialize l=0, r=n-1, leftMax=0, rightMax=0, water=0",
      "If height[l] <= height[r]: update leftMax and add (leftMax - height[l]) to water, then l++",
      "Else: update rightMax and add (rightMax - height[r]) to water, then r--",
    ],
    time: "O(n)",
    space: "O(1)",
    visualSteps: [
      {
        id: "s1",
        kind: "state",
        text: "Start: l at 0, r at last index. leftMax=0, rightMax=0, water=0",
        state: {
          array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
          pointers: { l: 0, r: 11 },
          highlightRange: { from: 0, to: 11 },
          notes: { leftMax: 0, rightMax: 0, water: 0 },
        },
      },
      {
        id: "s2",
        kind: "state",
        text: "height[l]=0 <= height[r]=1 → process left. leftMax=max(0,0)=0, water += 0-0=0, l++",
        state: {
          array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
          pointers: { l: 1, r: 11 },
          highlightRange: { from: 1, to: 11 },
          highlights: [1, 11],
          notes: { leftMax: 0, rightMax: 0, water: 0 },
        },
      },
      {
        id: "s3",
        kind: "state",
        text: "Now l=1. height[l]=1 <= height[r]=1 → process left. leftMax=max(0,1)=1, water += 1-1=0, l++",
        state: {
          array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
          pointers: { l: 2, r: 11 },
          highlightRange: { from: 2, to: 11 },
          highlights: [2, 11],
          notes: { leftMax: 1, rightMax: 0, water: 0 },
        },
      },
      {
        id: "s4",
        kind: "state",
        text: "l=2. height[l]=0 <= height[r]=1 → process left. leftMax=1, water += 1-0=1, l++",
        state: {
          array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
          pointers: { l: 3, r: 11 },
          highlightRange: { from: 3, to: 11 },
          highlights: [3, 11],
          notes: { leftMax: 1, rightMax: 0, water: 1 },
        },
      },
    ],
    commonMistakes: [
      "Moving the wrong pointer (must move the smaller boundary side)",
      "Forgetting to update leftMax/rightMax before adding water",
    ],
    followUps: [
      "Can you solve it using stack?",
      "Can you solve it using prefix/suffix max arrays?",
    ],
  },
],

  },
  {
    id: 'prob-sw-1',
    slug: 'max-sum-subarray-size-k',
    title: 'Maximum Sum Subarray of Size K',
    difficulty: 'Medium',
    topics: ['arrays', 'sliding-window'],
    acceptance: 62.1,
    likes: 12000,
    dislikes: 300,
    status: 'unsolved',
    description: `Given an array of integers and an integer k, find the maximum sum of any contiguous subarray of size k.`,
    examples: [
      { input: 'nums = [2,1,5,1,3,2], k = 3', output: '9', explanation: 'Subarray [5,1,3] has max sum = 9.' },
    ],
    constraints: ['1 <= nums.length <= 2 * 10^5', '-10^4 <= nums[i] <= 10^4', '1 <= k <= nums.length'],
    hints: ['Use a sliding window: compute sum of first k, then slide by removing left and adding right.'],
    starterCode: {
      javascript: `function maxSumSubarray(nums, k) {
    // Your code here
  }`,
      python: `def maxSumSubarray(nums, k):
      # Your code here
      pass`,
      java: `class Solution {
      public int maxSumSubarray(int[] nums, int k) {
          // Your code here
      }
  }`,
      cpp: `class Solution {
  public:
      int maxSumSubarray(vector<int>& nums, int k) {
          // Your code here
      }
  };`,
    },
    pattern: 'Sliding Window (Fixed)',
    approaches: [
      {
        id: 'sw-best',
        level: 'best',
        title: 'Fixed Sliding Window',
        idea: 'Keep a running sum of the current window of size k. Slide by subtracting the outgoing element and adding the incoming element.',
        steps: [
          'Compute sum of the first k elements.',
          'Track best = sum.',
          'For r from k to n-1: sum += nums[r] - nums[r-k], update best.',
        ],
        time: 'O(n)',
        space: 'O(1)',
        visualSteps: [
          {
            id: 'sw1',
            kind: 'state',
            text: 'Initialize window of size k=3: [2,1,5]. sum=8, best=8',
            state: {
              array: [2, 1, 5, 1, 3, 2],
              pointers: { l: 0, r: 2 },
              highlightRange: { from: 0, to: 2 },
              windowLabel: 'init (k=3)',
              notes: { sum: 8, best: 8 },
              highlights: [0, 1, 2],
            },
          },
          {
            id: 'sw2',
            kind: 'state',
            text: 'Slide: remove nums[0]=2, add nums[3]=1 → window [1,5,1]. sum=7, best=8',
            state: {
              array: [2, 1, 5, 1, 3, 2],
              pointers: { l: 1, r: 3 },
              highlightRange: { from: 1, to: 3 },
              windowLabel: '-2 +1',
              notes: { sum: 7, best: 8 },
              highlights: [1, 2, 3],
            },
          },
          {
            id: 'sw3',
            kind: 'state',
            text: 'Slide: remove nums[1]=1, add nums[4]=3 → window [5,1,3]. sum=9, best=9 ✅',
            state: {
              array: [2, 1, 5, 1, 3, 2],
              pointers: { l: 2, r: 4 },
              highlightRange: { from: 2, to: 4 },
              windowLabel: '-1 +3',
              notes: { sum: 9, best: 9 },
              highlights: [2, 3, 4],
            },
          },
          {
            id: 'sw4',
            kind: 'state',
            text: 'Slide: remove nums[2]=5, add nums[5]=2 → window [1,3,2]. sum=6, best=9',
            state: {
              array: [2, 1, 5, 1, 3, 2],
              pointers: { l: 3, r: 5 },
              highlightRange: { from: 3, to: 5 },
              windowLabel: '-5 +2',
              notes: { sum: 6, best: 9 },
              highlights: [3, 4, 5],
            },
          },
        ],
        commonMistakes: [
          'Recomputing window sum each time (O(nk))',
          'Off-by-one: wrong outgoing index (r-k)',
        ],
        followUps: [
          'How does this change for variable window problems?',
          'How do you handle constraints like “sum >= target”?',
        ],
      },
    ],
  },
  {
    id: 'prob-sw-var-1',
    slug: 'min-size-subarray-sum',
    title: 'Minimum Size Subarray Sum',
    difficulty: 'Medium',
    topics: ['arrays', 'sliding-window'],
    acceptance: 55.2,
    likes: 14000,
    dislikes: 400,
    status: 'unsolved',
    description: `
  Given an array of positive integers nums and a positive integer target,
  return the minimal length of a contiguous subarray whose sum is >= target.
  If no such subarray exists, return 0.
  `,
    examples: [
      {
        input: 'nums = [2,3,1,2,4,3], target = 7',
        output: '2',
        explanation: 'Subarray [4,3] has the minimal length = 2.',
      },
    ],
    constraints: [
      '1 <= nums.length <= 10^5',
      '1 <= nums[i] <= 10^4',
      '1 <= target <= 10^9',
    ],
    hints: [
      'Use a sliding window.',
      'Expand right pointer until sum >= target.',
      'Then shrink from left.',
    ],
    starterCode: {
      javascript: `function minSubArrayLen(target, nums) {
    // Your code here
  }`,
      python: `def minSubArrayLen(target, nums):
      # Your code here
      pass`,
      java: `class Solution {
      public int minSubArrayLen(int target, int[] nums) {
          // Your code here
      }
  }`,
      cpp: `class Solution {
  public:
      int minSubArrayLen(int target, vector<int>& nums) {
          // Your code here
      }
  };`,
    },
    pattern: 'Sliding Window (Variable)',
    approaches: [
      {
        id: 'sw-var-best',
        level: 'best',
        title: 'Variable Sliding Window',
        idea:
          'Expand the window until sum >= target. Then shrink from the left to minimize length while keeping sum >= target.',
        steps: [
          'Initialize l=0, sum=0, minLen=∞',
          'For r from 0..n-1: add nums[r] to sum',
          'While sum >= target: update minLen, subtract nums[l], l++',
        ],
        time: 'O(n)',
        space: 'O(1)',
        visualSteps: [
          {
            id: 'v1',
            kind: 'state',
            text: 'Start expanding window: r=0, sum=2 (<7)',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 0, r: 0 },
              highlightRange: { from: 0, to: 0 },
              windowLabel: 'expand',
              notes: { sum: 2, minLen: '∞', condition: 'sum < target' },
            },
          },
          {
            id: 'v2',
            kind: 'state',
            text: 'Expand: r=1, sum=5 (<7)',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 0, r: 1 },
              highlightRange: { from: 0, to: 1 },
              windowLabel: 'expand',
              notes: { sum: 5, minLen: '∞', condition: 'sum < target' },
            },
          },
          {
            id: 'v3',
            kind: 'state',
            text: 'Expand: r=3, sum=8 (>=7) → valid window',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 0, r: 3 },
              highlightRange: { from: 0, to: 3 },
              windowLabel: 'valid',
              notes: { sum: 8, minLen: 4, condition: 'sum >= target' },
              highlights: [0, 3],
            },
          },
          {
            id: 'v4',
            kind: 'state',
            text: 'Shrink from left: remove nums[0]=2, sum=6 (<7)',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 1, r: 3 },
              highlightRange: { from: 1, to: 3 },
              windowLabel: 'shrink',
              notes: { sum: 6, minLen: 4, condition: 'sum < target' },
            },
          },
          {
            id: 'v5',
            kind: 'state',
            text: 'Expand again: r=4, sum=10 (>=7) → valid',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 1, r: 4 },
              highlightRange: { from: 1, to: 4 },
              windowLabel: 'valid',
              notes: { sum: 10, minLen: 4, condition: 'sum >= target' },
            },
          },
          {
            id: 'v6',
            kind: 'state',
            text: 'Shrink: remove nums[1]=3 → sum=7 (>=7) → better minLen=3',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 2, r: 4 },
              highlightRange: { from: 2, to: 4 },
              windowLabel: 'shrink',
              notes: { sum: 7, minLen: 3, condition: 'sum >= target' },
            },
          },
          {
            id: 'v7',
            kind: 'state',
            text: 'Shrink: remove nums[2]=1 → sum=6 (<7). Stop shrinking.',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 3, r: 4 },
              highlightRange: { from: 3, to: 4 },
              windowLabel: 'invalid',
              notes: { sum: 6, minLen: 3, condition: 'sum < target' },
            },
          },
          {
            id: 'v8',
            kind: 'state',
            text: 'Final best window found: length = 2 ([4,3])',
            state: {
              array: [2, 3, 1, 2, 4, 3],
              pointers: { l: 4, r: 5 },
              highlightRange: { from: 4, to: 5 },
              windowLabel: 'answer',
              notes: { sum: 7, minLen: 2, condition: 'done' },
              highlights: [4, 5],
            },
          },
        ],
        commonMistakes: [
          'Shrinking before window becomes valid',
          'Not using while-loop for shrinking',
          'Assuming fixed window logic works here',
        ],
        followUps: [
          'What if nums can contain negative numbers?',
          'How does this change for longest subarray problems?',
        ],
      },
    ],
  },
  {
    id: 'prob-sw-freq-1',
    slug: 'longest-substring-without-repeating-characters',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    topics: ['strings', 'sliding-window', 'hashmap'],
    acceptance: 54.3,
    likes: 32000,
    dislikes: 1100,
    status: 'unsolved',
    description: `
  Given a string s, find the length of the longest substring
  without repeating characters.
  `,
    examples: [
      {
        input: 's = "abcabcbb"',
        output: '3',
        explanation: 'The answer is "abc", with the length of 3.',
      },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4'],
    hints: [
      'Use a sliding window with a frequency map.',
      'If a character repeats, shrink the window from the left.',
    ],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {
    // Your code here
  }`,
      python: `def lengthOfLongestSubstring(s):
      # Your code here
      pass`,
      java: `class Solution {
      public int lengthOfLongestSubstring(String s) {
          // Your code here
      }
  }`,
      cpp: `class Solution {
  public:
      int lengthOfLongestSubstring(string s) {
          // Your code here
      }
  };`,
    },
    pattern: 'Sliding Window (Frequency)',
    approaches: [
      {
        id: 'sw-freq-best',
        level: 'best',
        title: 'Sliding Window with Frequency Map',
        idea:
          'Expand right pointer and track frequency. If any character appears more than once, shrink from left until window is valid again.',
        steps: [
          'Initialize l=0, freq={}, maxLen=0',
          'Expand r and update freq[s[r]]',
          'While freq[s[r]] > 1: shrink l and update freq',
          'Update maxLen',
        ],
        time: 'O(n)',
        space: 'O(min(n, charset))',
        visualSteps: [
          {
            id: 'f1',
            kind: 'state',
            text: 'Add a. Window = "a"',
            state: {
              array: ['a', 'b', 'c', 'a', 'b', 'c', 'b', 'b'],
              pointers: { l: 0, r: 0 },
              highlightRange: { from: 0, to: 0 },
              freq: { a: 1 },
              windowLabel: 'valid',
              notes: { maxLen: 1, windowStatus: 'valid' },
            },
          },
          {
            id: 'f2',
            kind: 'state',
            text: 'Add b. Window = "ab"',
            state: {
              array: ['a', 'b', 'c', 'a', 'b', 'c', 'b', 'b'],
              pointers: { l: 0, r: 1 },
              highlightRange: { from: 0, to: 1 },
              freq: { a: 1, b: 1 },
              windowLabel: 'valid',
              notes: { maxLen: 2, windowStatus: 'valid' },
            },
          },
          {
            id: 'f3',
            kind: 'state',
            text: 'Add c. Window = "abc"',
            state: {
              array: ['a', 'b', 'c', 'a', 'b', 'c', 'b', 'b'],
              pointers: { l: 0, r: 2 },
              highlightRange: { from: 0, to: 2 },
              freq: { a: 1, b: 1, c: 1 },
              windowLabel: 'valid',
              notes: { maxLen: 3, windowStatus: 'valid' },
            },
          },
          {
            id: 'f4',
            kind: 'state',
            text: 'Add a → duplicate detected → shrink',
            state: {
              array: ['a', 'b', 'c', 'a', 'b', 'c', 'b', 'b'],
              pointers: { l: 1, r: 3 },
              highlightRange: { from: 1, to: 3 },
              freq: { a: 1, b: 1, c: 1 },
              windowLabel: 'shrink',
              notes: { maxLen: 3, windowStatus: 'valid' },
            },
          },
        ],
        commonMistakes: [
          'Shrinking only once instead of while-loop',
          'Using Set without removing left character',
        ],
        followUps: [
          'What if uppercase/lowercase both allowed?',
          'How would you modify this for at most k distinct characters?',
        ],
      },
    ],
  },
  {
    id: 'prob-sw-freq-2',
    slug: 'longest-substring-at-most-k-distinct',
    title: 'Longest Substring with At Most K Distinct Characters',
    difficulty: 'Medium',
    topics: ['strings', 'sliding-window', 'hashmap'],
    acceptance: 52.0,
    likes: 9800,
    dislikes: 420,
    status: 'unsolved',
    description: `
  Given a string s and an integer k, return the length of the longest substring
  that contains at most k distinct characters.
  `,
    examples: [
      { input: 's = "eceba", k = 2', output: '3', explanation: 'The answer is "ece" with length 3.' },
      { input: 's = "aa", k = 1', output: '2' },
    ],
    constraints: ['1 <= s.length <= 5 * 10^4', '0 <= k <= 50'],
    hints: [
      'Use a sliding window with a frequency map.',
      'Track distinctCount.',
      'If distinctCount > k, shrink from left until valid.',
    ],
    starterCode: {
      javascript: `function lengthOfLongestSubstringKDistinct(s, k) {
    // Your code here
  }`,
      python: `def lengthOfLongestSubstringKDistinct(s, k):
      # Your code here
      pass`,
      java: `class Solution {
      public int lengthOfLongestSubstringKDistinct(String s, int k) {
          // Your code here
      }
  }`,
      cpp: `class Solution {
  public:
      int lengthOfLongestSubstringKDistinct(string s, int k) {
          // Your code here
      }
  };`,
    },
    pattern: 'Sliding Window (Frequency + K Distinct)',
    approaches: [
      {
        id: 'sw-k-best',
        level: 'best',
        title: 'Frequency Map + Distinct Count',
        idea:
          'Expand r and add char to freq. If distinctCount exceeds k, shrink l until distinctCount <= k again. Track maxLen for valid windows.',
        steps: [
          'l=0, freq={}, distinct=0, maxLen=0',
          'For r in [0..n-1]: add s[r]; if freq becomes 1 -> distinct++',
          'While distinct > k: remove s[l]; if freq becomes 0 -> distinct--; l++',
          'Update maxLen with window length (r-l+1)',
        ],
        time: 'O(n)',
        space: 'O(min(n, charset))',
        visualSteps: [
          {
            id: 'k1',
            kind: 'state',
            text: 'Start. Add e. distinct=1 (<=k=2) ✅',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 0, r: 0 },
              highlightRange: { from: 0, to: 0 },
              freq: { e: 1 },
              windowLabel: 'valid',
              notes: { k: 2, distinct: 1, maxLen: 1, windowStatus: 'valid' },
            },
          },
          {
            id: 'k2',
            kind: 'state',
            text: 'Add c. distinct=2 (<=k) ✅ window="ec"',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 0, r: 1 },
              highlightRange: { from: 0, to: 1 },
              freq: { e: 1, c: 1 },
              windowLabel: 'valid',
              notes: { k: 2, distinct: 2, maxLen: 2, windowStatus: 'valid' },
            },
          },
          {
            id: 'k3',
            kind: 'state',
            text: 'Add e. distinct stays 2 ✅ window="ece" maxLen=3',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 0, r: 2 },
              highlightRange: { from: 0, to: 2 },
              freq: { e: 2, c: 1 },
              windowLabel: 'valid',
              notes: { k: 2, distinct: 2, maxLen: 3, windowStatus: 'valid' },
            },
          },
          {
            id: 'k4',
            kind: 'state',
            text: 'Add b → distinct=3 (>k) ❌ invalid. Start shrinking.',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 0, r: 3 },
              highlightRange: { from: 0, to: 3 },
              freq: { e: 2, c: 1, b: 1 },
              windowLabel: 'invalid',
              notes: { k: 2, distinct: 3, maxLen: 3, windowStatus: 'invalid' },
            },
          },
          {
            id: 'k5',
            kind: 'state',
            text: 'Shrink: remove e at l=0 → freq(e)=1, distinct still 3 (still invalid)',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 1, r: 3 },
              highlightRange: { from: 1, to: 3 },
              freq: { e: 1, c: 1, b: 1 },
              windowLabel: 'shrink (still invalid)',
              notes: { k: 2, distinct: 3, maxLen: 3, windowStatus: 'invalid' },
            },
          },
          {
            id: 'k6',
            kind: 'state',
            text: 'Shrink: remove c → freq(c)=0 so distinct=2 ✅ valid again. window="eb"',
            state: {
              array: ['e','c','e','b','a'],
              pointers: { l: 2, r: 3 },
              highlightRange: { from: 2, to: 3 },
              freq: { e: 1, b: 1 },
              windowLabel: 'valid',
              notes: { k: 2, distinct: 2, maxLen: 3, windowStatus: 'valid' },
            },
          },
        ],
        commonMistakes: [
          'Forgetting to decrement distinct when a freq hits 0',
          'Using if instead of while for shrinking',
        ],
        followUps: [
          'Now solve “at most 2 distinct” (same code).',
          'Can you do “exactly K distinct”?',
        ],
      },
    ],
  },
  {
    id: 'prob-sw-exactk-1',
    slug: 'subarrays-with-k-different-integers',
    title: 'Subarrays With K Different Integers',
    difficulty: 'Hard',
    topics: ['arrays', 'sliding-window', 'hashmap'],
    acceptance: 50.3,
    likes: 9500,
    dislikes: 220,
    status: 'unsolved',
    description: `
  Given an integer array nums and an integer k, return the number of good subarrays.
  A good subarray is a contiguous subarray that contains exactly k distinct integers.
  `,
    examples: [
      { input: 'nums = [1,2,1,2,3], k = 2', output: '7' },
      { input: 'nums = [1,2,1,3,4], k = 3', output: '3' },
    ],
    constraints: ['1 <= nums.length <= 2 * 10^4', '1 <= nums[i] <= nums.length', '1 <= k <= nums.length'],
    hints: [
      'Count subarrays with at most K distinct.',
      'Answer = atMost(K) - atMost(K-1).',
    ],
    starterCode: {
      javascript: `function subarraysWithKDistinct(nums, k) {
    // Your code here
  }`,
      python: `def subarraysWithKDistinct(nums, k):
      # Your code here
      pass`,
      java: `class Solution {
      public int subarraysWithKDistinct(int[] nums, int k) {
          // Your code here
      }
  }`,
      cpp: `class Solution {
  public:
      int subarraysWithKDistinct(vector<int>& nums, int k) {
          // Your code here
      }
  };`,
    },
    pattern: 'Sliding Window (Exactly K via atMost)',
    approaches: [
      {
        id: 'exactk-best',
        level: 'best',
        title: 'Exactly K = atMost(K) - atMost(K-1)',
        idea:
          'Count subarrays with at most K distinct. Do the same for K-1. Their difference gives exactly K distinct.',
        steps: [
          'Implement helper atMost(K): sliding window counting subarrays ending at r.',
          'For each r: expand, shrink while distinct>K.',
          'Add (r-l+1) to answer.',
          'Return atMost(K) - atMost(K-1).',
        ],
        time: 'O(n)',
        space: 'O(n) worst-case',
        visualSteps: [
          {
            id: 'e1',
            kind: 'state',
            text: 'We compute: exactlyK = atMost(2) - atMost(1)',
            state: {
              array: [1, 2, 1, 2, 3],
              notes: { k: 2, formula: 'atMost(2) - atMost(1)' },
            },
          },
          {
            id: 'e2',
            kind: 'state',
            text: 'atMost(2): expand r=0 => [1]. distinct=1. add (r-l+1)=1',
            state: {
              array: [1, 2, 1, 2, 3],
              pointers: { l: 0, r: 0 },
              highlightRange: { from: 0, to: 0 },
              freq: { '1': 1 },
              windowLabel: 'atMost(2) valid',
              notes: { mode: 'atMost(2)', distinct: 1, add: 1, total: 1 },
            },
          },
          {
            id: 'e3',
            kind: 'state',
            text: 'atMost(2): expand r=1 => [1,2]. distinct=2. add 2 (subarrays ending at r)',
            state: {
              array: [1, 2, 1, 2, 3],
              pointers: { l: 0, r: 1 },
              highlightRange: { from: 0, to: 1 },
              freq: { '1': 1, '2': 1 },
              windowLabel: 'atMost(2) valid',
              notes: { mode: 'atMost(2)', distinct: 2, add: 2, total: 3 },
            },
          },
          {
            id: 'e4',
            kind: 'state',
            text: 'atMost(2): expand r=2 => [1,2,1]. distinct=2. add 3',
            state: {
              array: [1, 2, 1, 2, 3],
              pointers: { l: 0, r: 2 },
              highlightRange: { from: 0, to: 2 },
              freq: { '1': 2, '2': 1 },
              windowLabel: 'atMost(2) valid',
              notes: { mode: 'atMost(2)', distinct: 2, add: 3, total: 6 },
            },
          },
          {
            id: 'e5',
            kind: 'state',
            text: 'atMost(2): expand r=4 introduces 3 => distinct=3 (invalid). shrink l until distinct=2.',
            state: {
              array: [1, 2, 1, 2, 3],
              pointers: { l: 3, r: 4 },
              highlightRange: { from: 3, to: 4 },
              freq: { '2': 1, '3': 1 },
              windowLabel: 'after shrinking',
              notes: { mode: 'atMost(2)', distinct: 2, add: 2, total: 12 },
            },
          },
          {
            id: 'e6',
            kind: 'state',
            text: 'Now compute atMost(1) similarly, then exactlyK = atMost(2) - atMost(1).',
            state: {
              array: [1, 2, 1, 2, 3],
              notes: { atMost2: 12, atMost1: 5, exactly2: 7 },
            },
          },
        ],
        commonMistakes: [
          'Trying to count exactly K directly and missing subarrays',
          'Incorrectly adding count; must add (r-l+1) for atMost',
        ],
        followUps: [
          'Can you adapt this to “exactly K distinct characters” in a string?',
          'How would you solve “subarrays with at most K distinct”?',
        ],
      },
    ],
  }
  
];

// Mock Tests
export const mockTests: MockTest[] = [
  {
    id: 'test-1',
    title: 'Amazon SDE-1 Mock Interview',
    description: 'Practice with real Amazon interview-style questions covering arrays, trees, and dynamic programming.',
    duration: 60,
    visibility: 'public',
    difficulty: 'Medium',
    questionCount: 4,
    easyCount: 1,
    mediumCount: 2,
    hardCount: 1,
    topics: ['arrays', 'trees', 'dp'],
    attempts: 2456,
    rating: 4.7,
    createdBy: 'DSA2Offer Team',
    createdAt: '2024-01-10',
    problems: ['prob-1', 'prob-4', 'prob-5', 'prob-11'],
    companyTags: ['Amazon'],
  },
  {
    id: 'test-2',
    title: 'Google L3 Practice Set',
    description: 'Challenging problems similar to Google L3 interviews. Focus on algorithmic thinking.',
    duration: 90,
    visibility: 'public',
    difficulty: 'Hard',
    questionCount: 5,
    easyCount: 0,
    mediumCount: 2,
    hardCount: 3,
    topics: ['graphs', 'dp', 'binary-search'],
    attempts: 1823,
    rating: 4.9,
    createdBy: 'DSA2Offer Team',
    createdAt: '2024-01-05',
    problems: ['prob-10', 'prob-11', 'prob-12', 'prob-9', 'prob-8'],
    companyTags: ['Google'],
  },
  {
    id: 'test-3',
    title: 'Microsoft Warm-up',
    description: 'Easy to medium difficulty problems perfect for Microsoft interview preparation.',
    duration: 45,
    visibility: 'public',
    difficulty: 'Easy',
    questionCount: 3,
    easyCount: 2,
    mediumCount: 1,
    hardCount: 0,
    topics: ['arrays', 'strings', 'linked-list'],
    attempts: 3421,
    rating: 4.5,
    createdBy: 'DSA2Offer Team',
    createdAt: '2024-01-15',
    problems: ['prob-1', 'prob-2', 'prob-3'],
    companyTags: ['Microsoft'],
  },
  {
    id: 'test-4',
    title: 'Weekly Challenge #15',
    description: 'This week\'s competitive programming challenge. Top performers earn bonus points!',
    duration: 120,
    visibility: 'public',
    difficulty: 'Hard',
    questionCount: 6,
    easyCount: 1,
    mediumCount: 2,
    hardCount: 3,
    topics: ['dp', 'graphs', 'math'],
    attempts: 567,
    rating: 4.8,
    createdBy: 'DSA2Offer Team',
    createdAt: '2024-01-20',
    problems: ['prob-8', 'prob-9', 'prob-10', 'prob-11', 'prob-12', 'prob-7'],
  },
];

// Submissions
export const submissions: Submission[] = [
  {
    id: 'sub-1',
    problemId: 'prob-1',
    problemTitle: 'Two Sum',
    language: 'JavaScript',
    status: 'Accepted',
    runtime: '68 ms',
    memory: '42.5 MB',
    submittedAt: '2024-01-21T14:30:00Z',
    code: 'function twoSum(nums, target) { ... }',
  },
  {
    id: 'sub-2',
    problemId: 'prob-5',
    problemTitle: 'Binary Tree Level Order Traversal',
    language: 'Python',
    status: 'Accepted',
    runtime: '32 ms',
    memory: '14.2 MB',
    submittedAt: '2024-01-21T10:15:00Z',
    code: 'def levelOrder(root): ...',
  },
  {
    id: 'sub-3',
    problemId: 'prob-8',
    problemTitle: 'Coin Change',
    language: 'JavaScript',
    status: 'Wrong Answer',
    runtime: 'N/A',
    memory: 'N/A',
    submittedAt: '2024-01-20T16:45:00Z',
    code: 'function coinChange(coins, amount) { ... }',
  },
  {
    id: 'sub-4',
    problemId: 'prob-3',
    problemTitle: 'Valid Parentheses',
    language: 'Java',
    status: 'Time Limit Exceeded',
    runtime: 'N/A',
    memory: 'N/A',
    submittedAt: '2024-01-20T09:30:00Z',
    code: 'class Solution { ... }',
  },
  {
    id: 'sub-5',
    problemId: 'prob-10',
    problemTitle: 'Number of Islands',
    language: 'C++',
    status: 'Accepted',
    runtime: '12 ms',
    memory: '9.8 MB',
    submittedAt: '2024-01-19T20:00:00Z',
    code: 'class Solution { ... }',
  },
];

// Leaderboard
export const leaderboard: LeaderboardEntry[] = [
  { rank: 1, userId: 'u1', username: 'codemaster', avatar: undefined, points: 15420, problemsSolved: 523, streak: 180 },
  { rank: 2, userId: 'u2', username: 'algowizard', avatar: undefined, points: 14890, problemsSolved: 498, streak: 145 },
  { rank: 3, userId: 'u3', username: 'dpking', avatar: undefined, points: 14250, problemsSolved: 475, streak: 120 },
  { rank: 4, userId: 'u4', username: 'graphqueen', avatar: undefined, points: 13800, problemsSolved: 462, streak: 98 },
  { rank: 5, userId: 'u5', username: 'binaryboss', avatar: undefined, points: 13450, problemsSolved: 445, streak: 87 },
  { rank: 6, userId: 'u6', username: 'stackoverflower', avatar: undefined, points: 12890, problemsSolved: 423, streak: 76 },
  { rank: 7, userId: 'u7', username: 'heaphero', avatar: undefined, points: 12340, problemsSolved: 401, streak: 65 },
  { rank: 8, userId: 'u8', username: 'recursionrider', avatar: undefined, points: 11980, problemsSolved: 389, streak: 54 },
  { rank: 9, userId: 'u9', username: 'greedyguru', avatar: undefined, points: 11520, problemsSolved: 367, streak: 43 },
  { rank: 10, userId: 'u10', username: 'bitmaniac', avatar: undefined, points: 11100, problemsSolved: 348, streak: 32 },
];

// Practice Sets
export const practiceSets: PracticeSet[] = [
  {
    id: 'set-1',
    title: 'Top 50 Arrays',
    description: 'Master array manipulation with the most frequently asked interview questions.',
    problemCount: 50,
    completedCount: 23,
    problems: ['prob-1', 'prob-2', 'prob-4', 'prob-7', 'prob-12'],
    topics: ['arrays'],
    difficulty: 'Medium',
    icon: '📊',
  },
  {
    id: 'set-2',
    title: 'Sliding Window Mastery',
    description: 'Learn the sliding window technique through carefully curated problems.',
    problemCount: 20,
    completedCount: 8,
    problems: [],
    topics: ['sliding-window', 'arrays'],
    difficulty: 'Medium',
    icon: '🪟',
  },
  {
    id: 'set-3',
    title: 'Graph Essentials',
    description: 'Essential graph algorithms: BFS, DFS, shortest paths, and more.',
    problemCount: 35,
    completedCount: 12,
    problems: ['prob-10', 'prob-11'],
    topics: ['graphs'],
    difficulty: 'Medium',
    icon: '🕸️',
  },
  {
    id: 'set-4',
    title: 'DP Starter Pack',
    description: 'Build your dynamic programming foundation with classic problems.',
    problemCount: 40,
    completedCount: 15,
    problems: ['prob-8', 'prob-9'],
    topics: ['dp'],
    difficulty: 'Medium',
    icon: '🧮',
  },
  {
    id: 'set-5',
    title: 'Tree Traversals',
    description: 'All tree traversal patterns and common tree problems.',
    problemCount: 25,
    completedCount: 10,
    problems: ['prob-5'],
    topics: ['trees'],
    difficulty: 'Easy',
    icon: '🌳',
  },
];

// Discussion Posts
export const discussPosts: DiscussPost[] = [
  {
    id: 'post-1',
    title: 'How I cracked Amazon SDE-1 in 3 months',
    content: 'Here\'s my complete preparation strategy...',
    category: 'Interview Experiences',
    author: 'codemaster',
    upvotes: 234,
    comments: 45,
    createdAt: '2024-01-18',
  },
  {
    id: 'post-2',
    title: 'Understanding DP patterns: A comprehensive guide',
    content: 'Dynamic programming can be intimidating...',
    category: 'DSA Help',
    author: 'dpking',
    upvotes: 189,
    comments: 32,
    createdAt: '2024-01-15',
  },
  {
    id: 'post-3',
    title: 'Weekly Mock Test Discussion - Week 15',
    content: 'Let\'s discuss the problems from this week...',
    category: 'Mock Tests',
    author: 'algowizard',
    upvotes: 67,
    comments: 89,
    createdAt: '2024-01-20',
  },
  {
    id: 'post-4',
    title: 'New to DSA? Start here!',
    content: 'A beginner\'s roadmap to mastering DSA...',
    category: 'General',
    author: 'stackoverflower',
    upvotes: 456,
    comments: 78,
    createdAt: '2024-01-10',
  },
];

// Recent Activity
export const recentActivity: Activity[] = [
  {
    id: 'act-1',
    type: 'solved',
    problemId: 'prob-1',
    problemTitle: 'Two Sum',
    timestamp: '2024-01-21T14:30:00Z',
  },
  {
    id: 'act-2',
    type: 'solved',
    problemId: 'prob-5',
    problemTitle: 'Binary Tree Level Order Traversal',
    timestamp: '2024-01-21T10:15:00Z',
  },
  {
    id: 'act-3',
    type: 'attempted',
    problemId: 'prob-8',
    problemTitle: 'Coin Change',
    timestamp: '2024-01-20T16:45:00Z',
  },
  {
    id: 'act-4',
    type: 'test_completed',
    testId: 'test-3',
    testTitle: 'Microsoft Warm-up',
    timestamp: '2024-01-20T12:00:00Z',
    details: 'Score: 85%',
  },
  {
    id: 'act-5',
    type: 'streak',
    timestamp: '2024-01-20T00:00:00Z',
    details: '15 day streak!',
  },
];
