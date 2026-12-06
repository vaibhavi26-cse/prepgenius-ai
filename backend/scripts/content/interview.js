import { q } from "./helpers.js";

export default {
  subject: "interview",
  modules: [
    { name: "Module 1: HR Interview", order: 1 },
    { name: "Module 2: Technical Interview and Resume", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Tell me about yourself", title: "Answering 'Tell Me About Yourself'", body: `The interviewer wants a **60-90 second professional summary**, not your life story.

## Structure: Present → Past → Future
1. **Present:** who you are now (final-year CS student, your branch, your strongest skills).
2. **Past:** one or two things that prove it (a project, an internship, a hackathon) with a number or result.
3. **Future:** why you want *this* role and what you want to learn.

## Example outline
"I am a final-year Computer Science student with a strong interest in full-stack development. I built PrepGenius AI, a placement-preparation platform with machine-learning features, using React, Node.js and Python. I enjoy solving problems end to end, and I am looking for a role where I can keep building and learning from experienced engineers."

## Avoid
Reading your resume aloud, mentioning family or salary, speaking for more than two minutes.` },
    { module: 0, subtopic: "HR questions", title: "Common HR Questions and How to Answer", body: `## Strengths
Pick 2 strengths relevant to the job and back each with a short real example.

## Weakness
Choose a *real but fixable* weakness and say what you are doing about it. Example: "I used to spend too long perfecting small details; now I set time limits and ship first, then improve."

## Why should we hire you?
Match your skills to the job description: skills + proof + attitude.

## Where do you see yourself in 5 years?
Show growth inside the company: becoming a strong engineer, taking more responsibility.

## Why do you want to leave / why this company?
Never criticise a previous employer. Talk about what you want to learn and what attracted you to the company (product, tech, culture). Research the company before the interview.

## STAR method for behavioural questions
**S**ituation, **T**ask, **A**ction, **R**esult. Keep the action part the longest.` },
    { module: 1, subtopic: "Technical round", title: "Cracking the Technical Interview", body: `## What interviewers check
Fundamentals (DSA, OOPS, DBMS, OS, CN), problem solving, and how clearly you think.

## How to solve a coding question
1. **Repeat** the problem in your own words and ask about edge cases.
2. Give a **brute-force** idea first and state its complexity.
3. **Improve** it (hash map, two pointers, sorting, binary search).
4. Write clean code with meaningful names.
5. **Dry-run** with an example and an edge case.
6. State the final time and space complexity.

## Think aloud
A silent candidate is hard to evaluate. Explain your thinking, even when stuck; interviewers often give hints.

## Projects
Be ready to explain: why you built it, the architecture, a hard bug you fixed, and what you would improve. If you cannot explain a part of your project, remove it from the resume.` },
    { module: 1, subtopic: "Resume", title: "Writing an ATS-Friendly Resume", body: `## One page, simple layout
Use one column, standard headings (Education, Skills, Projects, Experience), and a plain font. Avoid tables, images and text boxes: many ATS (applicant tracking systems) cannot read them.

## Match the job description
Include the exact keywords from the job posting where you honestly have the skill (React, Node.js, SQL, REST API, Git).

## Bullet formula
**Action verb + what you did + result (with a number)**
- Weak: "Worked on a website."
- Strong: "Built a React and Node.js placement platform used by 120 students; reduced quiz load time by 35%."

## Order
Education → Skills → Projects → Internships → Achievements.

## Rules
- Only list skills you can discuss in an interview.
- No photo, date of birth or full address.
- Save as PDF and name it Firstname_Lastname_Resume.pdf.` },
  ],
  quizzes: [
    { module: 0, title: "HR Interview Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("What does STAR stand for in behavioural answers?", ["Skill, Task, Attitude, Result", "Situation, Task, Action, Result", "Story, Time, Action, Reflection", "Situation, Target, Answer, Result"], 1),
      q("A good answer to 'Tell me about yourself' should last about…", ["10 seconds", "60-90 seconds", "5 minutes", "10 minutes"], 1),
      q("Which is the best way to answer 'What is your weakness?'", ["I have none", "A real, fixable weakness plus what you are doing about it", "Work too hard", "Refuse to answer"], 1),
      q("When asked why you left a previous role, you should…", ["Criticise the manager", "Talk about what you want to learn next", "Blame the company", "Avoid the question"], 1),
      q("Before an interview you should…", ["Research the company", "Memorise a script word for word", "Skip sleep", "Avoid reading the job description"], 0),
    ] },
    { module: 1, title: "Technical Interview and Resume Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("When you get a coding question, the first step should be…", ["Start typing code at once", "Clarify the problem and edge cases", "Say you don't know", "Ask for the answer"], 1),
      q("Why think aloud in a technical interview?", ["To waste time", "So the interviewer can follow your reasoning and give hints", "To confuse them", "It is not needed"], 1),
      q("What does ATS stand for?", ["Applicant Tracking System", "Automatic Testing Software", "Advanced Technical Screening", "Application Test Score"], 0),
      q("Which resume bullet is strongest?", ["Worked on a website", "Built a React app used by 120 students, cutting load time by 35%", "Responsible for many things", "Did coding"], 1),
      q("A resume for a fresher should usually be…", ["1 page", "4 pages", "8 pages", "No limit"], 0),
    ] },
  ],
  mcqs: [
    { module: 0, title: "Interview Skills MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which of these is NOT recommended in an HR interview?", ["Eye contact", "Honest examples", "Speaking badly about a previous employer", "Asking questions at the end"], 2),
      q("The best time to discuss salary is usually…", ["In the first minute", "When the interviewer or HR brings it up", "Never", "Before the interview starts"], 1),
      q("When you do not know an answer in a technical round, you should…", ["Make up a confident answer", "Say what you know, reason it out, and be honest about the gap", "Stay silent", "Leave"], 1),
      q("An elevator pitch is…", ["A very short summary of who you are and what you offer", "A lift inspection", "A salary negotiation", "A resume format"], 0),
      q("Good questions to ask the interviewer include…", ["Questions about the team, work and growth", "Only salary questions", "Nothing", "Why they chose their job"], 0),
    ] },
  ],
  mock: { title: "Interview Preparation Mock Test 1", duration: 10, qs: [
    q("The 'R' in STAR is for…", ["Reason", "Result", "Role", "Review"], 1),
    q("Which section usually comes first on a fresher's resume?", ["Hobbies", "Education/Summary", "References", "Salary"], 1),
    q("Which file format is safest for sending a resume?", ["PDF", "PNG", "PPT", "ZIP"], 0),
    q("Which habit helps the most in a coding interview?", ["Staying silent", "Dry-running your code with an example", "Writing without reading the question", "Avoiding edge cases"], 1),
    q("A behavioural question starts with…", ["'Tell me about a time when…'", "'What is a pointer?'", "'Write a function…'", "'Define polymorphism'"], 0),
    q("In a group discussion you should…", ["Interrupt others", "Listen, add useful points and be respectful", "Stay silent", "Argue loudly"], 1),
    q("Which is the best way to describe a project in an interview?", ["Problem, your role, tech used, result", "Only the tech names", "Only the project title", "A long unstructured story"], 0),
    q("Showing up for an interview should be…", ["Exactly at the start time", "10-15 minutes early", "30 minutes late", "Any time"], 1),
    q("Which is the strongest sign of preparation?", ["Knowing the company's products and the role", "Having a fancy bag", "Memorising jokes", "Avoiding questions"], 0),
    q("After the interview, a good step is…", ["Send a short thank-you message", "Call every hour", "Post negative comments", "Ignore the company"], 0),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "Tell me about yourself.", answer: "Use Present, Past, Future in about a minute: who you are now (final-year CS student and key skills), one or two proof points (a project or internship with a result), and why you want this role. Do not read your resume." },
    { module: 0, difficulty: "Medium", question: "What are your strengths and weaknesses?", answer: "Pick two strengths linked to the job and support each with a one-line example. For the weakness, name a real but fixable one and explain how you are improving it, so it shows self-awareness and growth." },
    { module: 0, difficulty: "Medium", question: "Why should we hire you?", answer: "Link your skills to the job description: the technologies you know, a project that proves them, and your attitude to learn fast and work in a team. Keep it specific and confident, not arrogant." },
    { module: 1, difficulty: "Medium", question: "Explain your best project.", answer: "Describe the problem, who it helps, your role, the architecture and tech stack, one hard problem you solved, and the result or what you would improve next. Be ready for questions on any file or feature you mention." },
    { module: 1, difficulty: "Medium", question: "What would you do if you are stuck on a problem during the interview?", answer: "Stay calm, say what you have tried, break the problem into smaller parts, try a simple example, and ask a clarifying question or for a hint. Showing structured thinking matters more than instantly knowing the answer." },
  ],
};
