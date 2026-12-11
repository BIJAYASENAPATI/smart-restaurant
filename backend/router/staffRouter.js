const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  createStaff,
  getAllStaff,
  updateStaff,
} = require("../controller/staffController");

const router = express.Router();

router.post(
  "/",
  authenticate,
  authorize("admin"),
  createStaff
);

router.get(
  "/",
  authenticate,
  authorize("admin"),
  getAllStaff
);

router.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  updateStaff
);

module.exports = router;
