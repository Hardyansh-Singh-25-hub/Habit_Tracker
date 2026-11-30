import Log from "../models/Log.js";
import { format, subDays, eachDayOfInterval } from "date-fns";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

// @desc    Get today's logs for user
// @route   GET /api/logs/today
export const getTodayLogs = async (req, res) => {
  try {
    const today = todayKey();
    const logs = await Log.find({
      userId: req.user._id,
      completedDate: today,
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to load today's logs" });
  }
};

// @desc    Get logs within date range
// @route   GET /api/logs/range?start=YYYY-MM-DD&end=YYYY-MM-DD
export const getLogsRange = async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
      return res.status(400).json({ message: "Start and end dates required" });
    }

    const logs = await Log.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to load logs in range" });
  }
};

// @desc    Get 90-day heatmap summary
// @route   GET /api/logs/heatmap
export const getHeatmap = async (req, res) => {
  try {
    const end = new Date();
    const start = subDays(end, 89);
    const startStr = format(start, "yyyy-MM-dd");
    const endStr = format(end, "yyyy-MM-dd");

    const logs = await Log.find({
      userId: req.user._id,
      completedDate: { $gte: startStr, $lte: endStr },
    });

    const countMap = {};
    for (const l of logs) {
      countMap[l.completedDate] = (countMap[l.completedDate] || 0) + 1;
    }

    // Build complete 90-day interval array
    const days = eachDayOfInterval({ start, end });
    const heatmap = days.map((d) => {
      const key = format(d, "yyyy-MM-dd");
      return {
        date: key,
        count: countMap[key] || 0,
      };
    });

    res.json(heatmap);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to generate heatmap" });
  }
};

// @desc    Record a habit check-in
// @route   POST /api/logs
export const createLog = async (req, res) => {
  try {
    const { habitId, date } = req.body;
    const completedDate = date || todayKey();

    if (!habitId) {
      return res.status(400).json({ message: "habitId is required" });
    }

    // Upsert to ensure uniqueness
    const log = await Log.findOneAndUpdate(
      { habitId, completedDate, userId: req.user._id },
      { habitId, completedDate, userId: req.user._id },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to log completion" });
  }
};

// @desc    Remove a habit check-in
// @route   DELETE /api/logs
export const deleteLog = async (req, res) => {
  try {
    const { habitId, date } = req.body;
    const completedDate = date || todayKey();

    if (!habitId) {
      return res.status(400).json({ message: "habitId is required" });
    }

    await Log.findOneAndDelete({
      habitId,
      completedDate,
      userId: req.user._id,
    });

    res.json({ success: true, message: "Check-in removed" });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to delete check-in" });
  }
};
