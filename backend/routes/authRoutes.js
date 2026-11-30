import express from "express";
import {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  firebaseAuth,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/firebase", firebaseAuth);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

export default router;
