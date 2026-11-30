import { format, subDays } from "date-fns";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

// Helper to calculate streaks
export const calculateStreak = (dateKeys = []) => {
  if (!dateKeys || !dateKeys.length) return { current: 0, longest: 0 };
  const unique = Array.from(new Set(dateKeys)).sort().reverse();
  const today = todayKey();
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  let current = 0;
  let cursor = new Date();
  const set = new Set(unique);

  if (!set.has(today) && !set.has(yesterday)) {
    current = 0;
  } else {
    if (!set.has(today)) cursor = subDays(cursor, 1);
    while (set.has(format(cursor, "yyyy-MM-dd"))) {
      current += 1;
      cursor = subDays(cursor, 1);
    }
  }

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

// Call Gemini REST API directly
export const callGemini = async (apiKey, prompt, systemInstruction = "") => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
  };
  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText}`);
  }

  const json = await res.json();
  return json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
};

// Fallback Local AI Generation
export const generateLocalMorning = (userName, habits = [], logs = []) => {
  const active = habits.filter((h) => !h.isArchived);
  if (!active.length) {
    return `Good morning, ${userName}! Ready to build momentum? Start by adding your first habit today.`;
  }

  const today = todayKey();
  const todaySet = new Set(
    logs.filter((l) => l.completedDate === today).map((l) => String(l.habitId))
  );

  let bestHabit = null;
  let maxStreak = -1;
  for (const h of active) {
    const hLogs = logs
      .filter((l) => String(l.habitId) === String(h._id))
      .map((l) => l.completedDate);
    const { current } = calculateStreak(hLogs);
    if (current > maxStreak) {
      maxStreak = current;
      bestHabit = h;
    }
  }

  const pending = active.filter((h) => !todaySet.has(String(h._id)));

  if (bestHabit && maxStreak >= 3) {
    return `Rise and shine, ${userName}! 🔥 You are on an impressive **${maxStreak}-day streak** with **${bestHabit.name}**. You have ${pending.length} habit${pending.length === 1 ? "" : "s"} waiting today — keep that fire burning!`;
  }

  return `Good morning, ${userName}! Every day is a fresh opportunity to reinforce your identity. Today you have **${pending.length} habit${pending.length === 1 ? "" : "s"}** ready to conquer. Small steps lead to massive gains!`;
};

export const generateLocalWeeklyReport = (habits = [], weekLogs = [], user) => {
  const active = habits.filter((h) => !h.isArchived);
  if (!active.length) {
    return `### Weekly Overview\n\nYou haven't created any active habits yet! Create 2–3 small habits to start seeing weekly progress reports.`;
  }

  const completionsByHabit = {};
  for (const h of active) completionsByHabit[h._id] = 0;
  for (const l of weekLogs) {
    if (completionsByHabit[l.habitId] !== undefined) {
      completionsByHabit[l.habitId]++;
    }
  }

  const totalPossible = active.length * 7;
  const totalCompleted = weekLogs.length;
  const rate = totalPossible ? Math.round((totalCompleted / totalPossible) * 100) : 0;

  const sorted = [...active].sort(
    (a, b) => (completionsByHabit[b._id] || 0) - (completionsByHabit[a._id] || 0)
  );
  const best = sorted[0];
  const struggling = sorted[sorted.length - 1];

  let verdict = "Solid performance!";
  if (rate >= 80) verdict = "Outstanding consistency this week! 🚀";
  else if (rate >= 50) verdict = "Good momentum, with room to optimize. 📈";
  else verdict = "A tough week, but every new day is a fresh restart. 🌱";

  return `### Weekly Insight Report
**Weekly Completion Rate:** ${rate}% (${totalCompleted} of ${totalPossible} check-ins)
${verdict}

#### 🌟 Star Habit
- **${best.name}** was completed **${completionsByHabit[best._id] || 0}/7 days**. Keep protecting this streak!

${
  struggling && struggling._id !== best._id
    ? `#### ⚠️ Needs Attention
- **${struggling.name}** only saw **${completionsByHabit[struggling._id] || 0}/7 check-ins**. Try habit-stacking it right after your morning routine to reduce friction.`
    : ""
}

#### 💡 Coach's Tip for Next Week
"Never miss twice. If you miss one day due to unexpected circumstances, treat the next day's completion as non-negotiable."`;
};

export const generateLocalRecoveryPlan = (habit) => {
  const name = habit?.name || "your habit";
  return `### 3-Day Streak Recovery Plan for "${name}"

Don't be discouraged — breaking a streak is part of the journey. Here is your 3-step comeback plan:

1. **Day 1: Micro-Action (Frictionless Entry)**
   Complete just 20% of ${name}. For example, if it's reading, read 2 pages. The goal is identity preservation, not volume.

2. **Day 2: Full Effort at a Fixed Time**
   Attach ${name} to an existing anchor habit (e.g., *“Immediately after morning coffee, I will do ${name}”*).

3. **Day 3: Streak Re-established**
   Log your check-in with pride! Your consistency is restored.`;
};

export const defaultSuggestions = [
  {
    name: "Drink 500ml water upon waking",
    description: "Rehydrate body and jumpstart metabolism immediately.",
    category: "Health",
    frequency: "daily",
    icon: "💧",
  },
  {
    name: "10-minute evening wind-down",
    description: "No screens 30 mins before sleep to improve deep rest.",
    category: "Mindfulness",
    frequency: "daily",
    icon: "🧘",
  },
  {
    name: "Read 10 pages of a book",
    description: "Consistent reading compound knowledge over the year.",
    category: "Learning",
    frequency: "daily",
    icon: "📚",
  },
  {
    name: "20-minute brisk walk",
    description: "Get daily cardiovascular exercise and sunlight exposure.",
    category: "Fitness",
    frequency: "daily",
    icon: "🏃",
  },
  {
    name: "Write down 3 daily priorities",
    description: "Clarify focus before opening email or social media.",
    category: "Productivity",
    frequency: "daily",
    icon: "🎯",
  },
];
