const jwt = require("jsonwebtoken");
const db = require("../db/db");

const verifyGuestToken = async (token) => {
  if (!token) {
    const error = new Error("Guest authentication required");
    error.status = 401;
    throw error;
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.GUEST_JWT_SECRET, {
      algorithms: ["HS256"],
      audience: "restaurant-guest",
    });
  } catch {
    const error = new Error("Invalid or expired guest token");
    error.status = 401;
    throw error;
  }

  if (decoded.type !== "guest") {
    const error = new Error("Invalid guest credentials");
    error.status = 401;
    throw error;
  }

  const guest = await db.session_guests.findOne({
    where: {
      guestId: decoded.guestId,
      sessionId: decoded.sessionId,
    },
    include: [
      {
        model: db.table_sessions,
        as: "session",
        required: true,
        where: {
          status: "active",
          restaurantId: decoded.restaurantId,
        },
      },
    ],
  });

  if (!guest) {
    const error = new Error("Dining session is no longer active");
    error.status = 401;
    throw error;
  }

  return {
    guest: {
      guestId: guest.guestId,
      guestName: guest.name,
      sessionId: guest.sessionId,
      restaurantId: guest.session.restaurantId,
      tableId: guest.session.tableId,
    },
    decoded,
  };
};

const authenticateGuest = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Guest authentication required",
    });
  }

  const token = authorization.split(" ")[1];

  try {
    const { guest } = await verifyGuestToken(token);
    req.guest = guest;
    next();
  } catch (error) {
    if (error.status === 401) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

module.exports = authenticateGuest;
module.exports.verifyGuestToken = verifyGuestToken;
