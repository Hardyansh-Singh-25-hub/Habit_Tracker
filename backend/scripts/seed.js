import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Habit from "../models/Habit.js";
import Log from "../models/Log.js";
import { connectDB } from "../config/db.js";
import { format, subDays } from "date-fns";

const seedData = async () => {
  try {
    const connected = await connectDB();
    if (!connected) {
      console.error("Could not connect to database for seeding.");
      process.exit(1);
    }

    console.log("Cleaning existing database records...");
    await User.deleteMany({});
    await Habit.deleteMany({});
    await Log.deleteMany({});

    console.log("Seeding default demo user (alex@example.com / password123)...");
    const user = await User.create({
      name: "Alex Rivera",
      email: "alex@example.com",
      password: "password123",
      morningMotivation: true,
      avatar: "A",
    });

    console.log("Seeding demo habits...");
    const habitsData = [
      {
        userId: user._id,
        name: "Drink 2L of water",
        description: "Stay hydrated throughout the day.",
        category: "Health",
        color: "#0ea5e9",
        icon: "💧",
        targetDays: 7,
        order: 0,
      },
      {
        userId: user._id,
        name: "Morning run",
        description: "30-minute run before breakfast.",
        category: "Fitness",
        color: "#ef4444",
        icon: "🏃",
        targetDays: 5,
        order: 1,
      },
      {
        userId: user._id,
        name: "Read 20 minutes",
        description: "Fiction or non-fiction, no phone.",
        category: "Learning",
        color: "#6366f1",
        icon: "📚",
        targetDays: 7,
        order: 2,
      },
      {
        userId: user._id,
        name: "Meditate 10 minutes",
        description: "Mindfulness meditation session.",
        category: "Mindfulness",
        color: "#10b981",
        icon: "🧘",
        targetDays: 7,
        order: 3,
      },
      {
        userId: user._id,
        name: "Journal reflections",
        description: "Evening gratitude and review.",
        category: "Mindfulness",
        color: "#f59e0b",
        icon: "✍️",
        targetDays: 7,
        order: 4,
      },
    ];

    const habits = await Habit.insertMany(habitsData);

    console.log("Generating 90-day completion logs...");
    const logs = [];
    const now = new Date();

    for (let dayOffset = 0; dayOffset < 90; dayOffset++) {
      const date = format(subDays(now, dayOffset), "yyyy-MM-dd");

      for (const h of habits) {
        // High probability of completion to simulate active user
        if (Math.random() < 0.72) {
          logs.push({
            habitId: h._id,
            userId: user._id,
            completedDate: date,
          });
        }
      }
    }

    await Log.insertMany(logs);
    console.log(`✅ Database successfully seeded with user, ${habits.length} habits, and ${logs.length} check-in logs!`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  }
};

seedData();
