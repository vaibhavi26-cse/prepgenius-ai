# PrepGenius AI: Project Report

**An AI/ML-powered placement-preparation and learning-analytics platform**

---

## 1. Abstract
PrepGenius AI helps final-year students prepare for placements and helps faculty understand how their students are doing. Students enrol in free courses, learn from notes, videos, quizzes and mock tests, practise with brain games, and revise their mistakes with a spaced-repetition "Mistake Garden". Behind the interface, several machine-learning components predict weak topics, estimate placement readiness, group students into performance clusters, recommend study material and match resumes to job descriptions. Faculty get a separate console that evaluates every student, flags those who need help, answers doubts and manages course content.

## 2. Problem statement
- Students do not know **which topics** to focus on, so they revise what they already know.
- Placement readiness is guessed, not measured.
- Faculty cannot easily see **who is falling behind** until exam results arrive.
- Learning material, doubts, practice and resume help are spread over many tools.

## 3. Objectives
1. One platform for courses, practice, doubts and placement preparation.
2. Use ML to turn student activity into **actionable guidance** (what to study next).
3. Give faculty an evaluation console with early-warning signals and peer-mentor suggestions.
4. Let faculty add course content quickly by uploading documents.

## 4. Technology stack
| Layer | Technology |
|---|---|
| Frontend | React + Vite, React Router, Axios |
| Backend API | Node.js, Express (ES modules), JWT authentication |
| Database | MongoDB Atlas with Mongoose |
| ML service | Python, FastAPI, scikit-learn, pandas, joblib |
| Generative AI | Google Gemini API (resume feedback, assistant, study plan, mock interview) |
| Document import | mammoth (.docx), pdf-parse (.pdf), multer |

## 5. System architecture
```
React frontend  --HTTP/JSON-->  Express API  --Mongoose-->  MongoDB Atlas
                                    |
                                    +--HTTP-->  FastAPI ML service (scikit-learn models)
                                    +--HTTPS--> Gemini API
```
The Express API is the only component the browser talks to. It checks the JWT, applies role rules (student or admin/faculty), reads and writes the database, and calls the ML service for predictions. If the ML service is offline the API degrades gracefully and the UI says so instead of failing.

## 6. Modules

### 6.1 Student side
- **Courses:** free, admin-created; students enrol with one click. Content types: notes, PDFs, videos, MCQ sets, quizzes, mock tests, resources, interview questions.
- **Dashboard:** progress, streak, placement-readiness ring, weak topics with suggested modules/videos, Garden reminder.
- **Mistake Garden:** every wrong answer becomes a plant. Revision uses the Leitner spaced-repetition system (boxes with review gaps of 1, 3, 7, 14 and 30 days). Students get revision pointers (key sentences from related notes), a quick quiz, and bell notifications when revision is due.
- **Brain Games:** four games (Number Sequence, Memory Grid, Logic Gates, Code Output). Every round is recorded and analysed for speed, accuracy, trends and weak categories.
- **Doubts:** students post a doubt on a course; faculty reply in a chat thread; the student gets a notification.
- **Resume Analyzer:** ML skill matching plus Gemini feedback; links missing skills to course content.
- **AI Study Plan:** built around the student's real weak topics and courses.
- **AI Assistant:** answers using the student's own course notes (retrieval) plus their weak-topic context.
- **Placement Hub and Mock Interview.**

### 6.2 Faculty / admin console
- **Overview:** class statistics, student groups, top students, students needing attention.
- **Students:** every student with group, evaluation score, quiz and mock performance, game skills, streak, last activity and alerts. A detail page shows weak and strong topics, game insights, suggested peer mentors, doubts, and a button to send a notification.
- **ML Insights:** model metrics, service status and the weakest topics across the class.
- **Courses and Content:** create courses, see counts of modules, notes, MCQs, quizzes, mock tests and videos; a content library table with search, filters and sorting.
- **Import from document:** upload a .docx, .pdf or .txt in a simple template; the system detects notes, MCQs, quizzes, mock tests, resources and interview questions and saves them in the right format after a preview.
- **Doubts inbox** with a live chat view.

## 7. Machine-learning components

### 7.1 Weak-topic classifier (supervised classification)
- **Goal:** classify a topic as Weak, Average or Strong for a student.
- **Features:** attempts, accuracy, average time per question, recent trend, days since practice, notes read.
- **Models compared:** Logistic Regression, Random Forest, Gradient Boosting (plus a majority-class baseline).
- **Result (held-out test set, 1,200 rows):** Gradient Boosting 81.3% accuracy, macro-F1 0.81, versus 42.5% for the baseline. Logistic Regression scored 80.6%, so the models are very close. The model never confused Weak with Strong in the test set.
- **Most important feature:** accuracy (about 86% of importance).

### 7.2 Placement-readiness predictor (supervised regression)
- **Goal:** predict a 0 to 100 readiness score.
- **Features (7):** progress, quiz accuracy, mocks taken, mock score, streak, notes read, weak-topic ratio.
- **Result (held-out test set):** Gradient Boosting MAE 2.73 points, R² 0.976. The mean-predictor baseline has MAE 18.44. Linear Regression is almost as good (MAE 2.78, R² 0.9745) because the simulated target is close to a weighted sum.

### 7.3 Student segmentation (unsupervised clustering)
- **Goal:** group students into Strong, Average and Needs help without labels.
- **Method:** K-Means, k = 3, on standardised features. Clusters are named after fitting by their average readiness.
- **Result:** silhouette score 0.242 (k = 2 scores 0.36; k = 3 is chosen because three actionable groups are needed). The clusters agree with the readiness model: 98% of the "Needs help" cluster has readiness below 40, and 66% of the "Strong" cluster is 70 or above.
- **Use:** faculty overview, student list and peer-mentor matching.

### 7.4 Content recommender (information retrieval)
TF-IDF vectors and cosine similarity find the notes and videos most relevant to a wrong answer, a missing resume skill or an assistant question. No training is needed.

### 7.5 Resume matcher
A lexicon of 96 technical skills with spelling variants finds the skills a job description asks for and which of them the resume mentions. TF-IDF cosine similarity gives overall text similarity. The final ATS score is explainable: keyword match 40%, sections 20%, measurable impact 20%, contact details 10%, length 10%, blended with Gemini's qualitative rating when Gemini is available.

### 7.6 Game analytics (statistics)
Per-game accuracy, linear-regression slope of recent accuracy (improving, steady or declining), standard deviation (consistency), speed against a target time, accuracy by round category, and a rushing-versus-second-guessing check comparing time on right and wrong answers.

### 7.7 Student evaluation
Overall evaluation = 85% ML readiness + 15% game skill score (readiness alone if the student has not played). Alerts are rule-based: inactivity, low quiz accuracy, no mocks, mostly weak topics, broken streak, low game skills, open doubts.

## 8. Data and honesty about training data
The three trained models use **simulated training data** (6,000 rows each) generated from realistic rules with added noise, because a new platform has no historical student data. All live predictions use **real student activity** as input. Evaluation notebooks (in `ml-service/notebooks`) report honest metrics against baselines. The scripts can be re-run on real attempts once enough accumulate.

## 9. Database design (main collections)
User, Course, Enrollment, Content, QuizAttempt, MockTestAttempt, UserProgress, MistakeCard, GameAttempt, Doubt (with embedded messages), Notification, StudyPlan, ChatMessage.

## 10. Security
- Passwords hashed; JWT authentication on all private routes.
- Admin-only routes protected by a middleware that checks the admin flag on the server.
- Doubt access is checked on the server: a student can only open their own doubts; faculty can open all.
- The server decides whether a chat message came from faculty or student.

## 11. Testing and evaluation
- ML models evaluated on held-out data with baselines (notebooks 01 to 03).
- Parser self-tests for the document importer.
- Statistical analytics tested on sample data.
- Manual end-to-end testing of every screen.

## 12. Limitations
- Models are trained on simulated data; real-world accuracy must be re-measured.
- With few real students, clusters are less meaningful, so exact scores and alerts are always shown too.
- Gemini features depend on an external API and quota.
- No automated browser tests yet.

## 13. Future scope
Retrain models on real attempts on a schedule; add confidence intervals; email or WhatsApp reminders; live chat with websockets; richer game types; role separation between admin and faculty; deployment with Docker.

## 14. Conclusion
PrepGenius AI goes beyond a content website: it measures students, explains the measurement, and gives both students and faculty clear next actions.
