const express = require("express");
const rateLimit = require("express-rate-limit");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const authenticateGuest = require("../middleware/guestMiddleware");
const {
  createWaiterRequest,
  getAllWaiterRequests,
  getMyWaiterRequests,
  acceptWaiterRequest,
  resolveWaiterRequest,
} = require("../controller/waiterRequestController");

const router = express.Router();

const waiterRequestLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => `${req.guest.sessionId}:${req.guest.guestId}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many assistance requests. Please wait a moment.",
  },
});

router.post("/", authenticateGuest, waiterRequestLimiter, createWaiterRequest);
router.get("/my", authenticateGuest, getMyWaiterRequests);

router.get(
  "/",
  authenticate,
  authorize("admin", "waiter"),
  getAllWaiterRequests
);

router.patch(
  "/:id/accept",
  authenticate,
  authorize("waiter", "admin"),
  acceptWaiterRequest
);

router.patch(
  "/:id/resolve",
  authenticate,
  authorize("waiter", "admin"),
  resolveWaiterRequest
);

module.exports = router;
