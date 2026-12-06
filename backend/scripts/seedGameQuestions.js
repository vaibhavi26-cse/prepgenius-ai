// Starter questions for the placement games.  Run once:  node scripts/seedGameQuestions.js
// Safe to re-run (skips questions that already exist). Faculty can add/edit/remove more in Admin > Games.
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import GameQuestion from "../models/GameQuestion.js";

// [topic, difficulty, question, options, correctIndex, explanation]
const APTITUDE = [
  ["Percentages", "Easy", "What is 15% of 240?", ["24", "30", "36", "40"], 2, "15% of 240 = 0.15 × 240 = 36."],
  ["Percentages", "Medium", "A shirt costs ₹800 after a 20% discount. What was the original price?", ["₹960", "₹1000", "₹1040", "₹1100"], 1, "Price × 0.80 = 800, so price = 800 / 0.8 = ₹1000."],
  ["Profit & Loss", "Easy", "Cost price ₹500, selling price ₹575. What is the profit percentage?", ["12%", "15%", "18%", "20%"], 1, "Profit = 75, and 75 / 500 × 100 = 15%."],
  ["Time & Work", "Medium", "A can finish a job in 10 days and B in 15 days. Working together, how many days do they need?", ["5", "6", "7.5", "8"], 1, "Per day: 1/10 + 1/15 = 1/6, so 6 days."],
  ["Speed & Distance", "Easy", "A car travels 150 km at 60 km/h. How long does it take?", ["2 hours", "2.5 hours", "3 hours", "3.5 hours"], 1, "Time = distance / speed = 150 / 60 = 2.5 hours."],
  ["Ratio", "Easy", "Two numbers are in the ratio 3:5 and their sum is 160. What is the larger number?", ["60", "80", "100", "120"], 2, "Larger = 160 × 5/8 = 100."],
  ["Simple Interest", "Easy", "What is the simple interest on ₹2000 at 5% per year for 3 years?", ["₹250", "₹300", "₹350", "₹400"], 1, "SI = P × R × T / 100 = 2000 × 5 × 3 / 100 = ₹300."],
  ["Averages", "Easy", "What is the average of 12, 18, 24, 30 and 36?", ["20", "22", "24", "26"], 2, "Sum = 120, and 120 / 5 = 24."],
  ["Number Series", "Medium", "Find the next number: 2, 6, 12, 20, 30, ?", ["36", "40", "42", "44"], 2, "Differences are 4, 6, 8, 10, so the next difference is 12 and 30 + 12 = 42."],
  ["Coding-Decoding", "Medium", "If CODE is written as DPEF (each letter moves one step forward), how is BEAT written?", ["CFBU", "CFAU", "BFBU", "CEBU"], 0, "B→C, E→F, A→B, T→U gives CFBU."],
  ["Number System", "Easy", "What is the LCM of 12 and 18?", ["24", "36", "48", "72"], 1, "12 = 2²×3 and 18 = 2×3², so LCM = 2²×3² = 36."],
  ["Speed & Distance", "Medium", "A 100 m long train crosses a pole in 10 seconds. What is its speed?", ["10 km/h", "18 km/h", "36 km/h", "72 km/h"], 2, "Speed = 100 / 10 = 10 m/s, and 10 × 18/5 = 36 km/h."],
  ["Probability", "Easy", "What is the probability of getting an even number when a fair die is rolled?", ["1/6", "1/3", "1/2", "2/3"], 2, "Even numbers are 2, 4, 6, which is 3 out of 6 = 1/2."],
  ["Blood Relations", "Medium", "A is B's brother, and B is C's mother. How is A related to C?", ["Father", "Uncle", "Brother", "Grandfather"], 1, "A is the brother of C's mother, so A is C's maternal uncle."],
  ["Powers", "Easy", "What is 2 raised to the power 10?", ["512", "1024", "2048", "1000"], 1, "2^10 = 1024."],
  ["Mixtures", "Medium", "A 40-litre mixture has milk and water in the ratio 3:1. How much water is there?", ["8 L", "10 L", "12 L", "15 L"], 1, "Water = 40 × 1/4 = 10 litres."],
  ["Squares", "Easy", "What is the square root of 1764?", ["36", "42", "44", "46"], 1, "42 × 42 = 1764."],
  ["Algebra", "Easy", "Two numbers add up to 30 and differ by 10. What is the larger number?", ["15", "20", "25", "10"], 1, "x + y = 30 and x − y = 10 give x = 20."],
  ["Clocks", "Medium", "What is the angle between the hands of a clock at exactly 3:00?", ["60°", "75°", "90°", "120°"], 2, "Each hour mark is 30°, and 3 hours × 30° = 90°."],
];

const QUICKFIRE = [
  ["DSA", "Easy", "What is the time complexity of binary search on a sorted array?", ["O(n)", "O(log n)", "O(n log n)", "O(1)"], 1, "Each step halves the search range, so it takes log n steps."],
  ["DSA", "Easy", "Which data structure follows LIFO (last in, first out)?", ["Queue", "Stack", "Heap", "Graph"], 1, "A stack removes the most recently added item first."],
  ["DSA", "Medium", "What is the worst-case time complexity of quicksort?", ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], 1, "A bad pivot every time (e.g. already sorted input with a poor pivot choice) gives O(n²)."],
  ["DSA", "Medium", "Which traversal of a binary search tree visits the nodes in sorted order?", ["Preorder", "Inorder", "Postorder", "Level order"], 1, "Inorder visits left, node, right, which gives ascending order in a BST."],
  ["DSA", "Medium", "What is the space complexity of merge sort?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 2, "Merge sort needs an extra array of size n for merging."],
  ["DSA", "Easy", "Which data structure does Breadth-First Search (BFS) use?", ["Stack", "Queue", "Heap", "Tree"], 1, "BFS explores level by level, which needs a queue."],
  ["OOPS", "Easy", "Bundling data and methods together and restricting direct access to the data is called…", ["Polymorphism", "Encapsulation", "Inheritance", "Recursion"], 1, "That is encapsulation."],
  ["OOPS", "Medium", "Method overloading is an example of…", ["Runtime polymorphism", "Compile-time polymorphism", "Inheritance", "Abstraction"], 1, "Overloads are resolved by the compiler from the argument types."],
  ["DBMS", "Easy", "Which constraint guarantees each row is unique and never NULL?", ["Foreign key", "Primary key", "Check", "Default"], 1, "A primary key is unique and not null."],
  ["DBMS", "Easy", "In ACID, what does the letter I stand for?", ["Integrity", "Isolation", "Indexing", "Idempotence"], 1, "ACID = Atomicity, Consistency, Isolation, Durability."],
  ["DBMS", "Medium", "Which SQL clause filters groups after GROUP BY?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "WHERE filters rows before grouping; HAVING filters the groups."],
  ["DBMS", "Medium", "Which normal form removes transitive dependencies?", ["1NF", "2NF", "3NF", "None"], 2, "Third normal form (3NF) removes transitive dependencies."],
  ["OS", "Medium", "Which of these is NOT a condition that allows deadlock to happen?", ["Mutual exclusion", "Hold and wait", "Resource preemption", "Circular wait"], 2, "Deadlock needs NO preemption; being able to preempt resources prevents it."],
  ["OS", "Medium", "Which scheduling algorithm can starve long processes?", ["Round Robin", "Shortest Job First", "FCFS", "None of these"], 1, "SJF keeps picking short jobs, so a long job may wait forever."],
  ["CN", "Easy", "Which protocol is connection-oriented?", ["UDP", "TCP", "IP", "ICMP"], 1, "TCP sets up a connection with a handshake before sending data."],
  ["CN", "Easy", "What is the default port of HTTPS?", ["80", "21", "443", "22"], 2, "HTTPS uses port 443 (HTTP uses 80)."],
  ["CN", "Easy", "Which OSI layer is responsible for routing packets?", ["Data link", "Network", "Transport", "Session"], 1, "The network layer (IP) handles routing."],
  ["Web", "Easy", "Which HTTP method is meant for reading data without changing it?", ["POST", "GET", "DELETE", "PUT"], 1, "GET is the safe method used for reading."],
  ["Web", "Easy", "In JavaScript, what does === compare?", ["Value only", "Type only", "Value and type", "Reference only"], 2, "=== is strict equality: the value and the type must both match."],
];

const DEBUG = [
  ["Loops", "Easy", "This function should add all numbers in the array but returns NaN. Where is the bug?",
    `function sum(arr) {\n  let total = 0;\n  for (let i = 0; i <= arr.length; i++) {\n    total += arr[i];\n  }\n  return total;\n}`,
    ["Line 2: total must start at 1", "Line 3: should be i < arr.length (off-by-one)", "Line 4: should be total = arr[i]", "Line 6: should return arr"], 1,
    "Index arr.length does not exist, so arr[i] is undefined and the sum becomes NaN. Use i < arr.length."],
  ["Operators", "Easy", "This code always prints \"five\", whatever x is. What is wrong?",
    `let x = 3;\nif (x = 5) {\n  console.log("five");\n}`,
    ["The semicolon on line 1", "= assigns 5 to x; it should be === to compare", "console.log needs two arguments", "x must be declared with const"], 1,
    "A single = assigns (and 5 is truthy). Use === to compare."],
  ["Functions", "Medium", "Calling add_item(1) and then add_item(2) returns [1, 2] the second time. Why?",
    `def add_item(item, items=[]):\n    items.append(item)\n    return items`,
    ["append() is the wrong method", "The default list is created once and shared between calls", "item must be a string", "return should be print"], 1,
    "A mutable default argument is created once. Use items=None and create a new list inside."],
  ["Strings", "Medium", "This Java program never prints \"equal\". What is the bug?",
    `String a = new String("hi");\nString b = new String("hi");\nif (a == b) {\n  System.out.println("equal");\n}`,
    ["== compares references; use a.equals(b)", "Strings cannot be compared in Java", "new String is not allowed", "println should be print"], 0,
    "== checks whether both variables point to the same object. equals() compares the text."],
  ["Searching", "Hard", "This binary search can miss the key when only one element is left to check. Which line is wrong?",
    `int lo = 0, hi = n - 1;\nwhile (lo < hi) {\n  int mid = (lo + hi) / 2;\n  if (a[mid] == key) return mid;\n  else if (a[mid] < key) lo = mid + 1;\n  else hi = mid - 1;\n}\nreturn -1;`,
    ["Line 1: hi should be n", "Line 2: should be lo <= hi", "Line 3: mid should use lo - hi", "Line 7: should return 0"], 1,
    "When lo == hi there is still one element to check. The loop condition must be lo <= hi."],
  ["Scope", "Medium", "The loop should print 0, 1, 2 but prints 3, 3, 3. What fixes it?",
    `for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 100);\n}`,
    ["Use let instead of var", "Increase the timeout", "Use i-- instead of i++", "Remove the arrow function"], 0,
    "var is function-scoped, so all callbacks share one i (which is 3 at the end). let creates a new i for each loop turn."],
  ["Recursion", "Easy", "Calling fact(5) crashes with a stack overflow. What is missing?",
    `function fact(n) {\n  return n * fact(n - 1);\n}`,
    ["A loop", "A base case such as if (n <= 1) return 1", "A global variable", "The word async"], 1,
    "Without a base case the recursion never stops."],
  ["SQL", "Medium", "This query gives an error. What is wrong?",
    `SELECT name, COUNT(*)\nFROM students\nWHERE COUNT(*) > 1\nGROUP BY name;`,
    ["GROUP BY must come before FROM", "Aggregates cannot be used in WHERE; use HAVING", "COUNT needs a column name", "name must be in quotes"], 1,
    "WHERE runs before grouping, so it cannot use COUNT. Put the condition in HAVING."],
  ["Pointers", "Hard", "This C code that frees a linked list has undefined behaviour. Why?",
    `Node* cur = head;\nwhile (cur != NULL) {\n  free(cur);\n  cur = cur->next;\n}`,
    ["cur->next is read after cur was freed", "head must be NULL first", "free needs two arguments", "The loop should use for"], 0,
    "After free(cur), cur->next reads freed memory. Save next before freeing."],
  ["Arrays", "Medium", "This should print [1, 9, 10] but prints [1, 10, 9]. Why?",
    `const nums = [10, 9, 1];\nnums.sort();\nconsole.log(nums);`,
    ["sort() sorts items as text by default; pass (a, b) => a - b", "nums is const so it cannot sort", "sort() only works on strings", "console.log reverses arrays"], 0,
    "Default sort compares strings, so \"10\" comes before \"9\". A comparator fixes this."],
];


// ---- extra questions (second batch) ----
const APTITUDE_MORE = [
  ["Percentages", "Easy", "What is 25% of 880?", ["200", "220", "240", "260"], 1, "25% = 1/4, and 880 / 4 = 220."],
  ["Percentages", "Medium", "A number increased by 20% becomes 360. What was the number?", ["280", "300", "320", "340"], 1, "Number × 1.2 = 360, so the number = 300."],
  ["Profit & Loss", "Medium", "The cost price of 10 pens equals the selling price of 8 pens. What is the profit percentage?", ["20%", "25%", "30%", "12.5%"], 1, "SP per pen = 10/8 = 1.25 × CP, so profit is 25%."],
  ["Time & Work", "Hard", "A pipe fills a tank in 6 hours and another pipe empties it in 12 hours. Both are open. How long to fill the tank?", ["8 hours", "10 hours", "12 hours", "18 hours"], 2, "Net rate = 1/6 − 1/12 = 1/12 per hour, so 12 hours."],
  ["Speed & Distance", "Medium", "A car covers 120 km in 2 hours and then 180 km in 3 hours. What is its average speed?", ["55 km/h", "60 km/h", "65 km/h", "70 km/h"], 1, "Total distance 300 km / total time 5 h = 60 km/h."],
  ["Number System", "Easy", "What is the HCF of 36 and 48?", ["6", "8", "12", "24"], 2, "36 = 2²×3² and 48 = 2⁴×3, so HCF = 2²×3 = 12."],
  ["Number Series", "Easy", "Find the next number: 1, 4, 9, 16, 25, ?", ["30", "34", "36", "49"], 2, "These are squares: 1², 2², 3², 4², 5², so the next is 6² = 36."],
  ["Blood Relations", "Medium", "A is the brother of B, and B is the sister of C. How is C related to A?", ["Brother", "Sister", "Brother or sister", "Cousin"], 2, "C is a sibling of A, but C's gender is not given."],
  ["Series Sum", "Easy", "What is the sum of the first 10 natural numbers?", ["45", "50", "55", "60"], 2, "n(n + 1)/2 = 10 × 11 / 2 = 55."],
  ["Simple Interest", "Medium", "₹1200 becomes ₹1500 in 5 years at simple interest. What is the rate per year?", ["4%", "5%", "6%", "8%"], 1, "Interest = 300 = 1200 × r × 5 / 100, so r = 5%."],
  ["Probability", "Medium", "Two fair dice are rolled. What is the probability that the sum is 7?", ["1/12", "1/9", "1/6", "1/4"], 2, "6 of the 36 outcomes give a sum of 7, so 6/36 = 1/6."],
  ["Fractions", "Easy", "What is 3/4 of 1/2?", ["3/8", "1/4", "2/3", "3/2"], 0, "3/4 × 1/2 = 3/8."],
];
const QUICKFIRE_MORE = [
  ["DSA", "Easy", "Which data structure is best suited for a priority queue?", ["Array", "Heap", "Stack", "Linked list"], 1, "A heap gives the highest (or lowest) priority item in O(1) and updates in O(log n)."],
  ["DSA", "Medium", "What is the time complexity of inserting into a balanced BST?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, "The height of a balanced tree is log n."],
  ["DSA", "Easy", "A hash table gives average-case lookup in…", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0, "A good hash function spreads keys, so lookup is constant on average."],
  ["DSA", "Medium", "Which algorithm finds shortest paths in a graph with non-negative edge weights?", ["DFS", "Dijkstra's algorithm", "Kruskal's algorithm", "Prim's algorithm"], 1, "Dijkstra's is the standard single-source shortest path algorithm for non-negative weights."],
  ["OOPS", "Easy", "Which keyword prevents a Java class from being inherited?", ["static", "final", "private", "abstract"], 1, "A final class cannot be extended."],
  ["OOPS", "Medium", "Which SOLID principle says a class should have only one reason to change?", ["Open/Closed", "Single Responsibility", "Liskov Substitution", "Interface Segregation"], 1, "That is the Single Responsibility Principle."],
  ["DBMS", "Medium", "Which join returns only the matching rows from both tables?", ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN"], 2, "INNER JOIN keeps rows with a match on both sides."],
  ["DBMS", "Easy", "Which SQL command adds new rows to a table?", ["SELECT", "INSERT", "ALTER", "DROP"], 1, "INSERT INTO adds rows."],
  ["OS", "Easy", "What is the smallest unit of CPU execution?", ["Process", "Thread", "Program", "File"], 1, "A thread is the smallest schedulable unit."],
  ["OS", "Medium", "Which technique divides memory into fixed-size blocks to avoid external fragmentation?", ["Paging", "Segmentation", "Swapping", "Spooling"], 0, "Paging uses fixed-size pages and frames."],
  ["CN", "Medium", "Which protocol resolves domain names to IP addresses?", ["DHCP", "DNS", "ARP", "FTP"], 1, "DNS maps names to IP addresses."],
  ["Web", "Easy", "Which HTTP status code means the resource was not found?", ["200", "301", "404", "500"], 2, "404 is Not Found."],
];
const DEBUG_MORE = [
  ["Arrays", "Easy", "This Python code raises an IndexError. Why?", `nums = [1, 2, 3]\nprint(nums[3])`,
    ["List indexes start at 1", "Valid indexes are 0 to 2; index 3 is out of range", "print needs two arguments", "nums must be a tuple"], 1, "Indexes start at 0, so a list of 3 items has indexes 0, 1 and 2."],
  ["Types", "Easy", "This JavaScript prints 53 but the programmer expected 8. What is the cause?", `const total = "5" + 3;\nconsole.log(total);`,
    ["+ joins a string and a number as text; convert with Number()", "console.log adds quotes", "const cannot hold numbers", "3 must be a string"], 0, "With a string operand, + concatenates. Use Number(\"5\") + 3."],
  ["Null handling", "Medium", "This Java code crashes. Why?", `String name = null;\nSystem.out.println(name.length());`,
    ["length() does not exist", "name is null, so calling a method on it throws NullPointerException", "println needs a cast", "String must be final"], 1, "You cannot call a method on null. Check for null first."],
  ["Loops", "Easy", "This loop never stops. What is missing?", `int i = 0;\nwhile (i < 5) {\n  System.out.println(i);\n}`,
    ["i is never incremented", "while must be replaced by for", "5 should be 6", "println is wrong"], 0, "Without i++ inside the loop the condition stays true forever."],
  ["Types", "Medium", "This C code prints 3.000000 instead of 3.5. Why?", `int a = 7, b = 2;\nfloat avg = a / b;\nprintf("%f", avg);`,
    ["a / b is integer division; cast one operand to float", "printf is wrong", "avg must be an int", "b must be 0"], 0, "7 / 2 is done in integers (3) before it is stored. Use (float)a / b."],
  ["References", "Medium", "The programmer expects a.length to stay 3 but it becomes 4. Why?", `const a = [1, 2, 3];\nconst b = a;\nb.push(4);\nconsole.log(a.length);`,
    ["a and b point to the same array; copy it with [...a]", "push is not allowed on const", "length is a function", "b should be declared with var"], 0, "Assigning an array copies the reference, not the array."],
];

const build = (game, rows) =>
  rows.map((r) =>
    game === "debug"
      ? { game, topic: r[0], difficulty: r[1], question: r[2], code: r[3], options: r[4], answerIndex: r[5], explanation: r[6] }
      : { game, topic: r[0], difficulty: r[1], question: r[2], options: r[3], answerIndex: r[4], explanation: r[5] }
  );

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const all = [
    ...build("aptitude", [...APTITUDE, ...APTITUDE_MORE]),
    ...build("quickfire", [...QUICKFIRE, ...QUICKFIRE_MORE]),
    ...build("debug", [...DEBUG, ...DEBUG_MORE]),
  ];
  let added = 0;
  for (const q of all) {
    const r = await GameQuestion.updateOne({ game: q.game, question: q.question }, { $setOnInsert: { ...q, active: true } }, { upsert: true });
    if (r.upsertedCount) added++;
  }
  console.log(`✅ Added ${added} new question(s). Total checked: ${all.length}.`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
