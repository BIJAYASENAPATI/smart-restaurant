const db = require("../db/db");
const { verifyStaffToken } = require("./authMiddleware");
const { verifyGuestToken } = require("./guestMiddleware");

const authenticateBillAccess = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (authorization?.startsWith("Bearer ")) {
    try {
      const token = authorization.split(" ")[1];
      const { guest } = await verifyGuestToken(token);
      req.guest = guest;
      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: error.message || "Invalid or expired guest token",
      });
    }
  }

  const staffToken = req.cookies?.accessToken;
  if (staffToken) {
    try {
      const { user } = await verifyStaffToken(staffToken);

      if (!["admin", "waiter"].includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: error.message || "Invalid or expired token",
      });
    }
  }

  return res.status(401).json({
    success: false,
    message: "Authentication required",
  });
};

const authorizeBillCoordinator = async (req, res, next) => {
  if (req.user && ["admin", "waiter"].includes(req.user.role)) {
    return next();
  }

  if (!req.guest) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  try {
    const coordinator = await db.session_guests.findOne({
      where: { sessionId: req.guest.sessionId },
      order: [
        ["joinedAt", "ASC"],
        ["id", "ASC"],
      ],
    });

    if (!coordinator || coordinator.guestId !== req.guest.guestId) {
      return res.status(403).json({
        success: false,
        message: "Only the session coordinator or staff can split the bill",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  authenticateBillAccess,
  authorizeBillCoordinator,
};
