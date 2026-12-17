const { Server } = require("socket.io");
const authenticateSocket = require("./socketAuth");

let io;

const stations = ["main", "tandoor", "beverage", "dessert"];
const MAX_TIMEOUT_MS = 2147483647;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ["GET", "POST"],
      credentials: true,
    },
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      callback(null, !origin || origin === process.env.CLIENT_URL);
    },
  });

  // Authenticate every new connection.
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const user = socket.data.user;
    const restaurantRoom = `restaurant:${user.restaurantId}`;

    if (user.type === "staff") {
      socket.join(`${restaurantRoom}:staff:${user.id}`);

      if (user.sessionHash) {
        socket.join(`${restaurantRoom}:staff-session:${user.sessionHash}`);
      }

      if (user.role === "admin") {
        socket.join(`${restaurantRoom}:admins`);
      }

      if (user.role === "waiter") {
        socket.join(`${restaurantRoom}:waiters`);
      }

      if (user.role === "kitchen") {
        if (
          user.kitchenStation === "all" ||
          stations.includes(user.kitchenStation)
        ) {
          socket.join(`${restaurantRoom}:kitchen:${user.kitchenStation}`);
        }
      }
    } else if (user.type === "guest") {
      socket.join(`${restaurantRoom}:session:${user.sessionId}`);
      socket.join(`${restaurantRoom}:guest:${user.guestId}`);
    }

    let expiryTimer = null;
    if (user.exp) {
      const msUntilExpiry = user.exp * 1000 - Date.now();
      if (msUntilExpiry <= 0) {
        socket.disconnect(true);
        return;
      }

      expiryTimer = setTimeout(() => {
        socket.disconnect(true);
      }, Math.min(msUntilExpiry, MAX_TIMEOUT_MS));
    }

    console.log("Socket connected:", socket.id, user.type);

    socket.on("disconnect", (reason) => {
      if (expiryTimer) {
        clearTimeout(expiryTimer);
      }
      console.log("Socket disconnected:", socket.id, reason);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }
  return io;
};

const emitToRooms = (rooms, event, payload) => {
  try {
    if (!io) {
      console.warn("Socket server unavailable");
      return;
    }

    io.to(rooms).emit(event, payload);
  } catch (error) {
    console.error("Socket event failed:", event, error.message);
  }
};

const disconnectRoom = (room) => {
  try {
    if (!io) {
      return;
    }

    io.in(room).disconnectSockets(true);
  } catch (error) {
    console.error("Socket disconnect failed:", room, error.message);
  }
};

module.exports = {
  initializeSocket,
  getIO,
  emitToRooms,
  disconnectRoom,
};
