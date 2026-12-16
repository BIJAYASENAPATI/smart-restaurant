const jwt = require("jsonwebtoken");
const db = require("../db/db");

const authenticateGuest = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Guest authentication required",
    });
  }

  const token = authorization.split(" ")[1];

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.GUEST_JWT_SECRET, {
      algorithms: ["HS256"],
      audience: "restaurant-guest",
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired guest token",
    });
  }

  if (decoded.type !== "guest") {
    return res.status(401).json({
      success: false,
      message: "Invalid guest credentials",
    });
  }

  try {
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
      return res.status(401).json({
        success: false,
        message: "Dining session is no longer active",
      });
    }

    req.guest = {
      guestId: guest.guestId,
      guestName: guest.name,
      sessionId: guest.sessionId,
      restaurantId: guest.session.restaurantId,
      tableId: guest.session.tableId,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = authenticateGuest;
