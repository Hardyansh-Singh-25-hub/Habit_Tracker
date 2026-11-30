import jwt from "jsonwebtoken";

export const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || "fallback_super_secret_jwt_key_habitpulse",
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    }
  );
};
