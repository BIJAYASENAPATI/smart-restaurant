const express = require("express");
const rateLimit = require("express-rate-limit");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const authenticateGuest = require("../middleware/guestMiddleware");

const {
  joinSession,
  getSession,
  closeSession,
} = require("../controller/sessionController");

const router = express.Router();

const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: {
    success: false,
    message: "Too many join attempts. Please try again later.",
  },
});

// Public customer joining
router.post("/join", joinLimiter, joinSession);

// Protected guest route
router.get("/:id", authenticateGuest, getSession);

// Protected administrator route
router.patch("/:id/close", authenticate, authorize("admin"), closeSession);

module.exports = router;
