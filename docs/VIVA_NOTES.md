# PrepGenius AI: Viva Notes

Read this the night before. Say it in your own words.

---

## 1. Your 60-second pitch
"PrepGenius AI is a learning-analytics platform for placement preparation. Students learn from free courses, practise with quizzes, mock tests and brain games, and revise their mistakes with a spaced-repetition Mistake Garden. Machine learning turns their activity into guidance: a classifier finds weak topics, a regressor estimates placement readiness, and K-Means groups students into Strong, Average and Needs help. Faculty get a separate console to see who needs help, answer doubts, and upload course content from documents."

## 2. Demo order (about 6 minutes)
1. **Student login, Dashboard:** readiness ring, weak topics with suggested modules.
2. **Courses:** open one, take a quiz, get one answer wrong on purpose.
3. **Mistake Garden:** the wrong answer is now a plant; show revision pointers and the reminder.
4. **Brain Games:** play one round of Logic Gates; show the skill profile and pattern analysis.
5. **Resume Analyzer:** upload a resume + job description; show matched and missing skills and the score breakdown.
6. **Doubts:** post a doubt.
7. **Switch to admin:** Overview (groups chart), Students list, open one student (weak topics, mentors), reply to the doubt in Doubts, ML Insights, Import from document.

Tip: before the demo, make 2 or 3 test student accounts and let them take a few quizzes so the faculty pages are not empty.

## 3. The ML models in one table
| Model | Type | Algorithm | Result |
|---|---|---|---|
| Weak-topic classifier | Supervised classification | Gradient Boosting | 81.3% test accuracy (baseline 42.5%) |
| Readiness predictor | Supervised regression | Gradient Boosting | MAE 2.73, R² 0.976 (baseline MAE 18.44) |
| Student segmentation | Unsupervised clustering | K-Means, k = 3 | Silhouette 0.242 |
| Content recommender | Information retrieval | TF-IDF + cosine similarity | No training |
| Resume matcher | Skill extraction + similarity | Skill lexicon (96 skills) + TF-IDF | Explainable score |

## 4. Questions you WILL be asked, with answers

**Q: What is machine learning here? Isn't it just calling Gemini?**
No. Gemini is used only for text feedback (resume comments, chat, study plan). The weak-topic model, readiness model, clustering and recommender are trained or built by me with scikit-learn and run in my own FastAPI service. They work without Gemini.

**Q: Where did your training data come from?**
It is simulated. A new platform has no history, so I generated 6,000 realistic rows per model from rules plus noise. The models therefore learn those rules. In the live app, all inputs are real student activity. The training scripts can be re-run on real attempts. I say this openly, and the notebooks report it too.

**Q: Then is 81% accuracy meaningful?**
It shows the pipeline works and beats the 42.5% baseline, but it is not proof of real-world accuracy. I would re-measure after collecting real data.

**Q: Why Gradient Boosting?**
I compared three algorithms with cross-validation and a held-out test set. Gradient Boosting had the best test score, but all three were within about 1 percentage point. I chose it for handling non-linear effects once real data arrives, not because it is dramatically better.

**Q: Linear Regression got almost the same readiness score. Why not use it?**
Correct, and the notebook says so. Because my simulated target is nearly a weighted sum, a linear model fits it well. Gradient Boosting is slightly better (MAE 2.73 vs 2.78) and can model non-linear patterns, such as a cap on useful mock tests. The simple model would also be a fair choice.

**Q: What do MAE and R² mean?**
MAE: the average error in score points; mine is about 2.7 out of 100. R²: the share of variation explained; 0.976 means about 97.6%. The baseline that always predicts the mean has R² near 0.

**Q: What is a baseline and why show it?**
A model with no intelligence (always predict the most common class or the mean). It shows that my model actually learned something.

**Q: Why train/test split?**
80% to learn, 20% hidden for an honest score. Using the same data to train and test would overstate accuracy.

**Q: What is cross-validation?**
Splitting the training data into 5 parts, training on 4 and checking on 1, rotating, then averaging. It shows the score is stable and not a lucky split.

**Q: What is a confusion matrix?**
A table of real versus predicted classes. In mine, all errors are between neighbouring classes; Weak was never predicted as Strong.

**Q: How does K-Means work?**
It picks k centre points, assigns each student to the nearest centre, moves each centre to the average of its students, and repeats until stable. I standardise features first so no feature dominates by scale.

**Q: Why k = 3? Your silhouette is low.**
Three groups are what a teacher can act on (needs help, average, strong). Silhouette is highest at k = 2 (0.36) and 0.242 at k = 3, which means clusters overlap at the edges, as real student behaviour does. I also checked the clusters against the readiness model: 98% of "Needs help" students have readiness below 40.

**Q: K-Means gives numbers 0, 1, 2. How do you get "Strong"?**
After fitting, I rank clusters by their average readiness and name the highest one Strong. K-Means itself has no names.

**Q: What is TF-IDF and cosine similarity?**
TF-IDF turns text into numbers: words frequent in one document but rare overall get high weight. Cosine similarity measures the angle between two such vectors; closer to 1 means more similar. I use it to find the notes most related to a wrong answer or a question.

**Q: Explain the AI assistant. Is it just Gemini?**
It is retrieval-augmented. For each question, my TF-IDF recommender finds the most relevant notes in the student's own courses, and those snippets plus the student's weak topics are added to Gemini's instructions. The reply ends with "From your courses: ..." so the student sees the source.

**Q: How is the resume score calculated?**
It is explainable: keyword match 40%, sections 20%, measurable impact 20%, contact details 10%, length 10%. Gemini's rating is averaged in when available. If Gemini fails, the ML score still works.

**Q: How does the Mistake Garden work?**
Each wrong answer becomes a card in box 0. When the student remembers it, it moves up a box and the next review is further away (1, 3, 7, 14, 30 days). If they forget, it moves down and returns tomorrow. This is the Leitner spaced-repetition system. A background job sends one reminder per user per day.

**Q: What do the games analyse?**
Accuracy, speed against a target time, accuracy per category (for example XOR gates or recursion questions), the slope of accuracy over recent plays (improving, steady, declining), consistency (standard deviation), and whether wrong answers are faster than right ones, which suggests rushing. These are statistics, not machine learning, and I call them that.

**Q: How are students evaluated?**
85% ML readiness plus 15% game skill score. The readiness score comes from progress, quiz accuracy, mocks, streak, notes read and weak-topic ratio. Alerts are rules, such as inactive for 7 days or low quiz accuracy.

**Q: How does peer-mentor matching work?**
For a student in the Needs help or Average group, it picks students from the Strong group who are enrolled in the same course, ranked by readiness.

**Q: What if the ML service is down?**
The Node API catches the error and the UI shows a message; the faculty pages fall back to a simple rule-based grouping and tell the user. Nothing crashes.

**Q: How is security handled?**
Passwords are hashed with bcrypt. Routes need a JWT. Admin routes check the admin flag on the server. A student can only open their own doubts, checked on the server, not in the browser.

**Q: How does document import work?**
Faculty upload a .docx, .pdf or .txt written in a simple template. The server extracts the text, my parser splits it into sections, detects the type (note, MCQ, quiz, mock test, resource, interview question), shows a preview, and saves the items after confirmation.

**Q: Why MongoDB?**
Content types have different shapes (a quiz has questions, a video has a URL), and documents handle that flexibly. Mongoose adds schemas where structure matters.

**Q: Why a separate Python service?**
scikit-learn is Python. A small FastAPI service keeps ML separate from the Node API, so models can be retrained or replaced without touching the rest.

## 5. Tough questions (stay calm, be honest)
- **"Is this really your own work?"** Say how you built it: you designed the features and the flow, used AI assistance to write the code, and you can explain every part. Then explain any part they point to. Use section 4 to practise.
- **"What would you improve?"** Retrain on real data on a schedule; add automated tests; real-time chat with websockets; deploy with Docker; separate faculty and admin roles.
- **"What are the limitations?"** Simulated training data, few real students for clustering, Gemini quota dependence, no automated browser tests.
- **"How would you evaluate it on real users?"** Compare predicted readiness with actual placement-test scores, and track whether students who follow weak-topic suggestions improve in later quizzes.

## 6. Where things live in the code
| Feature | Files |
|---|---|
| Weak-topic model | ml-service/train_weak_topic.py, main.py (/predict/weak-topics), backend/controllers/mlController.js |
| Readiness model | ml-service/train_readiness.py, main.py (/predict/readiness) |
| Segmentation | ml-service/segmentation.py, main.py (/predict/segment) |
| Recommender | ml-service/main.py (/recommend) |
| Resume matcher | ml-service/resume_skills.py, backend/controllers/resumeAnalyzerController.js |
| Student evaluation | backend/services/studentEvaluator.js, controllers/facultyController.js |
| Game analytics | backend/services/gameAnalytics.js, frontend/src/components/games/ |
| Mistake Garden | backend/services/mistakeService.js, controllers/gardenController.js, services/revisionReminder.js |
| Doubts | backend/models/Doubt.js, controllers/doubtController.js, frontend/src/components/DoubtsWorkspace.jsx |
| Document import | backend/services/documentParser.js, controllers/importController.js |
| Evaluation notebooks | ml-service/notebooks/01, 02, 03 (.ipynb) |

## 7. Before you walk in
- Start MongoDB-backed backend (node server.js), ml-service (uvicorn main:app --reload --port 8000) and frontend (npm run dev).
- Open the three notebooks once so you can show the plots.
- Have a student account with some activity and the admin account ready.
- Read sections 3 and 4 out loud once.

---

## 8. Roles, games and videos (added later)

**Q: How do roles work?**
Three roles: Student, Faculty, Admin. The login screen asks "I am a…" and the server checks it against the account's real role, so a student cannot enter as faculty. Faculty sign up on their own but cannot log in until the admin approves them. Role checks happen in the backend middleware, not only in the browser.

**Q: What can each role do?**
Student: learn, quizzes, mocks, games, doubts, resume, study plan. Faculty: upload courses/content/tests, manage game questions, see student reports and groups, answer doubts, choose peer mentors. Admin: everything faculty can, plus users and roles, approvals, platform statistics.

**Q: How are doubts handled?**
A student posts a doubt, and all faculty get a notification. Faculty can answer, or choose a strong student from the same course as a peer mentor. The mentor and the student are notified, and the mentor can reply in the same chat. Every reply notifies the other people in the chat.

**Q: How does the system suggest videos for weak topics?**
The weak-topic model flags a topic. Then the backend scores the course's videos by matching the topic/module words with each video's title and module, and shows the best matches. If the course has no video for that topic, a YouTube search link is shown instead.

**Q: Are the YouTube links real?**
They are public YouTube links collected from search results. Faculty can add, replace or remove videos in Admin > Content. Say that some links may go offline over time, which is why faculty can edit them.

**Q: How do the placement games work, and who controls them?**
Aptitude Blitz, Interview Quickfire and Debug the Bug read their questions from the database. Faculty add, edit, switch off or bulk-import questions and topics, and set time limits, in Admin > Games & Questions. Every play is saved, and the same analytics (accuracy per topic, speed, trend, consistency) feed the student's skill profile and the faculty evaluation.

**Q: A student could cheat by reading the answer in the browser.**
True. The answer index is sent to the browser for speed, because these are practice games, not exams. For graded tests the answer would be checked on the server. State this as a known limitation.

| Feature | Files |
|---|---|
| Roles and login | backend/utils/roles.js, controllers/authController.js, frontend/src/pages/Auth/LoginPage.jsx |
| Admin platform | backend/controllers/platformController.js, frontend pages AdminPlatformPage / AdminUsersPage |
| Game questions | backend/models/GameQuestion.js, controllers/gameController.js, frontend/src/pages/AdminGamesPage.jsx |
| Video suggestions | backend/controllers/mlController.js (addSuggestions), scripts/seedVideos.js |
| Doubt mentors | backend/controllers/doubtController.js, frontend/src/components/DoubtsWorkspace.jsx |

## 9. Roles and access (Student / Faculty / Admin)

**Rule: three separate worlds, one login page.**
- **Student** → student app only (courses, doubts with peers + faculty, games, ML dashboard). Students can never open /admin/*; the server also rejects their API calls.
- **Faculty** → Faculty Console only. They see ONLY the courses assigned to them: the students enrolled in those courses, the doubts of those courses (they answer and can pick a Strong student as peer mentor), and they upload content to those courses only. They cannot see other courses, other students, users, games or ML model details.
- **Admin** → Admin Console: all students, all courses, users & roles, faculty approval, assigning faculty to courses, platform stats, games & questions, ML insights.
- Faculty and admin are redirected away from student pages; the student sidebar has no admin link.

**How scoping works (say this in viva):** each Course stores a `faculty` list. A helper `teachingSlugs(user)` returns the courses a faculty teaches (admin = everything). Every faculty API (students, doubts, content, courses) filters by that list, and middleware blocks writes to courses they don't teach. So it is enforced on the server, not just hidden in the UI.

**Admin must first:** approve the faculty account (Users & roles), then tick that faculty in Courses → Edit → "Faculty who teach this course".
