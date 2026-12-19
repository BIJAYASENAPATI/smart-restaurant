const express = require("express");
const {
  generateBill,
  getAllBills,
  getBillById,
  getBillBySession,
  splitBill,
  downloadInvoice,
} = require("../controller/billController");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const {
  authenticateBillAccess,
  authorizeBillCoordinator,
} = require("../middleware/billMiddleware");

const router = express.Router();

router.post(
  "/generate",
  authenticate,
  authorize("admin", "waiter"),
  generateBill
);

router.get(
  "/",
  authenticate,
  authorize("admin", "waiter"),
  getAllBills
);

router.get("/session/:sessionId", authenticateBillAccess, getBillBySession);

router.get("/:id/invoice", authenticateBillAccess, downloadInvoice);

router.post(
  "/:id/split",
  authenticateBillAccess,
  authorizeBillCoordinator,
  splitBill
);

router.get("/:id", authenticateBillAccess, getBillById);

module.exports = router;
