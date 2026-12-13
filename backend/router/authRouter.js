const express = require("express");
const rateLimit = require("express-rate-limit");

const authenticate = require("../middleware/authMiddleware");

const {
  login,
  logout,
  getMe,
  refresh,
} = require("../controller/authController");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: "Too many login attempts",
  },
});

router.post("/login", loginLimiter, login);

router.post("/logout", logout);

router.get("/me", authenticate, getMe);

router.post("/refresh", refresh);

module.exports = router;
