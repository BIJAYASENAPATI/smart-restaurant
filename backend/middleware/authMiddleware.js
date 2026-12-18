const jwt = require("jsonwebtoken");
const db = require("../db/db");

const verifyStaffToken = async (token) => {
  if (!token) {
    const error = new Error("Authentication required");
    error.status = 401;
    throw error;
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ["HS256"],
  });

  const user = await db.users.findByPk(decoded.sub);

  if (!user || !user.isActive) {
    const error = new Error("Invalid or inactive account");
    error.status = 401;
    throw error;
  }

  return { user, decoded };
};

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;
    const { user } = await verifyStaffToken(token);
    req.user = user;
    next();
  } catch (error) {
    if (error.status === 401) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    next(error);
  }
};

module.exports = authenticate;
module.exports.verifyStaffToken = verifyStaffToken;
