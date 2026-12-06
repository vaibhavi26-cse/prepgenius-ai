import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Automatically attach the saved token to every request, if it exists
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("prepgenius_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getPublicStats = () => API.get("/public/stats");
export const signupUser = (data) => API.post("/auth/signup", data);
export const loginUser = (data) => API.post("/auth/login", data);
export const forgotPasswordUser = (data) =>
  API.post("/auth/forgot-password", data);
export const resetPasswordUser = (token, data) =>
  API.post(`/auth/reset-password/${token}`, data);
export const getMe = () => API.get("/user/me");
export const updateProfile = (data) => API.put("/user/profile", data);
export const getContentBySubject = (subject) => API.get(`/content/${subject}`);
export const getProgressForSubject = (subject) =>
  API.get(`/progress/${subject}`);
export const toggleProgress = (contentId) =>
  API.post("/progress/toggle", { contentId });
export const submitQuizAttempt = (contentId, answers) =>
  API.post(`/content/${contentId}/submit`, { answers });
export const submitMockTestAttempt = (contentId, data) =>
  API.post(`/content/${contentId}/submit-mocktest`, data);
export const getAllContentAdmin = (params) =>
  API.get("/content/admin/all", { params });
export const createContent = (data) => API.post("/content", data);
export const updateContent = (id, data) => API.put(`/content/${id}`, data);
export const deleteContent = (id) => API.delete(`/content/${id}`);
export const getSubjectsSummary = () => API.get("/content/summary");
export const getDSATracker = () => API.get("/placement/dsa-tracker");
export const updateDSAStatus = (contentId, status) =>
  API.post("/placement/dsa-tracker/status", { contentId, status });
export const uploadFile = (formData) =>
  API.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getResumeTemplates = () => API.get("/placement/resume-templates");
export const getCompanyList = () => API.get("/placement/companies");
export const getCompanyQuestions = (company) =>
  API.get("/placement/company-questions", { params: { company } });
export const getInterviewStories = () => API.get("/placement/interview-stories");
export const createInterviewStory = (data) => API.post("/placement/interview-stories", data);
export const toggleStoryHelpful = (id) => API.post(`/placement/interview-stories/${id}/helpful`);
export const getChallenges = () => API.get("/placement/challenges");
export const updateChallengeStatus = (contentId, status) =>
  API.post("/placement/challenges/status", { contentId, status });
export const getChatHistory = () => API.get("/ai/messages");
export const sendChatMessage = (message) => API.post("/ai/messages", { message });
export const clearChatHistory = () => API.delete("/ai/messages");
export const analyzeResume = (formData) =>
  API.post("/resume/analyze", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const startInterview = (subject, difficulty) =>
  API.post("/interview/start", { subject, difficulty });
export const nextInterviewTurn = (subject, difficulty, history, userAnswer) =>
  API.post("/interview/turn", { subject, difficulty, history, userAnswer });
export const analyzeInterview = (subject, difficulty, history) =>
  API.post("/interview/analyze", { subject, difficulty, history });
export const generateStudyPlan = (goal, hoursPerDay, duration) =>
  API.post("/study-plan/generate", { goal, hoursPerDay, duration });
export const getMyStudyPlan = () => API.get("/study-plan/me");
export const toggleStudyWeek = (weekId) => API.post("/study-plan/toggle", { weekId });
export const getActivityHeatmap = (year) => API.get("/activity/heatmap", { params: { year } });
export const getActivityYears = () => API.get("/activity/years");
export const getActivityStreak = () => API.get("/activity/streak");
export const getMyNotifications = () => API.get("/notifications");
export const markNotificationRead = (id) => API.post(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.post("/notifications/read-all");
export const searchContent = (q) => API.get("/search", { params: { q } });
export const getDashboardOverview = () => API.get("/dashboard/overview");
export const getGoals = () => API.get("/goals");
export const createGoal = (text) => API.post("/goals", { text });
export const toggleGoal = (id) => API.post(`/goals/${id}/toggle`);
export const deleteGoal = (id) => API.delete(`/goals/${id}`);
export const deleteNotification = (id) => API.delete(`/notifications/${id}`);
export const clearAllNotifications = () => API.delete("/notifications");
export const getCourseCatalog = () => API.get("/courses");
export const getMyCourses = () => API.get("/courses/mine");
export const enrollCourse = (id) => API.post(`/courses/${id}/enroll`);
export const unenrollCourse = (id) => API.delete(`/courses/${id}/enroll`);
export const adminGetCourses = () => API.get("/courses/admin/all");
export const adminCreateCourse = (data) => API.post("/courses", data);
export const adminUpdateCourse = (id, data) => API.put(`/courses/${id}`, data);
export const adminDeleteCourse = (id, force = false) =>
  API.delete(`/courses/${id}`, { params: force ? { force: true } : {} });
export const adminGetCourseStudents = (id) => API.get(`/courses/${id}/students`);
export const adminRemoveStudent = (id, userId) =>
  API.delete(`/courses/${id}/students/${userId}`);
export const uploadVideoFile = (formData) =>
  API.post("/upload/video", formData, { timeout: 600000 });
export const extractNoteText = (formData) => API.post("/upload/extract", formData);
export const recordVisit = (data) => API.post("/courses/visit", data);
export const getWeakTopics = () => API.get("/ml/weak-topics");
export const getReadiness = () => API.get("/ml/readiness");
export const getGarden = () => API.get("/garden");
export const getGardenPractice = () => API.get("/garden/practice");
export const waterPlant = (id, selectedIndex) =>
  API.post(`/garden/${id}/water`, { selectedIndex });
export const getPlantHelp = (id) => API.get(`/garden/${id}/help`);
export const getFlashcards = () => API.get("/garden/flashcards");
export const reviewPlant = (id, knew) => API.post(`/garden/${id}/review`, { knew });
export const getGardenSummary = () => API.get("/garden/summary");
export const adminParseDocument = (file) => {
  const fd = new FormData();
  fd.append("file", file);
  return API.post("/admin/import/parse", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};
export const adminParseText = (text) => API.post("/admin/import/parse-text", { text });
export const adminCommitImport = (subject, items) =>
  API.post("/admin/import/commit", { subject, items });
export const getDoubts = (params) => API.get("/doubts", { params });
export const getDoubt = (id) => API.get(`/doubts/${id}`);
export const createDoubt = (data) => API.post("/doubts", data);
export const sendDoubtMessage = (id, text) => API.post(`/doubts/${id}/messages`, { text });
export const setDoubtStatus = (id, status) => API.patch(`/doubts/${id}/status`, { status });
export const getMentorSuggestions = (id) => API.get(`/doubts/${id}/mentor-suggestions`);
export const assignDoubtMentor = (id, mentorId) => API.patch(`/doubts/${id}/mentor`, { mentorId });
export const submitGameAttempt = (data) => API.post("/games/attempts", data);
export const getGameInsights = () => API.get("/games/insights");
export const platformStats = () => API.get("/platform/stats");
export const platformUsers = (params) => API.get("/platform/users", { params });
export const platformUpdateUser = (id, data) => API.patch(`/platform/users/${id}`, data);
export const platformCreateUser = (data) => API.post("/platform/users", data);
export const getGameConfig = () => API.get("/games/config");
export const getGameQuestions = (game) => API.get("/games/questions", { params: { game } });
export const adminGameQuestions = (params) => API.get("/games/admin/questions", { params });
export const adminCreateGameQuestion = (data) => API.post("/games/admin/questions", data);
export const adminUpdateGameQuestion = (id, data) => API.put(`/games/admin/questions/${id}`, data);
export const adminDeleteGameQuestion = (id) => API.delete(`/games/admin/questions/${id}`);
export const adminBulkGameQuestions = (questions) => API.post("/games/admin/questions/bulk", { questions });
export const adminGameSetting = (game, data) => API.put(`/games/admin/settings/${game}`, data);
export const facultyOverview = () => API.get("/faculty/overview");
export const facultyStudents = () => API.get("/faculty/students");
export const facultyStudent = (id) => API.get(`/faculty/students/${id}`);
export const facultyNudge = (id, message) => API.post(`/faculty/students/${id}/nudge`, { message });
export const facultyMlInfo = () => API.get("/faculty/ml-info");
export default API;

export const runProblemCode = (contentId, code) => API.post("/placement/run", { contentId, code });
export const getRecommendedProblems = () => API.get("/placement/recommended");
export const getDSAInsights = () => API.get("/placement/dsa-insights");

export const getProblemTests = (id) => API.get(`/placement/tests/${id}`);
export const submitCodeResult = (data) => API.post("/placement/submit-result", data);
export const getReviseSuggestions = (id) => API.get(`/placement/revise/${id}`);

export const getLeaderboard = (board, slug) => API.get(slug ? `/leaderboard/course/${slug}` : `/leaderboard/${board}`);
export const getMyRanks = () => API.get("/leaderboard/summary");

export const askPublicAssistant = (message, history) => axios.post(`${API.defaults.baseURL}/public/assistant`, { message, history });

export const getPrivateProfile = () => API.get("/user/private");
export const savePrivateProfile = (data) => API.put("/user/private", data);

export const facultyDemographics = () => API.get("/faculty/demographics");
