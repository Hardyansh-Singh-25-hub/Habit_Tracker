import express from "express";
import {
  getTodayLogs,
  getLogsRange,
  getHeatmap,
  createLog,
  deleteLog,
} from "../controllers/logController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // All log routes require authentication

router.get("/today", getTodayLogs);
router.get("/range", getLogsRange);
router.get("/heatmap", getHeatmap);
router.post("/", createLog);
router.delete("/", deleteLog);

export default router;
