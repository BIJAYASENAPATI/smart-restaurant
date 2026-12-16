const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  createTable,
  getAllTables,
  updateTable,
  deleteTable,
  getTableQR,
  getTableByToken,
} = require("../controller/tableController");

const router = express.Router();

// Public customer route
router.get("/scan/:qrToken", getTableByToken);

// Protected administrator routes
router.use(authenticate);
router.use(authorize("admin"));

router.post("/", createTable);
router.get("/", getAllTables);
router.put("/:id", updateTable);
router.delete("/:id", deleteTable);
router.get("/:id/qr", getTableQR);

module.exports = router;
