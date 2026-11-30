import Habit from "../models/Habit.js";
import Log from "../models/Log.js";
import { format, subDays, startOfWeek, endOfWeek } from "date-fns";
import {
  callGemini,
  generateLocalMorning,
  generateLocalWeeklyReport,
  generateLocalRecoveryPlan,
  defaultSuggestions,
} from "../utils/aiEngine.js";

// @desc    Get morning motivational message
// @route   GET /api/ai/morning
export const getMorningMotivation = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user._id, isArchived: false });
    const s30 = format(subDays(new Date(), 30), "yyyy-MM-dd");
    const e30 = format(new Date(), "yyyy-MM-dd");
    const logs = await Log.find({
      userId: req.user._id,
      completedDate: { $gte: s30, $lte: e30 },
    });

    const apiKey = req.user.geminiKey || process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `You are a warm, encouraging personal habit coach. The user's name is ${req.user.name}.
Active habits: ${habits.map((h) => h.name).join(", ") || "None yet"}.
Write a short 2-sentence morning motivational spark to start their day strong. Focus on discipline and momentum. Return markdown.`;
        const content = await callGemini(apiKey, prompt);
        if (content) return res.json({ content });
      } catch (err) {
        console.warn("Gemini call failed for morning, using local fallback:", err.message);
      }
    }

    const content = generateLocalMorning(req.user.name, habits, logs);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to generate morning motivation" });
  }
};

// @desc    Generate weekly narrative report
// @route   POST /api/ai/weekly-report
export const generateWeeklyReport = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user._id, isArchived: false });
    const now = new Date();
    const startStr = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
    const endStr = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");

    const weekLogs = await Log.find({
      userId: req.user._id,
      completedDate: { $gte: startStr, $lte: endStr },
    });

    const apiKey = req.user.geminiKey || process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `Analyze this week's habit progress for ${req.user.name}:
Habits: ${habits.map((h) => h.name).join(", ")}.
Total completions this week: ${weekLogs.length} of ${habits.length * 7} possible.
Write a structured weekly report in markdown with:
1. Executive Summary & Weekly Completion Rate
2. 🌟 Best performing habit
3. ⚠️ Area for improvement
4. 💡 1 actionable tip for next week.`;
        const content = await callGemini(apiKey, prompt);
        if (content) return res.json({ content });
      } catch (err) {
        console.warn("Gemini weekly report call failed, using local fallback:", err.message);
      }
    }

    const content = generateLocalWeeklyReport(habits, weekLogs, req.user);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to generate weekly report" });
  }
};

// @desc    Suggest habits based on categories
// @route   POST /api/ai/suggest-habits
export const suggestHabits = async (req, res) => {
  try {
    const apiKey = req.user.geminiKey || process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const habits = await Habit.find({ userId: req.user._id });
        const existing = habits.map((h) => h.name).join(", ");
        const prompt = `The user is already tracking: ${existing || "none"}.
Suggest 5 high-impact, atomic habits they can add.
Return ONLY valid JSON array with objects matching: { "name": string, "description": string, "category": string, "frequency": "daily"|"weekly", "icon": string (single emoji) }`;
        const text = await callGemini(apiKey, prompt);
        const match = text.match(/\[[\s\S]*\]/);
        if (match) {
          const suggestions = JSON.parse(match[0]);
          return res.json({ suggestions });
        }
      } catch (err) {
        console.warn("Gemini suggest call failed, using default list:", err.message);
      }
    }

    res.json({ suggestions: defaultSuggestions });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to suggest habits" });
  }
};

// @desc    Generate streak recovery comeback plan
// @route   POST /api/ai/recovery-plan
export const getRecoveryPlan = async (req, res) => {
  try {
    const { habitId } = req.body;
    let habit = null;
    if (habitId) {
      habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    }
    if (!habit) {
      habit = await Habit.findOne({ userId: req.user._id });
    }

    const apiKey = req.user.geminiKey || process.env.GEMINI_API_KEY;

    if (apiKey && habit) {
      try {
        const prompt = `The user's streak for their habit "${habit.name}" broke.
Create a supportive, actionable 3-Day Streak Recovery Plan using behavioral psychology (Atomic Habits).
Day 1: Micro-action. Day 2: Habit stacking. Day 3: Full execution. Keep it under 150 words in markdown.`;
        const content = await callGemini(apiKey, prompt);
        if (content) return res.json({ content });
      } catch (err) {
        console.warn("Gemini recovery call failed, using local fallback:", err.message);
      }
    }

    const content = generateLocalRecoveryPlan(habit);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to generate recovery plan" });
  }
};

// @desc    Chat with AI habit coach
// @route   POST /api/ai/chat
export const chatWithCoach = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ message: "Question is required" });
    }

    const apiKey = req.user.geminiKey || process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const habits = await Habit.find({ userId: req.user._id, isArchived: false });
        const habitsSummary = habits.map((h) => `${h.name} (${h.category})`).join(", ");
        const sys = `You are a supportive, knowledgeable AI habit coach inside HabitPulse. The user is ${req.user.name}. Their active habits are: ${habitsSummary || "None yet"}. Keep your advice practical, compassionate, and concise. Format with clean markdown.`;
        const content = await callGemini(apiKey, question, sys);
        if (content) return res.json({ content });
      } catch (err) {
        console.warn("Gemini chat call failed, using fallback coach:", err.message);
      }
    }

    // Fallback response generator
    const q = question.toLowerCase();
    let reply = `Here's a key principle from habit science: **Make it easy, make it obvious, and don't break the chain.** When building consistency, prioritize showing up over doing a lot on any single day.`;

    if (q.includes("streak") || q.includes("miss") || q.includes("break")) {
      reply = `**Rule of thumb for streaks:** *Never miss twice.* Missing one day is an accident; missing two days is the start of a new, counter-productive habit. Focus entirely on completing your habit tomorrow!`;
    } else if (q.includes("time") || q.includes("morning") || q.includes("night")) {
      reply = `**Best timing for habits:** Try **habit stacking** — pairing your new habit immediately after an established routine (e.g., *"After I pour my morning coffee, I will meditate for 5 minutes"*).`;
    } else if (q.includes("motivat") || q.includes("hard") || q.includes("lazy")) {
      reply = `Motivation is fickle; **systems** are what create enduring habits. Reduce the friction to start to less than 2 minutes (the *Two-Minute Rule*). Once you start, momentum takes over!`;
    }

    res.json({ content: reply });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to answer question" });
  }
};
