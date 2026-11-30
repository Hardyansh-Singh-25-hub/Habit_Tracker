import express from "express";
import {
  getHabits,
  createHabit,
  updateHabit,
  archiveHabit,
  deleteHabit,
} from "../controllers/habitController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // All habit routes require authentication

router.route("/")
  .get(getHabits)
  .post(createHabit);

router.route("/:id")
  .put(updateHabit)
  .delete(deleteHabit);

router.put("/:id/archive", archiveHabit);

export default router;
