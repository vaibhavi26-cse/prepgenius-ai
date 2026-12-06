import { q } from "./helpers.js";

export default {
  subject: "webdev",
  modules: [
    { name: "Module 1: HTML, CSS and JavaScript", order: 1 },
    { name: "Module 2: React, Node.js and APIs", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "HTML and CSS", title: "HTML Semantics and the CSS Box Model", body: `## Semantic HTML
Use tags that describe meaning: \`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<article>\`, \`<footer>\`. They help accessibility and SEO.

## CSS box model
Every element is a box: **content → padding → border → margin**. With \`box-sizing: border-box\`, width includes padding and border, which is easier to reason about.

## Layout
- **Flexbox:** one-dimensional layout (a row or a column). \`display: flex; justify-content; align-items; gap\`.
- **Grid:** two-dimensional layout. \`display: grid; grid-template-columns: repeat(3, 1fr);\`
- **Responsive design:** use relative units (%, rem), \`max-width\` and media queries like \`@media (max-width: 768px)\`.

## Specificity (low to high)
element < class < id < inline style. \`!important\` overrides everything (use rarely).` },
    { module: 0, subtopic: "JavaScript", title: "JavaScript Essentials", body: `## Variables
\`var\` is function-scoped; \`let\` and \`const\` are block-scoped. Prefer \`const\` by default.

## Equality
\`==\` converts types before comparing; \`===\` compares value **and** type. Use \`===\`.

## Functions
Arrow functions: \`const add = (a, b) => a + b;\` They do not have their own \`this\`.

## Arrays
\`map\` transforms, \`filter\` selects, \`reduce\` combines.

\`\`\`js
const nums = [1, 2, 3, 4];
const evens = nums.filter(n => n % 2 === 0);
const doubled = nums.map(n => n * 2);
const total = nums.reduce((s, n) => s + n, 0);
\`\`\`

## Async
A **Promise** represents a future value. \`async/await\` makes promise code read like normal code. \`fetch(url)\` returns a promise.

## Closures
A function that remembers variables from the place where it was created, even after that outer function has finished.` },
    { module: 1, subtopic: "React", title: "React Basics: Components, State and Hooks", body: `## Components
A component is a function that returns UI (JSX). Props pass data **down** from parent to child; props are read-only.

## State
\`useState\` stores data that changes. Updating state re-renders the component.

\`\`\`jsx
const [count, setCount] = useState(0);
<button onClick={() => setCount(count + 1)}>{count}</button>
\`\`\`

## useEffect
Runs code after render: fetching data, subscriptions, timers. The dependency array controls when it runs: \`[]\` = once on mount; \`[id]\` = when id changes. Return a cleanup function to remove listeners or timers.

## Lists and keys
Give each list item a stable \`key\` (an id, not the index when items can reorder).

## Lifting state up
When two components need the same data, move the state to their closest common parent.` },
    { module: 1, subtopic: "Node and REST", title: "Node.js, Express and REST APIs", body: `## Node.js
JavaScript on the server, using the V8 engine. It is **single-threaded** with a non-blocking event loop, so it handles many I/O requests well.

## Express
A small framework for routes and middleware.

\`\`\`js
app.get("/api/users/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  res.json(user);
});
\`\`\`

## REST
Resources are URLs and actions are HTTP methods: GET (read), POST (create), PUT/PATCH (update), DELETE. Return proper status codes: 200, 201, 400, 401, 403, 404, 500.

## Middleware
A function that runs before the route handler: logging, parsing JSON, checking authentication.

## Authentication with JWT
After login the server sends a signed token. The client sends it in the \`Authorization: Bearer <token>\` header and the server verifies it on each request. Passwords are stored as **hashes** (bcrypt), never as plain text.` },
  ],
  quizzes: [
    { module: 0, title: "HTML, CSS and JS Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which CSS property layout is one-dimensional?", ["Grid", "Flexbox", "Float only", "Table"], 1),
      q("What is the CSS box model order from inside to outside?", ["Margin, border, padding, content", "Content, padding, border, margin", "Content, margin, padding, border", "Padding, content, margin, border"], 1),
      q("Which operator compares value and type in JavaScript?", ["==", "=", "===", "!="], 2),
      q("Which array method creates a new array by transforming each item?", ["filter", "map", "reduce", "push"], 1),
      q("Which HTML tag is semantic for the main navigation links?", ["<div>", "<nav>", "<span>", "<b>"], 1),
    ] },
    { module: 1, title: "React and Node Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which hook stores changing data in a React component?", ["useEffect", "useState", "useRef only", "useId"], 1),
      q("An empty dependency array in useEffect means it runs…", ["On every render", "Once after the first render", "Never", "Twice always"], 1),
      q("Props in React are…", ["Mutable by the child", "Read-only data from the parent", "Global variables", "Stored in the DOM"], 1),
      q("Node.js is mainly…", ["A browser", "A JavaScript runtime for the server", "A database", "A CSS framework"], 1),
      q("Which HTTP method is used to create a new resource in REST?", ["GET", "POST", "DELETE", "HEAD"], 1),
    ] },
  ],
  mcqs: [
    { module: 1, title: "Web Development MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which status code means 'Unauthorized' (not logged in)?", ["200", "401", "404", "500"], 1),
      q("JWT is mainly used for…", ["Styling pages", "Authentication tokens", "Database indexes", "Image compression"], 1),
      q("Which one stores passwords safely?", ["Plain text", "Hashed with bcrypt", "Base64 only", "Comma separated"], 1),
      q("CORS is related to…", ["Browser rules for cross-origin requests", "Database joins", "CSS colors", "React state"], 0),
      q("What does the 'key' prop in a React list help with?", ["Styling", "Identifying items efficiently between renders", "Security", "Routing"], 1),
    ] },
  ],
  mock: { title: "Web Development Full Mock Test 1", duration: 15, qs: [
    q("Which keyword declares a block-scoped constant?", ["var", "let", "const", "static"], 2),
    q("What does JSX compile to?", ["React.createElement calls (JavaScript)", "CSS", "SQL", "Assembly"], 0),
    q("In CSS, which selector has the highest specificity?", ["Element selector", "Class selector", "ID selector", "Universal selector"], 2),
    q("Which method converts a JSON string into a JavaScript object?", ["JSON.stringify", "JSON.parse", "JSON.object", "parseJSON"], 1),
    q("Which Express function parses incoming JSON bodies?", ["express.json()", "express.text()", "app.parse()", "res.json()"], 0),
    q("What does async/await work on?", ["Promises", "Arrays", "Classes only", "CSS"], 0),
    q("Which MongoDB document identifier is added by default?", ["_id", "id", "key", "uid"], 0),
    q("Which attribute makes an input required in HTML5?", ["mandatory", "required", "needed", "validate"], 1),
    q("Event bubbling means…", ["Events move from the target up to its ancestors", "Events are deleted", "Events run only once", "Events go to child elements first only"], 0),
    q("Which hook would you use to fetch data when a component mounts?", ["useEffect", "useState", "useMemo", "useReducer"], 0),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "What is the difference between let, const and var?", answer: "var is function-scoped and hoisted with undefined. let and const are block-scoped and live in the temporal dead zone until declared. const cannot be reassigned (though an object it holds can still be changed). Prefer const, use let when you need to reassign." },
    { module: 0, difficulty: "Medium", question: "What is a closure in JavaScript?", answer: "A closure is a function that keeps access to the variables of the scope where it was created, even after that outer function has returned. It is used for private state, callbacks and function factories." },
    { module: 1, difficulty: "Easy", question: "What is the virtual DOM in React?", answer: "React keeps a lightweight copy of the DOM in memory. When state changes it builds a new virtual DOM, compares it with the old one (diffing), and updates only the parts of the real DOM that changed, which makes updates efficient." },
    { module: 1, difficulty: "Medium", question: "How does JWT authentication work?", answer: "After a successful login the server signs a token containing the user id with a secret and sends it to the client. The client sends it in the Authorization header on every request, and the server verifies the signature before allowing access. Passwords are stored as bcrypt hashes." },
    { module: 1, difficulty: "Medium", question: "What is the difference between SQL and NoSQL databases?", answer: "SQL databases are relational, with fixed schemas, tables and joins, and strong ACID guarantees. NoSQL databases like MongoDB store flexible documents or key-value data and scale horizontally easily. Choose by data shape and consistency needs." },
  ],
};
