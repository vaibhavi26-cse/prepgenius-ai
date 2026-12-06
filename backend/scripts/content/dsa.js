import { q } from "./helpers.js";

export default {
  subject: "dsa",
  modules: [
    { name: "Module 1: Complexity and Arrays", order: 1 },
    { name: "Module 2: Linked Lists, Stacks and Queues", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Time and space complexity", title: "Big O Notation", body: `## What is Big O?
Big O describes how the running time (or memory) of an algorithm **grows as the input size n grows**. It ignores constants and keeps only the fastest-growing term.

| Big O | Name | Example |
|---|---|---|
| O(1) | Constant | Reading arr[i] |
| O(log n) | Logarithmic | Binary search |
| O(n) | Linear | Looping through an array once |
| O(n log n) | Linearithmic | Merge sort |
| O(n²) | Quadratic | Two nested loops (bubble sort) |
| O(2ⁿ) | Exponential | Naive recursive Fibonacci |

## Rules of thumb
- Drop constants: O(3n) is O(n).
- Drop smaller terms: O(n² + n) is O(n²).
- Sequential steps add: O(n) + O(n) = O(n). Nested steps multiply: O(n) × O(n) = O(n²).

## Space complexity
The extra memory an algorithm needs besides the input. Merge sort uses O(n) extra space; in-place bubble sort uses O(1).` },
    { module: 0, subtopic: "Arrays", title: "Arrays and the Two-Pointer Technique", body: `## Arrays
An array stores items in **contiguous memory**, so reading by index is O(1). Inserting or deleting in the middle is O(n) because items must shift.

## Two-pointer technique
Use two indexes that move through the array to avoid a nested loop.

**Example: does a sorted array have two numbers that add up to target?**
1. Put \`left\` at the start and \`right\` at the end.
2. If \`arr[left] + arr[right]\` equals the target, you are done.
3. If the sum is too small, move \`left\` forward. If it is too big, move \`right\` back.

This takes O(n) time and O(1) space, instead of O(n²) with two loops.

## Interview tip
When an array problem says "sorted", think binary search or two pointers first.` },
    { module: 1, subtopic: "Linked lists", title: "Linked List Basics", body: `## Linked list
A linked list stores items in **nodes**. Each node holds a value and a pointer to the next node.

| Operation | Array | Linked list |
|---|---|---|
| Access by index | O(1) | O(n) |
| Insert at the front | O(n) | O(1) |
| Search | O(n) | O(n) |

## Types
- **Singly linked**: each node points to the next one.
- **Doubly linked**: nodes also point back to the previous one.
- **Circular**: the last node points back to the first.

## Classic problems
- Reverse a linked list (keep three pointers: prev, current, next).
- Detect a cycle with **Floyd's slow and fast pointers**: if they ever meet, there is a cycle.
- Find the middle: when the fast pointer reaches the end, slow is at the middle.` },
    { module: 1, subtopic: "Stacks and queues", title: "Stack and Queue", body: `## Stack: LIFO
Last In, First Out. Like a pile of plates. Main operations: \`push\`, \`pop\`, \`peek\`, all O(1).

**Uses:** undo/redo, function call stack, balanced brackets check, evaluating expressions.

## Queue: FIFO
First In, First Out. Like a line at a ticket counter. Main operations: \`enqueue\`, \`dequeue\`, both O(1).

**Uses:** Breadth-First Search (BFS), task scheduling, buffering.

## Variations
- **Deque**: insert and remove at both ends.
- **Priority queue**: the item with the highest priority leaves first (usually built on a heap).

## Balanced brackets idea
Push every opening bracket. For each closing bracket, pop and check that it matches. The string is balanced only if the stack is empty at the end.` },
  ],
  quizzes: [
    { module: 0, title: "Complexity and Arrays Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("What is the time complexity of accessing arr[i] in an array?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0),
      q("What is the time complexity of two nested loops that each run n times?", ["O(n)", "O(2n)", "O(n²)", "O(log n)"], 2),
      q("Binary search works only on…", ["Any array", "A sorted array", "A linked list", "A stack"], 1),
      q("What does O(n² + n) simplify to?", ["O(n)", "O(n²)", "O(2n)", "O(n³)"], 1),
      q("The two-pointer technique on a sorted array usually takes…", ["O(n) time", "O(n²) time", "O(2ⁿ) time", "O(n!) time"], 0),
    ] },
    { module: 1, title: "Linked Lists, Stacks and Queues Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which structure follows FIFO?", ["Stack", "Queue", "Tree", "Heap"], 1),
      q("Inserting at the head of a singly linked list takes…", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0),
      q("Floyd's slow and fast pointers are used to…", ["Sort a list", "Detect a cycle", "Reverse a list", "Delete a node"], 1),
      q("Which structure is used to check balanced brackets?", ["Queue", "Stack", "Array only", "Graph"], 1),
      q("Accessing the k-th element of a linked list takes…", ["O(1)", "O(k)", "O(log n)", "O(n²)"], 1),
    ] },
  ],
  mcqs: [
    { module: 0, title: "DSA Basics MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which of these has the best worst-case time for searching in a sorted array?", ["Linear search", "Binary search", "Bubble sort", "Jump to random index"], 1),
      q("What is the space complexity of an in-place algorithm that uses a few variables?", ["O(n)", "O(1)", "O(n²)", "O(log n)"], 1),
      q("What is the worst-case time for inserting at the start of an array of n items?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 1),
      q("Which operation is O(1) on a stack?", ["Searching", "Push", "Sorting", "Reversing"], 1),
      q("Which one is NOT a linear data structure?", ["Array", "Linked list", "Queue", "Binary tree"], 3),
    ] },
  ],
  mock: { title: "DSA Full Mock Test 1", duration: 15, qs: [
    q("What is the time complexity of merge sort in all cases?", ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], 1),
    q("What is the worst-case time complexity of quicksort?", ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], 1),
    q("Which traversal of a BST gives sorted order?", ["Preorder", "Inorder", "Postorder", "Level order"], 1),
    q("Which data structure is used in BFS?", ["Stack", "Queue", "Heap", "Array only"], 1),
    q("Which data structure is used in DFS (iterative)?", ["Queue", "Stack", "Heap", "Hash table"], 1),
    q("What is the height of a balanced binary tree with n nodes?", ["O(n)", "O(log n)", "O(n²)", "O(1)"], 1),
    q("Average time to look up a key in a hash table is…", ["O(1)", "O(n)", "O(log n)", "O(n log n)"], 0),
    q("Which sorting algorithm is stable?", ["Quick sort", "Heap sort", "Merge sort", "Selection sort"], 2),
    q("What is the maximum number of nodes at level k of a binary tree (root at level 0)?", ["k", "2k", "2^k", "k²"], 2),
    q("Which data structure gives the minimum element in O(1)?", ["Min-heap", "Stack", "Queue", "Linked list"], 0),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "What is the difference between an array and a linked list?", answer: "An array stores items in contiguous memory, so index access is O(1) but inserting in the middle is O(n). A linked list stores nodes connected by pointers, so insertion at a known position is O(1) but access by index is O(n). Arrays are cache friendly; linked lists grow easily." },
    { module: 0, difficulty: "Medium", question: "How do you find if a linked list has a cycle?", answer: "Use Floyd's cycle detection. Move a slow pointer one step and a fast pointer two steps. If there is a cycle they eventually meet; if the fast pointer reaches null there is no cycle. It takes O(n) time and O(1) space." },
    { module: 0, difficulty: "Easy", question: "Explain Big O notation in simple words.", answer: "Big O tells how the running time or memory of an algorithm grows as the input grows. It ignores constants and small terms, so 3n + 5 is O(n). It lets us compare algorithms without depending on the machine." },
    { module: 1, difficulty: "Medium", question: "When would you use a stack and when a queue?", answer: "Use a stack when the last item added must be processed first: undo, recursion, bracket matching, DFS. Use a queue when the first item must be processed first: BFS, task scheduling, request handling." },
    { module: 1, difficulty: "Medium", question: "How does a hash table handle collisions?", answer: "Two keys can map to the same index. Chaining stores a small list at each index. Open addressing probes for the next free slot (linear, quadratic or double hashing). A good hash function and a controlled load factor keep lookups close to O(1)." },
  ],
};
