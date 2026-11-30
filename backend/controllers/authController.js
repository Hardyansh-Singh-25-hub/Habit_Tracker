import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";
import admin from "../config/firebase.js";

// @desc    Register a new user
// @route   POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please provide all required fields" });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
    });

    if (user) {
      res.status(201).json({
        token: generateToken(user._id),
        user: user.toSafeObject(),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (err) {
    res.status(500).json({ message: err.message || "Registration failed" });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (user && (await user.matchPassword(password))) {
      res.json({
        token: generateToken(user._id),
        user: user.toSafeObject(),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (err) {
    res.status(500).json({ message: err.message || "Login failed" });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    res.json({ user: req.user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch user" });
  }
};

// @desc    Update user profile & preferences
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, morningMotivation, geminiKey } = req.body;
    if (name !== undefined) user.name = name;
    if (morningMotivation !== undefined) user.morningMotivation = morningMotivation;
    if (geminiKey !== undefined) user.geminiKey = geminiKey;

    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to update profile" });
  }
};


// @desc    Authenticate via Firebase ID token (email/password or Google)
// @route   POST /api/auth/firebase
export const firebaseAuth = async (req, res) => {
  try {
    const { idToken, name, email, avatar } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: "Firebase ID token is required" });
    }

    // Verify the Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const firebaseUid = decodedToken.uid;
    const firebaseEmail = decodedToken.email || email;

    if (!firebaseEmail) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Check if user already exists by email
    let user = await User.findOne({ email: firebaseEmail.toLowerCase() });

    if (user) {
      // Update Firebase UID if not set yet
      if (!user.firebaseUid) {
        user.firebaseUid = firebaseUid;
        await user.save();
      }
    } else {
      // Create new user — no password needed for Firebase-authenticated users
      user = await User.create({
        name: name || decodedToken.name || firebaseEmail.split("@")[0],
        email: firebaseEmail.toLowerCase(),
        password: `firebase_${firebaseUid}_${Date.now()}`, // placeholder, never used for login
        avatar: avatar || decodedToken.picture || "",
        firebaseUid,
      });
    }

    res.json({
      token: generateToken(user._id),
      user: user.toSafeObject(),
    });
  } catch (err) {
    console.error("Firebase auth error:", err);
    res.status(401).json({
      message: err.message || "Firebase authentication failed",
    });
  }
};
