import { q } from "./helpers.js";

export default {
  subject: "dbms",
  modules: [
    { name: "Module 1: Keys and Normalization", order: 1 },
    { name: "Module 2: SQL and Transactions", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Keys", title: "Keys in DBMS", body: `## Why keys?
Keys identify rows and connect tables.

| Key | Meaning |
|---|---|
| **Super key** | Any set of columns that uniquely identifies a row |
| **Candidate key** | A *minimal* super key (no extra column) |
| **Primary key** | The candidate key chosen to identify rows. Unique and NOT NULL |
| **Alternate key** | Candidate keys that were not chosen as primary |
| **Foreign key** | A column that refers to the primary key of another table |
| **Composite key** | A key made of two or more columns |

## Example
Students(roll_no, email, name). Both \`roll_no\` and \`email\` can identify a row, so both are candidate keys. If we pick \`roll_no\` as primary, \`email\` is an alternate key.` },
    { module: 0, subtopic: "Normalization", title: "Normalization: 1NF, 2NF, 3NF and BCNF", body: `## Why normalize?
To remove **redundancy** and avoid update, insert and delete anomalies.

## Normal forms
- **1NF:** every cell holds a single value (no repeating groups or lists).
- **2NF:** 1NF + no *partial dependency*: no non-key column depends on only a part of a composite key.
- **3NF:** 2NF + no *transitive dependency*: a non-key column must not depend on another non-key column.
- **BCNF:** for every dependency X → Y, X must be a super key. A stricter 3NF.

## Quick example
Orders(order_id, customer_id, customer_city). Here customer_city depends on customer_id, not directly on order_id. That is a transitive dependency, so move customer data to a Customers table to reach 3NF.

## Trade-off
More normalization means more joins. Some systems denormalize on purpose for read speed.` },
    { module: 1, subtopic: "SQL", title: "SQL Essentials: Joins, GROUP BY and HAVING", body: `## Order of a query
\`SELECT … FROM … JOIN … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT\`

## Joins
- **INNER JOIN:** only matching rows from both tables.
- **LEFT JOIN:** all rows from the left table, matching rows from the right (NULL if none).
- **RIGHT JOIN:** the opposite of LEFT.
- **FULL JOIN:** all rows from both sides.

## WHERE vs HAVING
\`WHERE\` filters **rows before** grouping. \`HAVING\` filters **groups after** GROUP BY (it can use COUNT, SUM, etc.).

\`\`\`sql
SELECT dept, COUNT(*) AS total
FROM employees
GROUP BY dept
HAVING COUNT(*) > 5;
\`\`\`

## Handy facts
- \`COUNT(*)\` counts rows; \`COUNT(col)\` skips NULLs.
- DELETE removes rows (can be rolled back); TRUNCATE empties the table; DROP removes the table.` },
    { module: 1, subtopic: "Transactions", title: "Transactions and ACID", body: `A **transaction** is a group of operations that must succeed or fail **as one unit**. Example: moving money means "subtract from A" and "add to B" together.

## ACID
- **Atomicity:** all or nothing.
- **Consistency:** the database moves from one valid state to another.
- **Isolation:** concurrent transactions do not see each other's half-done work.
- **Durability:** once committed, data survives a crash.

## Commands
\`BEGIN\`, \`COMMIT\` (save), \`ROLLBACK\` (undo), \`SAVEPOINT\`.

## Concurrency problems
- **Dirty read:** reading data another transaction has not committed.
- **Non-repeatable read:** the same row gives different values in one transaction.
- **Phantom read:** new rows appear between two identical queries.

Higher isolation levels (Read Committed, Repeatable Read, Serializable) prevent more of these but cost performance.` },
  ],
  quizzes: [
    { module: 0, title: "Keys and Normalization Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which key refers to the primary key of another table?", ["Candidate key", "Foreign key", "Super key", "Composite key"], 1),
      q("A primary key can contain…", ["NULL values", "Duplicate values", "Unique, non-null values", "Only text"], 2),
      q("Which normal form removes partial dependencies?", ["1NF", "2NF", "3NF", "BCNF"], 1),
      q("Which normal form removes transitive dependencies?", ["1NF", "2NF", "3NF", "None"], 2),
      q("The main goal of normalization is to…", ["Increase redundancy", "Reduce redundancy and anomalies", "Delete tables", "Speed up every query"], 1),
    ] },
    { module: 1, title: "SQL and Transactions Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which clause filters groups after GROUP BY?", ["WHERE", "HAVING", "LIMIT", "SELECT"], 1),
      q("In ACID, 'D' stands for…", ["Dependency", "Durability", "Deletion", "Distribution"], 1),
      q("INNER JOIN returns…", ["All rows of the left table", "Only matching rows from both tables", "All rows of both tables", "No rows"], 1),
      q("Which command undoes a transaction?", ["COMMIT", "ROLLBACK", "SAVE", "TRUNCATE"], 1),
      q("COUNT(column) does NOT count…", ["Zero values", "NULL values", "Text values", "Duplicates"], 1),
    ] },
  ],
  mcqs: [
    { module: 1, title: "DBMS Concepts MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which SQL command removes the whole table structure?", ["DELETE", "TRUNCATE", "DROP", "REMOVE"], 2),
      q("A transaction reading uncommitted data of another transaction causes…", ["Dirty read", "Phantom read", "Deadlock only", "Lost index"], 0),
      q("Which of these is a DDL command?", ["SELECT", "INSERT", "CREATE", "UPDATE"], 2),
      q("An index mainly helps to…", ["Speed up searches", "Reduce columns", "Encrypt data", "Delete duplicates"], 0),
      q("A set of attributes that uniquely identifies rows and is minimal is a…", ["Super key", "Candidate key", "Foreign key", "Partial key"], 1),
    ] },
  ],
  mock: { title: "DBMS Full Mock Test 1", duration: 15, qs: [
    q("Which language is used to define the structure of a database?", ["DML", "DDL", "DCL", "TCL"], 1),
    q("Which of these is a DML command?", ["CREATE", "ALTER", "INSERT", "DROP"], 2),
    q("A relation is in BCNF if for every dependency X → Y…", ["X is a super key", "Y is a super key", "X is a foreign key", "Y is NULL"], 0),
    q("Which join returns all rows from the left table even without a match?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], 1),
    q("What does the ER model use to represent an entity?", ["Rectangle", "Diamond", "Oval", "Triangle"], 0),
    q("Which isolation level prevents dirty reads but allows non-repeatable reads?", ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"], 1),
    q("The 'A' in ACID means…", ["Accuracy", "Atomicity", "Availability", "Aggregation"], 1),
    q("A foreign key can have…", ["NULL or duplicate values", "Only unique values", "Only numbers", "No values"], 0),
    q("Which SQL keyword removes duplicate rows from a result?", ["UNIQUE", "DISTINCT", "DIFFERENT", "ONLY"], 1),
    q("Which data structure do most databases use for indexes?", ["Stack", "B+ tree", "Queue", "Linked list"], 1),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "What is the difference between primary key and unique key?", answer: "Both enforce uniqueness. A table can have only one primary key and it cannot be NULL. A table can have many unique keys, and a unique column may allow a NULL (how many NULLs depends on the database)." },
    { module: 0, difficulty: "Medium", question: "Explain normalization and the first three normal forms.", answer: "Normalization organises tables to reduce redundancy. 1NF: atomic values. 2NF: no partial dependency on part of a composite key. 3NF: no transitive dependency between non-key columns. Give a small table example and show how you split it." },
    { module: 1, difficulty: "Easy", question: "What is the difference between DELETE, TRUNCATE and DROP?", answer: "DELETE removes selected rows and can be rolled back. TRUNCATE removes all rows quickly and keeps the table structure. DROP removes the table itself, including its structure." },
    { module: 1, difficulty: "Medium", question: "What are ACID properties?", answer: "Atomicity (all or nothing), Consistency (valid state to valid state), Isolation (concurrent transactions do not interfere) and Durability (committed data survives failures). Use a bank transfer as the example." },
    { module: 1, difficulty: "Medium", question: "What is an index and what is its downside?", answer: "An index is a data structure (usually a B+ tree) that lets the database find rows without scanning the whole table. The downside is extra storage and slower inserts, updates and deletes because the index must be maintained." },
  ],
};
