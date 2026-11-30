import Habit from "../models/Habit.js";
import Log from "../models/Log.js";

// @desc    Get all habits for user
// @route   GET /api/habits
export const getHabits = async (req, res) => {
  try {
    const includeArchived = req.query.includeArchived === "true";
    const filter = { userId: req.user._id };
    if (!includeArchived) {
      filter.isArchived = false;
    }

    const habits = await Habit.find(filter).sort({ order: 1, createdAt: 1 });
    res.json(habits);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to load habits" });
  }
};

// @desc    Create a new habit
// @route   POST /api/habits
export const createHabit = async (req, res) => {
  try {
    const { name, description, category, frequency, targetDays, icon, color } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Habit name is required" });
    }

    const count = await Habit.countDocuments({ userId: req.user._id });

    const habit = await Habit.create({
      userId: req.user._id,
      name: name.trim(),
      description: description || "",
      category: category || "Health",
      frequency: frequency || "daily",
      targetDays: targetDays ? Number(targetDays) : 7,
      icon: icon || "🎯",
      color: color || "#6366f1",
      order: count,
    });

    res.status(201).json(habit);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to create habit" });
  }
};

// @desc    Update a habit
// @route   PUT /api/habits/:id
export const updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    const { name, description, category, frequency, targetDays, icon, color, order } = req.body;
    if (name !== undefined) habit.name = name.trim();
    if (description !== undefined) habit.description = description;
    if (category !== undefined) habit.category = category;
    if (frequency !== undefined) habit.frequency = frequency;
    if (targetDays !== undefined) habit.targetDays = Number(targetDays);
    if (icon !== undefined) habit.icon = icon;
    if (color !== undefined) habit.color = color;
    if (order !== undefined) habit.order = Number(order);

    const updated = await habit.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to update habit" });
  }
};

// @desc    Toggle archive status of habit
// @route   PUT /api/habits/:id/archive
export const archiveHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    habit.isArchived = !habit.isArchived;
    const updated = await habit.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to archive habit" });
  }
};

// @desc    Delete a habit & all its check-ins
// @route   DELETE /api/habits/:id
export const deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    await Habit.deleteOne({ _id: habit._id });
    // Cascade delete logs
    await Log.deleteMany({ habitId: habit._id, userId: req.user._id });

    res.json({ success: true, message: "Habit and its logs removed" });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to delete habit" });
  }
};
