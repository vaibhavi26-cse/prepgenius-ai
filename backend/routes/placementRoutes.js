import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  getDSATracker,
  updateDSAStatus,
  getResumeTemplates,
  getCompanyList,
  getCompanyQuestionFiles,
  getChallenges,
  updateChallengeStatus,
  runCode,
  getProblemTests,
  submitResult,
  getReviseSuggestions,
  getRecommendedProblems,
  getDSAInsights,
} from "../controllers/placementController.js";
import {
  getInterviewStories,
  createInterviewStory,
  toggleHelpful,
} from "../controllers/interviewStoryController.js";




const router = express.Router();

router.get("/dsa-tracker", protect, getDSATracker);
router.post("/dsa-tracker/status", protect, updateDSAStatus);
router.get("/resume-templates", protect, getResumeTemplates);
router.get("/companies", protect, getCompanyList);
router.get("/company-questions", protect, getCompanyQuestionFiles);

router.get("/interview-stories", protect, getInterviewStories);
router.post("/interview-stories", protect, createInterviewStory);
router.post("/interview-stories/:id/helpful", protect, toggleHelpful);
router.get("/challenges", protect, getChallenges);
router.post("/challenges/status", protect, updateChallengeStatus);
router.post("/run", protect, runCode);
router.get("/tests/:id", protect, getProblemTests);
router.post("/submit-result", protect, submitResult);
router.get("/revise/:id", protect, getReviseSuggestions);
router.get("/recommended", protect, getRecommendedProblems);
router.get("/dsa-insights", protect, getDSAInsights);
export default router;