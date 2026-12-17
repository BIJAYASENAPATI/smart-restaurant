const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  getKitchenOrders,
  getKitchenOrderById,
  getKitchenStats,
  startCooking,
  markItemReady,
  updatePriority,
} = require("../controller/kitchenController");

const router = express.Router();

router.use(authenticate);

router.get("/orders", authorize("admin", "kitchen"), getKitchenOrders);
router.get("/orders/:id", authorize("admin", "kitchen"), getKitchenOrderById);
router.get("/stats", authorize("admin", "kitchen"), getKitchenStats);
router.patch("/items/:id/start", authorize("kitchen"), startCooking);
router.patch("/items/:id/ready", authorize("kitchen"), markItemReady);
router.patch("/items/:id/priority", authorize("admin"), updatePriority);

module.exports = router;
