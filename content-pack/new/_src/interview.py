from lib import *
c=dict(title="Interview Prep",
notes=[
("Tell Me About Yourself","Module 1: HR Interview","Introduction","Use the present-past-future shape in about 60 to 90 seconds. Present: who you are now and what you study or build. Past: one or two things that prepared you (a project, an internship, a result). Future: why this role and company are the next step.\nKeep it relevant. Skip family history and hobbies unless they support the role. End with a clear link to the job: 'That is why I am excited about this opportunity.'\nPractise it aloud until it sounds natural, not memorised."),
("Answering with the STAR Method","Module 1: HR Interview","Behavioural questions","For 'tell me about a time when...' use STAR. Situation: set the scene briefly. Task: what you were responsible for. Action: what YOU did, step by step (use 'I', not 'we'). Result: the outcome, with numbers if possible, and what you learned.\nPrepare four stories: a teamwork story, a conflict or failure story, a leadership or initiative story and a deadline-pressure story. Most behavioural questions can be answered with one of these.\nKeep each answer under two minutes."),
("Strengths, Weaknesses and Tough Questions","Module 1: HR Interview","HR questions","Strengths: pick two that match the job and back each with a short proof. Weakness: pick a real, non-critical weakness and show what you are doing to improve it. Do not say 'I am a perfectionist'.\nWhy should we hire you: match your skills to the job description and add one unique point. Why do you want to leave or why this company: speak positively and research the company first.\nSalary: say you are open to the company's standard for the role and want to learn more about the responsibilities first."),
("Technical Interview Strategy","Module 2: Technical Round","Problem solving","Repeat the problem in your own words and ask about input size and edge cases. Start with a simple brute-force idea and say its complexity, then improve it. Think aloud so the interviewer follows your reasoning.\nWrite clean code with meaningful names, then test it with a small example and an edge case (empty input, one element, duplicates). State time and space complexity at the end.\nIf you are stuck, say what you have tried and ask for a hint. Staying calm matters more than instant answers."),
("Resume, Projects and Etiquette","Module 3: Preparation","Resume","Keep the resume to one page. Use strong action verbs and numbers: 'Built a REST API serving 500 requests per minute' beats 'Worked on backend'. List only skills you can answer questions on.\nBe ready to explain every project: the problem, your role, the tech stack, one hard bug you fixed and what you would improve.\nEtiquette: arrive 10 minutes early, test your camera and internet for online rounds, dress neatly, listen without interrupting, and ask one or two thoughtful questions at the end. Send a short thank-you email."),
],
mcqs=[
("Interview MCQ Set - HR","Module 1: HR Interview","Easy",[
("What does the 'A' in STAR stand for?","Answer","Action","Aim","Attitude","B","Situation, Task, Action, Result."),
("What is the best way to answer 'What is your weakness'?","Say you have none","Say perfectionism","Give a real, minor weakness and how you are improving","Blame others","C","It shows honesty and growth."),
("How long should 'Tell me about yourself' last?","10 seconds","1 to 2 minutes","5 minutes","As long as possible","B","Short and relevant."),
("In a behavioural answer you should mostly say?","We","I","They","One","B","Interviewers want your own contribution."),
("Which is a good question to ask at the end?","How much leave do I get?","What does success look like in the first six months?","When can I leave early?","Nothing","B","It shows interest in the role."),
("Before an online interview you should?","Test camera, mic and internet","Sleep through","Skip research","Change your resume","A","Avoid technical problems."),
]),
],
quizzes=[("Interview Quick Quiz - Technical Round","Module 2: Technical Round","Medium",[
("What should you do first when given a coding problem?","Start typing","Clarify the problem and edge cases","Say you cannot do it","Ask for the answer","B","Understanding avoids wrong solutions."),
("You get stuck. The best move is to?","Stay silent","Explain your thinking and ask for a hint","Give up","Guess randomly","B","Communication is part of the test."),
("After writing code you should?","Submit immediately","Test with examples and edge cases","Delete it","Rewrite everything","B","Testing catches bugs."),
("What should you state at the end of a solution?","Time and space complexity","Your salary","The language version","Nothing","A","Interviewers always ask."),
("A strong resume bullet contains?","Action verb and a number","Only responsibilities","Long paragraphs","Personal photos","A","Results are measurable."),
("Which skills should be on your resume?","All you have ever seen","Only ones you can discuss","Random keywords","Hobbies only","B","Be ready for follow-up questions."),
])],
mock=("Interview Prep Mock Test","Module 1: HR Interview",15,[
("Which structure helps answer behavioural questions?","STAR","SWOT","PERT","CRUD","A"),
("'Tell me about yourself' should focus on?","Childhood stories","Present, past and future relevant to the role","Salary","Friends","B"),
("Which is the best response to 'Why should we hire you?'","Because I need a job","Match skills to the job and add a unique strength","Say you are the best","Avoid answering","B"),
("When asked about a failure, you should?","Deny any failure","Describe it honestly and what you learned","Blame teammates","Change topic","B"),
("The ideal length of a fresher resume is?","One page","Five pages","Ten pages","Half a page","A"),
("A good habit during technical rounds is to?","Think aloud","Stay silent","Rush","Avoid questions","A"),
("When you do not know an answer, you should?","Make something up","Say what you know and how you would find out","Leave","Argue","B"),
("What should you research before the interview?","The company and role","Only salary","Nothing","The interviewer's family","A"),
("How early should you arrive?","About 10 minutes early","1 hour late","Exactly on time","30 minutes late","A"),
("Which question about salary is best early on?","Ask about the role first and stay flexible","Demand the highest amount","Refuse to talk","Lie","A"),
]),
interview=[
("Why do you want to work here?","Name two specific things about the company (a product, a technology, its culture) and connect them to your skills and goals, for example: 'I want to work on large-scale web products and your team does exactly that.'"),
("Where do you see yourself in five years?","Show ambition that fits the role: becoming a strong engineer, taking on more responsibility and growing with the company. Avoid mentioning competitors or leaving soon."),
("Tell me about a time you worked in a team.","Use STAR: describe the project and your part, what you did to help the team (for example fixing a blocker or splitting tasks), and the measurable result."),
("How do you handle pressure or deadlines?","Explain that you prioritise tasks, break work into small steps, communicate early if something is at risk and give a short real example."),
("Do you have any questions for us?","Always ask one or two: what a typical day looks like, how new joiners are trained, or what the team is working on now."),
],
videos=[("HR Interview",yt("-kNAoj7DJAc"),"Tell Me About Yourself - Interview Answers"),("HR Interview",yt("ijT2IzE_ylQ"),"10 Most Asked HR Interview Questions and Answers"),("HR Interview",yt("VytIm4IaqXY"),"Common Job Interview Questions and How to Answer Them")],
links=[("Interview Prep - InterviewBit","https://www.interviewbit.com/"),("STAR method guide - Indeed","https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique")])
write("interview",c)
