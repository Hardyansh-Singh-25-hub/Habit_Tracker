import mongoose from "mongoose";

const logSchema = new mongoose.Schema(
  {
    habitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    completedDate: {
      type: String, // Format: YYYY-MM-DD
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Compound unique index: a user can only log each habit once per date
logSchema.index({ habitId: 1, completedDate: 1 }, { unique: true });

const Log = mongoose.model("Log", logSchema);
export default Log;
