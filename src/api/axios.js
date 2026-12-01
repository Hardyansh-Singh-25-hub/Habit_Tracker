// ────────────────────────────────────────────────────────────────────────────
// STANDALONE LOCALSTORAGE & INTELLIGENT AI CLIENT
//
// Full offline functionality with persistent LocalStorage data:
// - Habits CRUD, archiving, reordering
// - Check-in logs (today, range, heatmap, stats, streaks)
// - Dynamic AI Weekly Report based on actual user data
// - Dynamic AI Habit Coach Chat & Recovery Plans
// - Optional live Google Gemini API integration when user enters API key in Settings
// ────────────────────────────────────────────────────────────────────────────
import realAxios from "axios";
import { format, subDays, parseISO } from "date-fns";
import { mockUser, mockHabits, mockLogs, mockAI } from "../utils/mockData.js";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const http = realAxios.create({
  baseURL: API_BASE_URL,
  timeout: 6000,
  headers: {
    "Content-Type": "application/json",
  },
});

http.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export const STORAGE_KEYS = {
  USER: "habit_tracker_user",
  HABITS: "habit_tracker_habits",
  LOGS: "habit_tracker_logs",
  GEMINI_KEY: "habit_tracker_gemini_key",
};

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const todayKey = () => format(new Date(), "yyyy-MM-dd");

// ─── LocalStorage Persistence Layer ───────────────────────────────────────────
const getStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Error reading ${key} from localStorage:`, e);
    return fallback;
  }
};

const setStored = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage:`, e);
  }
};

// Initialize default data if not present in localStorage
export const initializeStorage = () => {
  // No longer auto-populates mock data — new users start clean.
  // Mock data is only loaded when the demo user logs in (see loadDemoData).
  if (!localStorage.getItem(STORAGE_KEYS.HABITS)) {
    setStored(STORAGE_KEYS.HABITS, []);
  }
  if (!localStorage.getItem(STORAGE_KEYS.LOGS)) {
    setStored(STORAGE_KEYS.LOGS, []);
  }
};

// Load demo seed data for the demo user
export const loadDemoData = () => {
  setStored(STORAGE_KEYS.USER, mockUser);
  setStored(STORAGE_KEYS.HABITS, mockHabits);
  setStored(STORAGE_KEYS.LOGS, mockLogs);
};

// ─── Per-User Data Persistence ────────────────────────────────────────────────
// Saves the current user's habits & logs under their email so data survives logout.
const userKey = (email, suffix) =>
  `habit_tracker_${suffix}_${email.toLowerCase()}`;

export const saveUserData = (email) => {
  if (!email) return;
  const habits = getStored(STORAGE_KEYS.HABITS, []);
  const logs = getStored(STORAGE_KEYS.LOGS, []);
  setStored(userKey(email, "habits"), habits);
  setStored(userKey(email, "logs"), logs);
};

export const restoreUserData = (email) => {
  if (!email) return false;
  const key = userKey(email, "habits");
  if (!localStorage.getItem(key)) return false; // no saved data for this user
  setStored(STORAGE_KEYS.HABITS, getStored(userKey(email, "habits"), []));
  setStored(STORAGE_KEYS.LOGS, getStored(userKey(email, "logs"), []));
  return true;
};

// Clear active session data (does NOT delete per-user saved data)
export const clearUserData = () => {
  setStored(STORAGE_KEYS.HABITS, []);
  setStored(STORAGE_KEYS.LOGS, []);
};

// Save current data, then clear active session
export const saveAndClearUserData = () => {
  const currentUser = getStored(STORAGE_KEYS.USER, null);
  if (currentUser?.email) {
    saveUserData(currentUser.email);
  }
  localStorage.removeItem(STORAGE_KEYS.USER);
  clearUserData();
};

// Run initialization once on script load
initializeStorage();

export const getState = () => ({
  user: getStored(STORAGE_KEYS.USER, null),
  habits: getStored(STORAGE_KEYS.HABITS, []),
  logs: getStored(STORAGE_KEYS.LOGS, []),
});

// Helper to reset to demo seed data
export const resetToDemoData = () => {
  setStored(STORAGE_KEYS.USER, mockUser);
  setStored(STORAGE_KEYS.HABITS, mockHabits);
  setStored(STORAGE_KEYS.LOGS, mockLogs);
  return getState();
};

// Helper to clear all habits and logs
export const clearAllData = () => {
  setStored(STORAGE_KEYS.HABITS, []);
  setStored(STORAGE_KEYS.LOGS, []);
  return getState();
};

// Helper to export/import
export const exportDataJson = () => {
  const data = getState();
  return JSON.stringify(data, null, 2);
};

export const importDataJson = (jsonString) => {
  const data = JSON.parse(jsonString);
  if (data.user) setStored(STORAGE_KEYS.USER, data.user);
  if (Array.isArray(data.habits)) setStored(STORAGE_KEYS.HABITS, data.habits);
  if (Array.isArray(data.logs)) setStored(STORAGE_KEYS.LOGS, data.logs);
  return getState();
};

// ─── Accurate Streak Computation ──────────────────────────────────────────────
export const calculateStreak = (dateKeys) => {
  if (!dateKeys || !dateKeys.length) return { current: 0, longest: 0 };
  const unique = Array.from(new Set(dateKeys)).sort().reverse();
  const today = todayKey();
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  let current = 0;
  let cursor = new Date();

  // If neither today nor yesterday is checked, current streak is 0
  const set = new Set(unique);
  if (!set.has(today) && !set.has(yesterday)) {
    current = 0;
  } else {
    if (!set.has(today)) {
      cursor = subDays(cursor, 1);
    }
    while (set.has(format(cursor, "yyyy-MM-dd"))) {
      current += 1;
      cursor = subDays(cursor, 1);
    }
  }

  // Longest streak calculation
  const sortedAsc = [...unique].sort();
  let longest = 0;
  let run = 0;
  let prevDate = null;

  for (const dStr of sortedAsc) {
    if (prevDate) {
      const diff = Math.round(
        (new Date(dStr) - new Date(prevDate)) / (1000 * 60 * 60 * 24)
      );
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prevDate = dStr;
  }

  return { current, longest: Math.max(longest, current) };
};

// ─── Dynamic AI Engine (Data-driven Insights & Chat) ─────────────────────────
const generateDynamicMorning = (user, habits, logs) => {
  const active = habits.filter((h) => !h.isArchived);
  if (!active.length) {
    return `Good morning, ${user.name}! Ready to build some great habits today? Tap **New Habit** to get started.`;
  }

  const today = todayKey();
  const todaySet = new Set(
    logs.filter((l) => l.completedDate === today).map((l) => l.habitId)
  );

  // Find longest current streak
  let bestHabit = null;
  let maxStreak = -1;
  for (const h of active) {
    const hLogs = logs
      .filter((l) => l.habitId === h._id)
      .map((l) => l.completedDate);
    const { current } = calculateStreak(hLogs);
    if (current > maxStreak) {
      maxStreak = current;
      bestHabit = h;
    }
  }

  const uncompleted = active.filter((h) => !todaySet.has(h._id));

  if (maxStreak > 2 && bestHabit) {
    const target = uncompleted[0];
    const targetText = target
      ? `One small focus for today: your **${target.name}** habit (${target.icon}) is waiting for you.`
      : `You've completed all your habits for today! Amazing work! 🎉`;
    return `Good morning, ${user.name}! You're on a roll with a **${maxStreak}-day streak** on **${bestHabit.name}** ${bestHabit.icon}. ${targetText} Keep this incredible momentum going!`;
  }

  return `Good morning, ${user.name}! Today is a fresh opportunity to build momentum. You have **${active.length} active habits** on your tracker. Start with the easiest one to get the ball rolling! 🚀`;
};

const generateDynamicWeeklyReport = (habits, logs) => {
  const active = habits.filter((h) => !h.isArchived);
  if (!active.length) {
    return "Create your first habits to receive personalized weekly performance reports!";
  }

  const now = new Date();
  const last7Days = [];
  const prior7Days = [];
  for (let i = 0; i < 7; i++) {
    last7Days.push(format(subDays(now, i), "yyyy-MM-dd"));
    prior7Days.push(format(subDays(now, i + 7), "yyyy-MM-dd"));
  }

  const last7Logs = logs.filter((l) => last7Days.includes(l.completedDate));
  const prior7Logs = logs.filter((l) => prior7Days.includes(l.completedDate));

  const totalThisWeek = last7Logs.length;
  const totalPriorWeek = prior7Logs.length;
  const diffPct =
    totalPriorWeek > 0
      ? Math.round(((totalThisWeek - totalPriorWeek) / totalPriorWeek) * 100)
      : 0;

  // Habit consistency this week
  const habitStats = active.map((h) => {
    const count = last7Logs.filter((l) => l.habitId === h._id).length;
    return { habit: h, count, rate: Math.round((count / 7) * 100) };
  });

  habitStats.sort((a, b) => b.count - a.count);
  const best = habitStats[0];
  const lowest = habitStats[habitStats.length - 1];

  // Category performance
  const catCounts = {};
  for (const l of last7Logs) {
    const h = active.find((x) => x._id === l.habitId);
    if (h) catCounts[h.category] = (catCounts[h.category] || 0) + 1;
  }
  const topCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];

  const trendText =
    diffPct >= 0
      ? `📈 **+${diffPct}% higher completion rate** compared to last week (${totalThisWeek} vs ${totalPriorWeek} completions).`
      : `📉 Total completions dipped slightly by ${Math.abs(diffPct)}% compared to last week (${totalThisWeek} vs ${totalPriorWeek}).`;

  return `### Weekly Performance Digest

${trendText}

**Anchor Habit Highlight:**
Your strongest habit this week was **${best.habit.name}** ${best.habit.icon} with **${best.count}/7 days completed** (${best.rate}% consistency). When a habit becomes this consistent, it serves as a powerful psychological anchor for habit stacking.

${
  topCat
    ? `**Top Focus Category:** **${topCat[0]}** led the board with ${topCat[1]} total completions.`
    : ""
}

${
  lowest && lowest.habit._id !== best.habit._id && lowest.count < 4
    ? `**Growth Area:** **${lowest.habit.name}** completed on **${lowest.count}/7 days**. If you're encountering friction, try reducing the daily requirement to a 2-minute version to maintain habit inertia.`
    : `**Consistency Score:** Outstanding balance across all your routines. Keep honoring the small daily commitments!`
}

**Coach Recommendation for Next Week:**
Focus on protecting your top streak while keeping friction low on busier days. Remember: *missing once is an accident, missing twice is the start of a new habit.* You've got this!`;
};

const generateDynamicRecoveryPlan = (habit) => {
  const name = habit?.name || "your habit";
  const icon = habit?.icon || "🎯";
  return `### Streak Recovery Plan for ${name} ${icon}

Losing a streak can feel discouraging, but remember: the neurobiology of habit formation is built on repetition over time, not an unbroken number.

Here is your **3-Day Restart Protocol**:

1. **Day 1 — The Micro-Version (Zero Resistance):**
   Do the absolute smallest, irreducible version of **${name}**. If it's exercise, do 5 pushups or a 5-minute walk. If reading, read 1 page. The only objective is putting a checkmark on the board.

2. **Day 2 — The Baseline Level:**
   Increase to about 50% of your standard target. Focus on environment preparation: prepare your equipment or workspace the night before so there is zero startup friction.

3. **Day 3 — Full Return to Routine:**
   Perform **${name}** at your standard duration and intensity. By Day 3, the inertia will have fully shifted back in your favor.

> *"You do not rise to the level of your goals. You fall to the level of your systems."* — James Clear`;
};

const answerAIQuestion = (q, habits, logs, user) => {
  const query = q.toLowerCase();
  const active = habits.filter((h) => !h.isArchived);

  // 1. Day of the week consistency
  if (query.includes("day") || query.includes("consistent") || query.includes("weekday") || query.includes("weekend")) {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (const l of logs) {
      try {
        const d = parseISO(l.completedDate);
        counts[d.getDay()] += 1;
      } catch {}
    }
    const maxIdx = counts.indexOf(Math.max(...counts));
    const minIdx = counts.indexOf(Math.min(...counts));
    return `Analyzing your check-in history across all active habits:

- 🌟 **Most Consistent Day:** **${days[maxIdx]}** with ${counts[maxIdx]} habit check-ins.
- 💤 **Toughest Day:** **${days[minIdx]}** with ${counts[minIdx]} check-ins.

${
  minIdx === 0 || minIdx === 6
    ? "💡 **Insight:** Completions drop noticeably over the weekend. This is very common due to less structured routines. Consider setting a lighter 'weekend version' of your habits (e.g. 5 minutes instead of 30) to keep the streak chain unbroken."
    : "💡 **Insight:** Midweek fatigue often sets in. Try scheduling your highest-priority habits earlier in the morning before willpower depletes."
}`;
  }

  // 2. Best performing category
  if (query.includes("category") || query.includes("categories") || query.includes("performance") || query.includes("area")) {
    const catMap = {};
    for (const h of habits) catMap[h._id] = h.category;
    const catCounts = {};
    for (const l of logs) {
      const cat = catMap[l.habitId] || "Other";
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    }
    const sorted = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return "You haven't logged enough habit completions yet to analyze categories. Keep tracking daily!";
    const [topCat, topVal] = sorted[0];
    const [lowestCat, lowVal] = sorted[sorted.length - 1];

    return `Here is your category breakdown:

- 🥇 **Top Category:** **${topCat}** (${topVal} completions) — high automaticity and commitment here!
${sorted.length > 1 ? `- 🎯 **Growth Area:** **${lowestCat}** (${lowVal} completions) — needs extra support to build momentum.` : ""}

**Tip:** Habit-stack a habit from **${lowestCat}** immediately following a habit from your strong **${topCat}** category!`;
  }

  // 3. Question about failing or specific habit
  const foundHabit = active.find((h) => query.includes(h.name.toLowerCase()));
  if (foundHabit || query.includes("fail") || query.includes("struggle") || query.includes("exercise") || query.includes("streak")) {
    const target = foundHabit || active.find((h) => h.category === "Fitness") || active[0];
    if (target) {
      const hLogs = logs.filter((l) => l.habitId === target._id);
      const { current, longest } = calculateStreak(hLogs.map((l) => l.completedDate));
      return `Looking into your data for **${target.name}** ${target.icon}:

- **Current Streak:** ${current} days
- **Longest Streak:** ${longest} days
- **Total Completions:** ${hLogs.length} times

**Why habits break:**
Habits typically slip not from a lack of willpower, but from **friction** and **high activation energy**.
1. **Reduce the scope:** Make the first step take less than 2 minutes.
2. **Anchor to an existing routine:** *'After I pour my morning coffee, I will immediately ${target.name}.'*
3. **Environment design:** Place whatever items you need in plain sight so the trigger is impossible to ignore.`;
    }
  }

  // 4. Default intelligent coaching answer
  return `Based on your habit tracking profile, you currently have **${active.length} active habits**.

Key principles for compounding habit success:
1. **The 2-Minute Rule:** When starting or restarting a habit, it should take two minutes or less to do.
2. **Never Miss Twice:** If you miss one day, make doing the habit your #1 priority the next day.
3. **Identity Over Outcome:** Every checkmark is a vote for the type of person you wish to become.

Feel free to ask me:
- *"Which day of the week am I most consistent?"*
- *"What is my best performing category?"*
- *"How can I improve my ${active[0]?.name || "habits"}?"*`;
};

// Optional: Call real Gemini API if user configured key in localStorage
const callGeminiAPI = async (apiKey, prompt, context) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const systemInstruction = `You are an encouraging, expert behavioral habit coach in an AI Habit Tracker app. Give concise, well-structured, inspiring answers in Markdown. Current user context: ${JSON.stringify(context)}`;
  const body = {
    contents: [
      {
        role: "user",
        parts: [
          { text: `${systemInstruction}\n\nUser Question: ${prompt}` },
        ],
      },
    ],
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API Error: ${err}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini API");
  return text;
};

// ─── Route Dispatcher ────────────────────────────────────────────────────────
const route = async (method, url, data, params) => {
  const state = getState();

  // ─── Auth ──────────────────────────────────────────────────────────────────
  if (method === "GET" && url === "/auth/me") {
    return { user: state.user };
  }

  if (method === "POST" && url === "/auth/login") {
    const email = data?.email?.trim().toLowerCase();
    const isDemoUser = email === "alex@example.com";
    const previousEmail = state.user?.email?.toLowerCase();
    if (previousEmail && previousEmail !== email) {
      saveUserData(previousEmail);
    }

    const existing = previousEmail === email ? state.user : null;
    const user = existing || {
      _id: isDemoUser ? "u_alex" : `u_${Date.now()}`,
      name: isDemoUser ? "Alex Rivera" : (email ? email.split("@")[0] : "User"),
      email: email || "user@example.com",
      avatar: (email ? email.charAt(0) : "U").toUpperCase(),
      morningMotivation: true,
    };
    setStored(STORAGE_KEYS.USER, user);

    if (!existing) {
      const restored = restoreUserData(email);
      if (!restored) {
        if (isDemoUser) {
          loadDemoData();
          saveUserData(email);
        } else {
          clearUserData();
        }
      }
    }

    return { user, token: "local-session-token" };
  }

  if (method === "POST" && url === "/auth/register") {
    const previousEmail = state.user?.email?.toLowerCase();
    const newEmail = data.email?.trim().toLowerCase();
    if (previousEmail && previousEmail !== newEmail) {
      saveUserData(previousEmail);
    }

    const newUser = {
      _id: `u_${Date.now()}`,
      name: data.name || "User",
      email: newEmail || "user@example.com",
      avatar: (data.name?.charAt(0) || "U").toUpperCase(),
      morningMotivation: true,
    };
    setStored(STORAGE_KEYS.USER, newUser);
    if (!restoreUserData(newUser.email)) {
      clearUserData();
    }
    return { user: newUser, token: "local-session-token" };
  }

  if (method === "POST" && url === "/auth/firebase") {
    const previousEmail = state.user?.email?.toLowerCase();
    const newEmail = data.email?.trim().toLowerCase();
    if (previousEmail && previousEmail !== newEmail) {
      saveUserData(previousEmail);
    }

    const fbUser = {
      _id: `u_${Date.now()}`,
      name: data.name || data.email?.split("@")[0] || "User",
      email: newEmail || "user@example.com",
      avatar: data.avatar || (data.name?.charAt(0) || "U").toUpperCase(),
      morningMotivation: true,
    };
    setStored(STORAGE_KEYS.USER, fbUser);

    if (!previousEmail || previousEmail !== newEmail) {
      if (!restoreUserData(newEmail)) {
        clearUserData();
      }
    }

    return { user: fbUser, token: "local-session-token" };
  }

  if (method === "PUT" && url === "/auth/profile") {
    const updated = { ...state.user };
    if (data.name !== undefined) {
      updated.name = data.name;
      updated.avatar = data.name.charAt(0).toUpperCase();
    }
    if (data.morningMotivation !== undefined) {
      updated.morningMotivation = data.morningMotivation;
    }
    if (data.geminiKey !== undefined) {
      localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, data.geminiKey);
    }
    setStored(STORAGE_KEYS.USER, updated);
    return { user: updated };
  }

  // ─── Habits ────────────────────────────────────────────────────────────────
  if (method === "GET" && url === "/habits") {
    const includeArchived = params?.includeArchived === "true";
    return state.habits
      .filter((h) => includeArchived || !h.isArchived)
      .sort((a, b) => (a.order || 0) - (b.order || 0) || a.createdAt.localeCompare(b.createdAt));
  }

  if (method === "POST" && url === "/habits") {
    const newHabit = {
      _id: `h_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId: state.user._id,
      name: data.name,
      description: data.description || "",
      category: data.category || "Other",
      frequency: data.frequency || "daily",
      targetDays: Number(data.targetDays) || 7,
      color: data.color || "#6366f1",
      icon: data.icon || "🎯",
      isArchived: false,
      order: state.habits.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updatedHabits = [...state.habits, newHabit];
    setStored(STORAGE_KEYS.HABITS, updatedHabits);
    saveUserData(state.user?.email);
    return newHabit;
  }

  if (method === "PUT" && url.startsWith("/habits/") && url.endsWith("/archive")) {
    const id = url.split("/")[2];
    let toggled = null;
    const updatedHabits = state.habits.map((h) => {
      if (h._id === id) {
        toggled = { ...h, isArchived: !h.isArchived, updatedAt: new Date().toISOString() };
        return toggled;
      }
      return h;
    });
    setStored(STORAGE_KEYS.HABITS, updatedHabits);
    saveUserData(state.user?.email);
    return toggled;
  }

  if (method === "PUT" && url.startsWith("/habits/")) {
    const id = url.split("/")[2];
    let modified = null;
    const updatedHabits = state.habits.map((h) => {
      if (h._id === id) {
        modified = { ...h, ...data, updatedAt: new Date().toISOString() };
        return modified;
      }
      return h;
    });
    setStored(STORAGE_KEYS.HABITS, updatedHabits);
    saveUserData(state.user?.email);
    return modified;
  }

  if (method === "DELETE" && url.startsWith("/habits/")) {
    const id = url.split("/")[2];
    const updatedHabits = state.habits.filter((h) => h._id !== id);
    const updatedLogs = state.logs.filter((l) => l.habitId !== id);
    setStored(STORAGE_KEYS.HABITS, updatedHabits);
    setStored(STORAGE_KEYS.LOGS, updatedLogs);
    saveUserData(state.user?.email);
    return { message: "Deleted successfully" };
  }

  // ─── Logs ──────────────────────────────────────────────────────────────────
  if (method === "POST" && url === "/logs") {
    const completedDate = data.date || todayKey();
    const habitId = String(data.habitId);
    const exists = state.logs.find(
      (l) => String(l.habitId) === habitId && l.completedDate === completedDate
    );
    if (exists) return exists;

    const newLog = {
      _id: `l_${habitId}_${completedDate}`,
      userId: state.user._id,
      habitId,
      completedDate,
    };
    const updatedLogs = [...state.logs, newLog];
    setStored(STORAGE_KEYS.LOGS, updatedLogs);
    saveUserData(state.user?.email);
    return newLog;
  }

  if (method === "DELETE" && url === "/logs") {
    const completedDate = data?.date || todayKey();
    const habitId = String(data?.habitId);
    const updatedLogs = state.logs.filter(
      (l) => !(String(l.habitId) === habitId && l.completedDate === completedDate)
    );
    setStored(STORAGE_KEYS.LOGS, updatedLogs);
    saveUserData(state.user?.email);
    return { message: "Unmarked successfully" };
  }

  if (method === "GET" && url === "/logs/today") {
    const today = todayKey();
    return state.logs.filter((l) => l.completedDate === today);
  }

  if (method === "GET" && url === "/logs/range") {
    const { start, end } = params || {};
    return state.logs.filter(
      (l) => (!start || l.completedDate >= start) && (!end || l.completedDate <= end)
    );
  }

  if (method === "GET" && url === "/logs/heatmap") {
    const days = [];
    const end = new Date();
    for (let i = 89; i >= 0; i--) {
      const d = subDays(end, i);
      const key = format(d, "yyyy-MM-dd");
      const count = state.logs.filter((l) => l.completedDate === key).length;
      days.push({ date: key, count });
    }
    return days;
  }

  if (method === "GET" && url === "/logs/stats") {
    const days30 = [];
    const end = new Date();
    for (let i = 29; i >= 0; i--) {
      days30.push(format(subDays(end, i), "yyyy-MM-dd"));
    }
    const perHabit = state.habits
      .filter((h) => !h.isArchived)
      .map((h) => {
        const hLogs = state.logs.filter(
          (l) =>
            String(l.habitId) === String(h._id) &&
            l.completedDate >= days30[0] &&
            l.completedDate <= days30[days30.length - 1]
        );
        const allHLogs = state.logs.filter(
          (l) => String(l.habitId) === String(h._id)
        );
        const keys = allHLogs.map((l) => l.completedDate);
        const { current, longest } = calculateStreak(keys);
        return {
          habitId: h._id,
          name: h.name,
          icon: h.icon,
          color: h.color,
          category: h.category,
          completions30d: hLogs.length,
          currentStreak: current,
          longestStreak: longest,
        };
      });
    return { perHabit, days: days30 };
  }

  if (method === "GET" && url.startsWith("/logs/stats/")) {
    const id = url.split("/")[3];
    const h = state.habits.find((x) => String(x._id) === String(id));
    if (!h) return { message: "Habit not found" };
    const hLogs = state.logs
      .filter((l) => String(l.habitId) === String(id))
      .sort((a, b) => b.completedDate.localeCompare(a.completedDate));
    const keys = hLogs.map((l) => l.completedDate);
    const { current, longest } = calculateStreak(keys);
    return {
      habit: h,
      totalCompletions: hLogs.length,
      currentStreak: current,
      longestStreak: longest,
      completionRate: Math.min(100, Math.round((hLogs.length / 90) * 100)),
      monthly: {},
    };
  }

  // ─── AI Endpoints ──────────────────────────────────────────────────────────
  if (method === "GET" && url === "/ai/morning") {
    return { content: generateDynamicMorning(state.user, state.habits, state.logs) };
  }

  if (method === "POST" && url === "/ai/weekly-report") {
    return { content: generateDynamicWeeklyReport(state.habits, state.logs) };
  }

  if (method === "POST" && url === "/ai/recovery-plan") {
    const habitId = data?.habitId;
    const habit = state.habits.find((h) => h._id === habitId) || state.habits[0];
    return { content: generateDynamicRecoveryPlan(habit) };
  }

  if (method === "POST" && url === "/ai/suggest-habits") {
    return { suggestions: mockAI.suggestions };
  }

  if (method === "POST" && url === "/ai/chat") {
    const q = data?.question || "";
    const apiKey = localStorage.getItem(STORAGE_KEYS.GEMINI_KEY);

    // If user provided a Gemini API Key, try live Gemini model first!
    if (apiKey) {
      try {
        const text = await callGeminiAPI(apiKey, q, {
          user: state.user.name,
          habits: state.habits.map((h) => ({ name: h.name, category: h.category })),
          recentCompletionsCount: state.logs.length,
        });
        return { content: text };
      } catch (err) {
        console.warn("Gemini API call failed, falling back to local AI engine:", err);
      }
    }

    // Default intelligent local AI engine
    const answer = answerAIQuestion(q, state.habits, state.logs, state.user);
    return { content: answer };
  }

  console.warn("[Local API] Unhandled route:", method, url);
  return null;
};

// ─── Exported Axios-compatible API Object ─────────────────────────────────────
const api = {
  get: async (url, opts = {}) => {
    try {
      return await http.get(url, opts);
    } catch (err) {
      if (!err.response) {
        console.info(`[Offline Fallback] GET ${url}`);
        await delay(60);
        return { data: await route("GET", url, null, opts?.params) };
      }
      throw err;
    }
  },
  post: async (url, data, opts = {}) => {
    try {
      return await http.post(url, data, opts);
    } catch (err) {
      if (!err.response) {
        console.info(`[Offline Fallback] POST ${url}`);
        await delay(60);
        return { data: await route("POST", url, data) };
      }
      throw err;
    }
  },
  put: async (url, data, opts = {}) => {
    try {
      return await http.put(url, data, opts);
    } catch (err) {
      if (!err.response) {
        console.info(`[Offline Fallback] PUT ${url}`);
        await delay(60);
        return { data: await route("PUT", url, data) };
      }
      throw err;
    }
  },
  delete: async (url, opts = {}) => {
    try {
      return await http.delete(url, opts);
    } catch (err) {
      if (!err.response) {
        console.info(`[Offline Fallback] DELETE ${url}`);
        await delay(60);
        return { data: await route("DELETE", url, opts?.data) };
      }
      throw err;
    }
  },
};

export default api;
