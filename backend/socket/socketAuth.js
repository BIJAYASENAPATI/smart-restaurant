const crypto = require("crypto");
const { verifyStaffToken } = require("../middleware/authMiddleware");
const { verifyGuestToken } = require("../middleware/guestMiddleware");

const parseCookies = (cookieHeader) => {
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return {};
  }

  return cookieHeader.split(";").reduce((acc, part) => {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex === -1) return acc;

    const key = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();

    if (!key) return acc;

    try {
      acc[key] = decodeURIComponent(rawValue);
    } catch {
      acc[key] = rawValue;
    }

    return acc;
  }, {});
};

const verifyStaffCredential = async (token, request) => {
  const cookies = parseCookies(request?.headers?.cookie);
  const accessToken = token || cookies.accessToken;
  const { user, decoded } = await verifyStaffToken(accessToken);

  const sessionHash = cookies.refreshToken
    ? crypto.createHash("sha256").update(cookies.refreshToken).digest("hex")
    : null;

  return {
    id: user.id,
    role: user.role,
    restaurantId: user.restaurantId,
    kitchenStation: user.kitchenStation,
    exp: decoded.exp,
    sessionHash,
  };
};

const verifyGuestCredential = async (token, request) => {
  const authHeader = request?.headers?.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : null;

  const guestToken = token || bearerToken;
  const { guest, decoded } = await verifyGuestToken(guestToken);

  return {
    ...guest,
    exp: decoded.exp,
  };
};

const authenticateSocket = async (socket, next) => {
  try {
    const { type, token } = socket.handshake.auth || {};

    if (type === "staff") {
      const staff = await verifyStaffCredential(token, socket.request);
      socket.data.user = {
        type: "staff",
        id: staff.id,
        role: staff.role,
        restaurantId: staff.restaurantId,
        kitchenStation: staff.kitchenStation,
        exp: staff.exp,
        sessionHash: staff.sessionHash,
      };
    } else if (type === "guest") {
      const guest = await verifyGuestCredential(token, socket.request);
      socket.data.user = {
        type: "guest",
        guestId: guest.guestId,
        sessionId: guest.sessionId,
        restaurantId: guest.restaurantId,
        tableId: guest.tableId,
        exp: guest.exp,
      };
    } else {
      return next(new Error("Invalid connection type"));
    }

    next();
  } catch {
    next(new Error("Unauthorized connection"));
  }
};

module.exports = authenticateSocket;
