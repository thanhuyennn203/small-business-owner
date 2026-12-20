import pool from "../config/db.js";
import AppError from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";

export const authenticate = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(.+)$/i);

    if (!match) {
      throw new AppError("Unauthorized", 401);
    }

    const payload = verifyToken(match[1].trim());

    if (!Number.isSafeInteger(payload.id) || payload.id < 1) {
      throw new AppError("Unauthorized", 401);
    }

    const [users] = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = ?",
      [payload.id],
    );

    if (users.length === 0) {
      throw new AppError("Unauthorized", 401);
    }

    req.user = users[0];
    return next();
  } catch (error) {
    if (
      error instanceof AppError ||
      ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
        error.name,
      )
    ) {
      return next(new AppError("Unauthorized", 401));
    }

    return next(error);
  }
};
