// In-app coding problems for the DSA Tracker and Coding Challenges.  Run once:  node scripts/seedProblems.js
// Safe to re-run (updates by title). Students solve them in the browser; the server judges the code.
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import Content from "../models/Content.js";

// T(args array, expected)  ->  test case stored as JSON text
const T = (args, expected) => ({ args: JSON.stringify(args), expected: JSON.stringify(expected) });

// [module, moduleOrder, title, difficulty, description, fnName, starter, tests]
const DSA = [
  // ---- Arrays ----
  ["Arrays", 1, "Two Sum", "Easy", "Given an array of numbers nums and a number target, return the indices [i, j] (i < j) of the two numbers that add up to target. Exactly one solution exists.", "twoSum", "function twoSum(nums, target) {\n  // your code here\n}", [T([[2, 7, 11, 15], 9], [0, 1]), T([[3, 2, 4], 6], [1, 2]), T([[3, 3], 6], [0, 1]), T([[1, 5, 8, 3], 11], [2, 3])]],
  ["Arrays", 1, "Maximum Subarray (Kadane's)", "Medium", "Return the largest sum of any contiguous subarray (Kadane's algorithm). The array has at least one element.", "maxSubarray", "function maxSubarray(nums) {\n  // your code here\n}", [T([[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6), T([[1]], 1), T([[5, 4, -1, 7, 8]], 23), T([[-3, -2, -5]], -2)]],
  ["Arrays", 1, "Contains Duplicate", "Easy", "Return true if any value appears at least twice in the array, otherwise false.", "containsDuplicate", "function containsDuplicate(nums) {\n  // your code here\n}", [T([[1, 2, 3, 1]], true), T([[1, 2, 3, 4]], false), T([[]], false), T([[7, 7]], true)]],
  ["Arrays", 1, "Binary Search", "Easy", "Given a sorted array nums and a target, return the index of target, or -1 if it is not present. Aim for O(log n).", "binarySearch", "function binarySearch(nums, target) {\n  // your code here\n}", [T([[-1, 0, 3, 5, 9, 12], 9], 4), T([[-1, 0, 3, 5, 9, 12], 2], -1), T([[5], 5], 0), T([[1, 3, 5, 7, 9, 11, 13], 13], 6)]],
  ["Arrays", 1, "Best Time to Buy and Sell Stock", "Easy", "prices[i] is the price on day i. Buy once and sell later once. Return the maximum profit, or 0 if no profit is possible.", "maxProfit", "function maxProfit(prices) {\n  // your code here\n}", [T([[7, 1, 5, 3, 6, 4]], 5), T([[7, 6, 4, 3, 1]], 0), T([[1, 2]], 1), T([[2, 4, 1]], 2)]],
  ["Arrays", 1, "Product of Array Except Self", "Medium", "Return an array where answer[i] is the product of all elements except nums[i]. Do not use division.", "productExceptSelf", "function productExceptSelf(nums) {\n  // your code here\n}", [T([[1, 2, 3, 4]], [24, 12, 8, 6]), T([[-1, 1, 0, -3, 3]], [0, 0, 9, 0, 0]), T([[2, 3]], [3, 2])]],
  ["Arrays", 1, "Trapping Rain Water", "Hard", "height[i] is the height of a bar of width 1. Return how many units of rain water are trapped between the bars.", "trap", "function trap(height) {\n  // your code here\n}", [T([[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], 6), T([[4, 2, 0, 3, 2, 5]], 9), T([[1, 2, 3]], 0), T([[3, 0, 3]], 3)]],
  // ---- Two pointers ----
  ["Two pointers", 2, "Container With Most Water", "Medium", "height[i] is a vertical line at position i. Choose two lines that, with the x-axis, hold the most water. Return that maximum area.", "maxArea", "function maxArea(height) {\n  // hint: two pointers from both ends\n}", [T([[1, 8, 6, 2, 5, 4, 8, 3, 7]], 49), T([[1, 1]], 1), T([[4, 3, 2, 1, 4]], 16), T([[1, 2, 1]], 2)]],
  ["Two pointers", 2, "3Sum", "Medium", "Return all unique triplets [a, b, c] in nums with a + b + c = 0. Each triplet must be in ascending order and the list of triplets sorted in ascending order (compare first, then second value).", "threeSum", "function threeSum(nums) {\n  // your code here\n}", [T([[-1, 0, 1, 2, -1, -4]], [[-1, -1, 2], [-1, 0, 1]]), T([[0, 1, 1]], []), T([[0, 0, 0]], [[0, 0, 0]]), T([[-2, 0, 1, 1, 2]], [[-2, 0, 2], [-2, 1, 1]])]],
  ["Two pointers", 2, "Move Zeroes", "Easy", "Move all 0s to the end of the array while keeping the order of the other numbers. Return the new array.", "moveZeroes", "function moveZeroes(nums) {\n  // your code here\n}", [T([[0, 1, 0, 3, 12]], [1, 3, 12, 0, 0]), T([[0]], [0]), T([[1, 2, 3]], [1, 2, 3]), T([[0, 0, 5]], [5, 0, 0])]],
  ["Two pointers", 2, "Merge Sorted Array", "Easy", "Merge two sorted arrays into one sorted array.", "mergeSorted", "function mergeSorted(a, b) {\n  // your code here\n}", [T([[1, 3, 5], [2, 4, 6]], [1, 2, 3, 4, 5, 6]), T([[], [1]], [1]), T([[1, 1], [1]], [1, 1, 1]), T([[0, 10], [5, 20, 30]], [0, 5, 10, 20, 30])]],
  // ---- Strings ----
  ["Strings", 3, "Valid Palindrome", "Easy", "Return true if the string reads the same forwards and backwards, considering only letters and digits and ignoring case.", "isPalindrome", "function isPalindrome(s) {\n  // your code here\n}", [T(["A man, a plan, a canal: Panama"], true), T(["race a car"], false), T([""], true), T(["0P"], false)]],
  ["Strings", 3, "Valid Anagram", "Easy", "Return true if the second string is an anagram of the first (same letters, same counts).", "isAnagram", "function isAnagram(a, b) {\n  // your code here\n}", [T(["anagram", "nagaram"], true), T(["rat", "car"], false), T(["a", "ab"], false), T(["listen", "silent"], true)]],
  ["Strings", 3, "First Unique Character", "Easy", "Return the index of the first character that appears exactly once in the string, or -1 if there is none.", "firstUniqChar", "function firstUniqChar(s) {\n  // your code here\n}", [T(["leetcode"], 0), T(["loveleetcode"], 2), T(["aabb"], -1), T(["z"], 0)]],
  // ---- LinkedList (the list is given as an array of node values, head first) ----
  ["LinkedList", 4, "Reverse Linked List", "Easy", "The linked list is given as an array of node values, head first. Return the reversed list as an array.", "reverseList", "function reverseList(values) {\n  // your code here\n}", [T([[1, 2, 3, 4, 5]], [5, 4, 3, 2, 1]), T([[1, 2]], [2, 1]), T([[]], []), T([[7]], [7])]],
  ["LinkedList", 4, "Middle of the Linked List", "Easy", "The list is given as an array of node values. Return the values from the middle node to the end. If there are two middle nodes, use the second one.", "middleNode", "function middleNode(values) {\n  // hint: slow and fast pointers\n}", [T([[1, 2, 3, 4, 5]], [3, 4, 5]), T([[1, 2, 3, 4, 5, 6]], [4, 5, 6]), T([[7]], [7]), T([[1, 2]], [2])]],
  ["LinkedList", 4, "Remove Nth Node From End", "Medium", "The list is given as an array of node values. Remove the n-th node from the END and return the remaining values as an array.", "removeNthFromEnd", "function removeNthFromEnd(values, n) {\n  // your code here\n}", [T([[1, 2, 3, 4, 5], 2], [1, 2, 3, 5]), T([[1], 1], []), T([[1, 2], 1], [1]), T([[1, 2, 3], 3], [2, 3])]],
  // ---- Stack and Queue ----
  ["Stack & Queue", 5, "Valid Parentheses", "Medium", "The string contains only ( ) { } [ ]. Return true if every bracket is closed by the same type in the correct order.", "isValid", "function isValid(s) {\n  // hint: use a stack\n}", [T(["()[]{}"], true), T(["(]"], false), T(["([{}])"], true), T(["((("], false), T([""], true)]],
  ["Stack & Queue", 5, "Daily Temperatures", "Medium", "For each day, return how many days you must wait for a warmer temperature (0 if there is none).", "dailyTemperatures", "function dailyTemperatures(temps) {\n  // hint: monotonic stack\n}", [T([[73, 74, 75, 71, 69, 72, 76, 73]], [1, 1, 4, 2, 1, 1, 0, 0]), T([[30, 40, 50, 60]], [1, 1, 1, 0]), T([[30, 60, 90]], [1, 1, 0])]],
  // ---- Trees (array form: the root is index 0, the children of index i are at 2i+1 and 2i+2, null = no node) ----
  ["Trees", 6, "Maximum Depth of Binary Tree", "Easy", "The tree is an array: root at index 0, children of index i at 2i+1 and 2i+2, and null means no node. Return the maximum depth (number of nodes on the longest root-to-leaf path).", "maxDepth", "function maxDepth(tree) {\n  // your code here\n}", [T([[3, 9, 20, null, null, 15, 7]], 3), T([[]], 0), T([[1, null, 2]], 2), T([[1]], 1)]],
  ["Trees", 6, "Inorder Traversal", "Easy", "The tree is an array: root at index 0, children of index i at 2i+1 and 2i+2, null means no node. Return the inorder (left, root, right) values.", "inorder", "function inorder(tree) {\n  // your code here\n}", [T([[1, null, 2, null, null, 3]], [1, 3, 2]), T([[4, 2, 6, 1, 3, 5, 7]], [1, 2, 3, 4, 5, 6, 7]), T([[]], []), T([[1]], [1])]],
  ["Trees", 6, "Path Sum", "Easy", "The tree is an array (children of index i at 2i+1 and 2i+2, null = no node). Return true if some root-to-leaf path adds up to target. A leaf has no children.", "hasPathSum", "function hasPathSum(tree, target) {\n  // your code here\n}", [T([[5, 4, 8, 11, null, 13, 4, 7, 2], 22], true), T([[1, 2, 3], 5], false), T([[1, 2], 1], false), T([[], 0], false)]],
  // ---- Graphs ----
  ["Graphs", 7, "Number of Islands", "Medium", "The grid has 1 for land and 0 for water. Return the number of islands (land cells connected up, down, left or right).", "numIslands", "function numIslands(grid) {\n  // hint: DFS or BFS\n}", [T([[[1, 1, 0, 0], [1, 0, 0, 1], [0, 0, 1, 1]]], 2), T([[[1, 1, 1], [0, 1, 0], [1, 1, 1]]], 1), T([[[0, 0], [0, 0]]], 0), T([[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], 5)]],
  ["Graphs", 7, "Path Exists in Graph", "Easy", "An undirected graph has n nodes (0 to n-1) and a list of edges [u, v]. Return true if there is a path from source to destination.", "validPath", "function validPath(n, edges, source, destination) {\n  // your code here\n}", [T([3, [[0, 1], [1, 2], [2, 0]], 0, 2], true), T([6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5], false), T([1, [], 0, 0], true), T([4, [[0, 1], [2, 3]], 1, 0], true)]],
  ["Graphs", 7, "Connected Components", "Medium", "An undirected graph has n nodes (0 to n-1) and a list of edges [u, v]. Return the number of connected components.", "countComponents", "function countComponents(n, edges) {\n  // your code here\n}", [T([5, [[0, 1], [1, 2], [3, 4]]], 2), T([5, [[0, 1], [1, 2], [2, 3], [3, 4]]], 1), T([4, []], 4), T([1, []], 1)]],
  // ---- Dynamic Programming ----
  ["Dynamic Programming", 8, "Fibonacci Number", "Easy", "Return the n-th Fibonacci number where F(0) = 0 and F(1) = 1.", "fib", "function fib(n) {\n  // your code here\n}", [T([0], 0), T([1], 1), T([10], 55), T([20], 6765), T([30], 832040)]],
  ["Dynamic Programming", 8, "Climbing Stairs", "Easy", "You can climb 1 or 2 steps at a time. Return how many distinct ways there are to reach step n.", "climbStairs", "function climbStairs(n) {\n  // your code here\n}", [T([1], 1), T([2], 2), T([5], 8), T([10], 89), T([30], 1346269)]],
  ["Dynamic Programming", 8, "House Robber", "Medium", "nums[i] is the money in house i. You cannot rob two neighbouring houses. Return the maximum money you can rob.", "rob", "function rob(nums) {\n  // your code here\n}", [T([[1, 2, 3, 1]], 4), T([[2, 7, 9, 3, 1]], 12), T([[5]], 5), T([[2, 1, 1, 2]], 4)]],
  ["Dynamic Programming", 8, "Coin Change", "Medium", "Return the fewest coins needed to make the amount using the given coin values (unlimited supply), or -1 if it is impossible.", "coinChange", "function coinChange(coins, amount) {\n  // your code here\n}", [T([[1, 2, 5], 11], 3), T([[2], 3], -1), T([[1], 0], 0), T([[2, 5, 10, 1], 27], 4)]],
  // ---- Math ----
  ["Math", 9, "Check Prime", "Easy", "Return true if n is a prime number.", "isPrime", "function isPrime(n) {\n  // your code here\n}", [T([2], true), T([1], false), T([97], true), T([100], false), T([7919], true)]],
];

// [title, difficulty, points, description, fnName, starter, tests]
const CHALLENGES = [
  ["FizzBuzz", "Easy", 10, "Return an array of strings for numbers 1 to n: 'Fizz' for multiples of 3, 'Buzz' for multiples of 5, 'FizzBuzz' for both, otherwise the number as a string.", "fizzBuzz", "function fizzBuzz(n) {\n  // your code here\n}", [T([5], ["1", "2", "Fizz", "4", "Buzz"]), T([15], ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]), T([1], ["1"])]],
  ["Count Vowels", "Easy", 10, "Return how many vowels (a, e, i, o, u, any case) are in the string.", "countVowels", "function countVowels(s) {\n  // your code here\n}", [T(["Hello World"], 3), T(["xyz"], 0), T(["AEIOU"], 5), T([""], 0)]],
  ["Reverse Words", "Easy", 15, "Reverse the order of the words in a sentence. Words are separated by single spaces.", "reverseWords", "function reverseWords(s) {\n  // your code here\n}", [T(["the sky is blue"], "blue is sky the"), T(["hello"], "hello"), T(["a b c"], "c b a")]],
  ["Factorial", "Easy", 10, "Return n! (n factorial). 0! is 1.", "factorial", "function factorial(n) {\n  // your code here\n}", [T([0], 1), T([5], 120), T([10], 3628800), T([1], 1)]],
  ["Longest Common Prefix", "Medium", 20, "Return the longest common prefix of an array of strings, or an empty string if there is none.", "longestCommonPrefix", "function longestCommonPrefix(strs) {\n  // your code here\n}", [T([["flower", "flow", "flight"]], "fl"), T([["dog", "racecar", "car"]], ""), T([["interview", "internet", "internal"]], "inter"), T([["a"]], "a")]],
  ["Rotate Array", "Medium", 20, "Rotate the array to the right by k steps and return the new array.", "rotate", "function rotate(nums, k) {\n  // your code here\n}", [T([[1, 2, 3, 4, 5, 6, 7], 3], [5, 6, 7, 1, 2, 3, 4]), T([[1, 2], 5], [2, 1]), T([[1], 0], [1]), T([[9, 8, 7], 3], [9, 8, 7])]],
  ["Group Anagram Count", "Hard", 30, "Given an array of words, return how many groups of anagrams exist.", "anagramGroups", "function anagramGroups(words) {\n  // your code here\n}", [T([["eat", "tea", "tan", "ate", "nat", "bat"]], 3), T([[""]], 1), T([["a"]], 1), T([["abc", "bca", "cab", "xyz"]], 2)]],
];

// quick self-check: the tests must be consistent, so each problem has a reference solution below
const REF = {
  twoSum: (n, t) => { for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (n[i] + n[j] === t) return [i, j]; },
  maxSubarray: (n) => { let b = n[0], c = n[0]; for (let i = 1; i < n.length; i++) { c = Math.max(n[i], c + n[i]); b = Math.max(b, c); } return b; },
  containsDuplicate: (n) => new Set(n).size !== n.length,
  binarySearch: (n, t) => n.indexOf(t),
  isPalindrome: (s) => { const x = s.toLowerCase().replace(/[^a-z0-9]/g, ""); return x === [...x].reverse().join(""); },
  isAnagram: (a, b) => [...a].sort().join("") === [...b].sort().join(""),
  firstUniqChar: (s) => [...s].findIndex((c) => s.indexOf(c) === s.lastIndexOf(c)),
  isValid: (s) => { const st = [], m = { ")": "(", "]": "[", "}": "{" }; for (const c of s) { if ("([{".includes(c)) st.push(c); else if (st.pop() !== m[c]) return false; } return !st.length; },
  fib: (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; },
  climbStairs: (n) => { let a = 1, b = 1; for (let i = 1; i < n; i++) [a, b] = [b, a + b]; return b; },
  mergeSorted: (a, b) => [...a, ...b].sort((x, y) => x - y),
  isPrime: (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; },
  maxProfit: (p) => { let m = Infinity, b = 0; for (const x of p) { m = Math.min(m, x); b = Math.max(b, x - m); } return b; },
  productExceptSelf: (n) => n.map((_, i) => n.reduce((a, x, j) => (j === i ? a : a * x), 1)),
  trap: (h) => { let t = 0; for (let i = 0; i < h.length; i++) { const l = Math.max(...h.slice(0, i + 1)), r = Math.max(...h.slice(i)); t += Math.min(l, r) - h[i]; } return t; },
  maxArea: (h) => { let b = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) b = Math.max(b, (j - i) * Math.min(h[i], h[j])); return b; },
  threeSum: (n) => { const r = new Set(); for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) for (let k = j + 1; k < n.length; k++) if (n[i] + n[j] + n[k] === 0) r.add(JSON.stringify([n[i], n[j], n[k]].sort((a, b) => a - b))); return [...r].map((x) => JSON.parse(x)).sort((a, b) => a[0] - b[0] || a[1] - b[1]); },
  moveZeroes: (n) => [...n.filter((x) => x !== 0), ...n.filter((x) => x === 0)],
  reverseList: (v) => [...v].reverse(),
  middleNode: (v) => v.slice(Math.floor(v.length / 2)),
  removeNthFromEnd: (v, n) => v.filter((_, i) => i !== v.length - n),
  dailyTemperatures: (t) => t.map((x, i) => { for (let j = i + 1; j < t.length; j++) if (t[j] > x) return j - i; return 0; }),
  maxDepth: (t) => { const d = (i) => (i >= t.length || t[i] === null ? 0 : 1 + Math.max(d(2 * i + 1), d(2 * i + 2))); return d(0); },
  inorder: (t) => { const o = []; const w = (i) => { if (i >= t.length || t[i] === null) return; w(2 * i + 1); o.push(t[i]); w(2 * i + 2); }; w(0); return o; },
  hasPathSum: (t, k) => { const w = (i, s) => { if (i >= t.length || t[i] === null) return false; s += t[i]; const l = 2 * i + 1, r = 2 * i + 2; const leaf = (l >= t.length || t[l] === null) && (r >= t.length || t[r] === null); if (leaf) return s === k; return w(l, s) || w(r, s); }; return w(0, 0); },
  numIslands: (g) => { const seen = g.map((r) => r.map(() => false)); let c = 0; const f = (i, j) => { if (i < 0 || j < 0 || i >= g.length || j >= g[0].length || !g[i][j] || seen[i][j]) return; seen[i][j] = true; f(i + 1, j); f(i - 1, j); f(i, j + 1); f(i, j - 1); }; for (let i = 0; i < g.length; i++) for (let j = 0; j < g[0].length; j++) if (g[i][j] && !seen[i][j]) { c++; f(i, j); } return c; },
  validPath: (n, e, s, d) => { const a = Array.from({ length: n }, () => []); e.forEach(([u, v]) => { a[u].push(v); a[v].push(u); }); const seen = new Set([s]); const q = [s]; while (q.length) { const x = q.pop(); for (const y of a[x]) if (!seen.has(y)) { seen.add(y); q.push(y); } } return seen.has(d); },
  countComponents: (n, e) => { const p = [...Array(n).keys()]; const f = (x) => (p[x] === x ? x : (p[x] = f(p[x]))); e.forEach(([u, v]) => (p[f(u)] = f(v))); return new Set([...Array(n).keys()].map(f)).size; },
  rob: (n) => { let a = 0, b = 0; for (const x of n) [a, b] = [b, Math.max(b, a + x)]; return b; },
  coinChange: (c, amt) => { const d = Array(amt + 1).fill(Infinity); d[0] = 0; for (let i = 1; i <= amt; i++) for (const x of c) if (x <= i) d[i] = Math.min(d[i], d[i - x] + 1); return d[amt] === Infinity ? -1 : d[amt]; },
  fizzBuzz: (n) => Array.from({ length: n }, (_, i) => { const k = i + 1; return k % 15 === 0 ? "FizzBuzz" : k % 3 === 0 ? "Fizz" : k % 5 === 0 ? "Buzz" : String(k); }),
  countVowels: (s) => (s.match(/[aeiou]/gi) || []).length,
  reverseWords: (s) => s.split(" ").reverse().join(" "),
  factorial: (n) => (n <= 1 ? 1 : n * REF.factorial(n - 1)),
  longestCommonPrefix: (a) => { let p = a[0]; for (const s of a) while (!s.startsWith(p)) p = p.slice(0, -1); return p; },
  rotate: (n, k) => { const r = k % n.length; return r ? [...n.slice(-r), ...n.slice(0, -r)] : [...n]; },
  anagramGroups: (w) => new Set(w.map((x) => [...x].sort().join(""))).size,
};
const verify = (fn, tests) => tests.every((t) => JSON.stringify(REF[fn](...JSON.parse(t.args))) === JSON.stringify(JSON.parse(t.expected)));
[...DSA.map((d) => [d[5], d[7]]), ...CHALLENGES.map((c) => [c[4], c[6]])].forEach(([fn, tests]) => {
  if (!verify(fn, tests)) throw new Error(`Test data for ${fn} does not match its reference solution`);
});

if (process.argv.includes("--check")) { console.log("Test data verified."); process.exit(0); }
await mongoose.connect(process.env.MONGO_URI);
if (process.argv.includes("--clean")) {
  // removes the old problems that only link to LeetCode and have no in-app tests
  const del = await Content.deleteMany({ type: { $in: ["dsaProblem", "codingChallenge"] }, $or: [{ testCases: { $exists: false } }, { testCases: { $size: 0 } }] });
  console.log(`Removed ${del.deletedCount} old link-only problems.`);
}
for (const [module, moduleOrder, title, difficulty, body, fnName, starterCode, testCases] of DSA) {
  // if a problem with this title already exists (e.g. your imported sheet), keep its topic and link and just add the in-app tests
  await Content.updateOne({ type: "dsaProblem", title }, { $set: { body, fnName, starterCode, testCases }, $setOnInsert: { subject: "dsa", type: "dsaProblem", title, module, moduleOrder, difficulty } }, { upsert: true });
}
for (const [title, difficulty, points, body, fnName, starterCode, testCases] of CHALLENGES) {
  await Content.updateOne({ type: "codingChallenge", title }, { $set: { subject: "dsa", type: "codingChallenge", title, difficulty, points, body, fnName, starterCode, testCases } }, { upsert: true });
}
console.log(`Done: ${DSA.length} DSA problems and ${CHALLENGES.length} coding challenges (all test data verified).`);
await mongoose.disconnect();
