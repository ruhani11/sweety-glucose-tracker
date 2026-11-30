const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { isValidUUID } = require("../utils/reading.validation");

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token is required.",
    });
  }

  const token = authHeader.split(" ")[1];

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }

  if (!isValidUUID(decoded.sub)) {
    return res.status(401).json({
      message: "Invalid authentication token.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, role
       FROM users
       WHERE id = $1`,
      [decoded.sub]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        message: "User account not found.",
      });
    }

    req.user = result.rows[0];

    next();
  } catch (error) {
    next(error);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
}

module.exports = authenticate;
module.exports.requireRole = requireRole;