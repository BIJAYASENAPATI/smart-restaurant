const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const authenticateGuest = require("../middleware/guestMiddleware");

const {
  createOrder,
  getAllOrders,
  getOrderById,
  getSessionOrders,
  getGuestOrderById,
  updateOrderStatus,
  updateItemStatus,
  cancelOrder,
} = require("../controller/orderController");

const router = express.Router();

// Customer routes
router.post("/", authenticateGuest, createOrder);
router.get("/session/:sessionId", authenticateGuest, getSessionOrders);
router.get("/customer/:id", authenticateGuest, getGuestOrderById);

// Staff routes
router.get("/", authenticate, authorize("admin", "waiter", "kitchen"), getAllOrders);
router.get("/:id", authenticate, authorize("admin", "waiter", "kitchen"), getOrderById);
router.patch("/:id/status", authenticate, authorize("admin", "waiter", "kitchen"), updateOrderStatus);
router.patch("/:id/items/:itemId/status", authenticate, authorize("admin", "waiter", "kitchen"), updateItemStatus);
router.patch("/:id/cancel", authenticate, authorize("admin", "waiter"), cancelOrder);

module.exports = router;
