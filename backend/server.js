require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const db = require("./db/db");
const { initializeSocket } = require("./socket/socket");
const authRouter = require("./router/authRouter");
const staffRouter = require("./router/staffRouter");
const categoryRouter = require("./router/categoryRouter");
const menuRouter = require("./router/menuRouter");
const tableRouter = require("./router/tableRouter");
const sessionRouter = require("./router/sessionRouter");
const customerMenuRouter = require("./router/customerMenuRouter");
const orderRouter = require("./router/orderRouter");
const kitchenRouter = require("./router/kitchenRouter");
const waiterRequestRouter = require("./router/waiterRequestRouter");
const billRouter = require("./router/billRouter");

const app = express();
const server = http.createServer(app);
initializeSocket(server);
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Test route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Smart Restaurant Backend Running",
  });
});

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend connected successfully",
  });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/staff", staffRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/menu", menuRouter);
app.use("/api/tables", tableRouter);
app.use("/api/sessions", sessionRouter);
app.use("/api/customer", customerMenuRouter);
app.use("/api/orders", orderRouter);
app.use("/api/kitchen", kitchenRouter);
app.use("/api/waiter-requests", waiterRequestRouter);
app.use("/api/bills", billRouter);

// Global error handler
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      message: "Image must be smaller than 5 MB",
    });
  }

  if (error.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: "Invalid image upload",
    });
  }

  if (error.status === 400) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// Start server
const startServer = async () => {
  try {
    await db.connectDB();

    server.listen(PORT, () => {
      console.log(
        `🚀 Server running on http://localhost:${PORT}`
      );
      console.log("Socket.IO server initialized");
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();