const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "memoraxr-super-secret-jwt-key-2026";

/**
 * Required authentication middleware
 * Validates JWT from Authorization: Bearer <token>
 */
const authRequired = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session token. Please log in again."
    });
  }
};

/**
 * Optional authentication middleware
 * If token is present and valid, attaches req.user.
 * If not present, falls back gracefully (or uses query userId).
 */
const authOptional = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name
      };
      return next();
    }
  } catch (_) {}

  // Fallback if userId query or body is provided
  if (req.query.userId || req.body.userId) {
    req.user = { id: req.query.userId || req.body.userId };
  } else {
    req.user = { id: "user_001" }; // Default fallback for initial load
  }
  next();
};

const signToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );
};

module.exports = {
  authRequired,
  authOptional,
  signToken,
  JWT_SECRET
};
