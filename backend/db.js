import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn("⚠️ [Database] MONGO_URI is not defined in .env.");
    return false;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ [MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (err) {
    console.error("❌ [MongoDB] Connection error:", err.message);
    console.warn(
      "👉 If using MongoDB Atlas, verify cluster status and whitelist your IP (0.0.0.0/0) in Atlas Network Access."
    );
    return false;
  }
};
