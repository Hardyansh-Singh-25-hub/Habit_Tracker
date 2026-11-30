import express from "express";
import {
  getMorningMotivation,
  generateWeeklyReport,
  suggestHabits,
  getRecoveryPlan,
  chatWithCoach,
} from "../controllers/aiController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // All AI routes require authentication

router.get("/morning", getMorningMotivation);
router.post("/weekly-report", generateWeeklyReport);
router.post("/suggest-habits", suggestHabits);
router.post("/recovery-plan", getRecoveryPlan);
router.post("/chat", chatWithCoach);

export default router;
