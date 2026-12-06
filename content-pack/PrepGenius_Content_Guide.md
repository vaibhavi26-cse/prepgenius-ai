---
title: "PrepGenius AI: Content Guide"
subtitle: "How to add notes, videos, quizzes, games and coding problems"
---

# 1. Where each kind of content goes

| What you want to add | Where to add it | Ready-made file in `content-pack` |
|---|---|---|
| A new course | Admin, All courses | none (add by hand) |
| Notes, MCQ sets, quizzes, mock tests, interview questions, links | Admin, Import from document (or Content, add one by one) | `course_dsa.txt`, `course_oops.txt`, `course_dbms.txt`, `course_os.txt`, `course_cn.txt`, `course_aptitude.txt`, `course_webdev.txt`, `course_interview.txt`, template: `TEMPLATE_course_content.txt` |
| Video tutorials | Admin, Content, type Video Tutorial | none (you choose the videos) |
| Game questions (Aptitude Blitz, Interview Quickfire, Debug the Bug) | Admin, Games and Questions, Bulk import | `games_aptitude.json`, `games_quickfire.json`, `games_debug.json`, template: `TEMPLATE_games.json` |
| DSA coding problems and coding challenges | Command: `node scripts/importProblems.js` | built in: `node scripts/seedProblems.js`, template: `TEMPLATE_problems.json` |

The other four games (Number Sequence, Memory Grid, Logic Gates, Code Output) create their own questions, so they need no content.

**Suggested order for a complete demo:** courses, then notes and MCQs for each course, then one or two videos per course, then game questions, then the coding problems.

# 2. Courses

1. Log in as admin and open **All courses**.
2. Add a course with a title, a short slug (for example `dsa`, `oops`, `web-dev`), an icon, a colour and a description.
3. Publish it. Draft courses are hidden from students.

**Important:** the slug is the link between a course and all its content. If you later import a file into a course, always select the same course.

# 3. Notes, MCQs, quizzes, mock tests and interview questions

Use **Import from document**. Pick the course first, then upload a `.txt`, `.docx` or `.pdf` file, or paste the text. You see a preview before anything is saved.

## 3.1 The format

Separate blocks with a line containing only `---`. Lines that start with `@` are settings.

**Note**

```
@type: note
@title: Introduction to Arrays
@module: Module 1: Arrays
@subtopic: Array Basics

An array stores elements in contiguous memory...
```

**MCQ set or quiz** (use `@type: quiz` for a quiz)

```
@type: mcq
@title: Arrays MCQ Set
@module: Module 1: Arrays
@difficulty: Easy

Q1. What is the time complexity of accessing an array element by index?
A) O(1)
B) O(n)
C) O(log n)
D) O(n^2)
Answer: A
Explanation: Indexing is direct.
```

**Mock test** (timed, with marks)

```
@type: mockTest
@title: DSA Full Mock Test
@module: Module 1: Arrays
@duration: 30
@positive: 1
@negative: 0.33
```

then questions in the same format as above.

**Interview questions**

```
@type: interviewQuestion
@module: Module 1: Arrays
Q: What is the difference between an array and a linked list?
A: An array stores elements contiguously...
```

**Links**

```
@type: resource
@module: Module 1: Arrays
https://example.com/page | Short title
```

## 3.2 Rules that avoid errors

- The `@module` text groups items. Use the same module name for items that belong together, for example `Module 1: Arrays`.
- Answer is a single letter: A, B, C or D.
- Keep every option on its own line.
- A line with only `---` must separate blocks.
- `@difficulty` must be Easy, Medium or Hard.

# 4. Video tutorials

Open **Content**, choose the course and the type **Video Tutorial**. You have two ways to add a video.

**YouTube or other link**

1. Choose "YouTube / video link".
2. Paste the link, for example `https://www.youtube.com/watch?v=...`.
3. Add a title, the video length and a short description of what the student will learn.

**Video from your computer**

1. Choose "Upload".
2. Drag in or select an MP4, WebM or MOV file. The limit is 100 MB per video.
3. Wait for the upload to finish, then add the title and description and save.

Uploaded videos are stored in Cloudinary, so your Cloudinary keys must be set in the backend `.env` file.

**For the teacher demo:** add at least one YouTube video and one uploaded video in the same course, then show both playing from the student side.

# 5. Game questions

Open **Games and Questions**, press **Bulk import**, paste a JSON list and press **Import**. You can add up to 300 questions at once. You can also add one question at a time with **Add question**.

## 5.1 Format

```
{
  "game": "aptitude",
  "topic": "Percentages",
  "difficulty": "Easy",
  "question": "What is 10% of 250?",
  "options": ["20", "25", "30", "35"],
  "answerIndex": 1,
  "explanation": "10/100 x 250 = 25."
}
```

| Field | Rule |
|---|---|
| game | `aptitude`, `quickfire` or `debug` |
| topic | Short group name. Aptitude: Percentages, Profit and Loss, Time and Work. Quickfire: DSA, OOPS, DBMS, OS, CN. Debug: the language, for example Python |
| difficulty | Easy, Medium or Hard |
| options | 2 to 6 answer choices, as text |
| answerIndex | The position of the correct option. **Counting starts at 0**, so the first option is 0, the second is 1 |
| explanation | Shown after the student answers (recommended) |
| code | Only for `debug`. The code with the bug. Use `\n` for new lines |

Settings for each game (time limit, number of questions per play, on or off) are on the same page.

# 6. DSA coding problems and coding challenges

These run inside PrepGenius. The student writes JavaScript, the server runs it on hidden test cases and marks the problem solved when all tests pass.

## 6.1 Load the ready-made set

```
cd backend
node scripts/seedProblems.js
```

This adds 30 DSA problems across Arrays, Two pointers, Strings, LinkedList, Stack and Queue, Trees, Graphs, Dynamic Programming and Math, and 7 coding challenges. Running it again is safe.

## 6.2 Add your own

1. Copy `content-pack/TEMPLATE_problems.json`, rename it, and edit it.
2. Run `node scripts/importProblems.js ../content-pack/your_file.json` from the `backend` folder.

Each problem needs a function name (`fnName`), starter code, and at least 3 tests. A test has `args` (the list of arguments) and `expected` (the correct answer).

```
{ "args": [[2, 7, 11, 15], 9], "expected": [0, 1] }
```

This means the function is called as `twoSum([2, 7, 11, 15], 9)` and must return `[0, 1]`.

## 6.3 How to write inputs for trees, linked lists and graphs

- **Linked list:** an array of values, head first.
- **Binary tree:** an array where the root is index 0, the children of index i are at 2i+1 and 2i+2, and `null` means no node.
- **Graph:** a number of nodes `n` and a list of edges such as `[[0,1],[1,2]]`.
- **Grid:** an array of rows, with 1 for land and 0 for water.

Always write this rule inside the problem description so students know how to read the input.

## 6.4 Check your own problems

Write a correct solution yourself first and make sure it passes every test. Include edge cases: an empty array, a single element, negative numbers.

## 6.5 How topic mastery works

Every time a student runs code on a DSA problem, the run is stored. The DSA Tracker then collects, for each topic, the share of tests passed, the number of attempts, the trend and the days since practice. These numbers are sent to the trained weak-topic model in the ML service, which labels each topic as Weak, Average or Strong. These labels appear as Needs practice, Improving and Mastered on the skill map. If the ML service is off, a simple rule is used instead and the page says so.

# 7. Checklist before the demo

- Backend, frontend and ML service are all running (`venv\Scripts\activate`, then `uvicorn main:app --reload --port 8000` in `ml-service`).
- At least 3 courses exist with notes, MCQs and one video each.
- Game questions are imported for all three question games.
- `node scripts/seedProblems.js` has been run.
- One student account is enrolled in a course and has solved a few problems, so the dashboards are not empty.
