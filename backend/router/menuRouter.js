const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  createMenuItem,
  getAllMenuItems,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  updateAvailability,
} = require("../controller/menuController");

const router = express.Router();

router.use(authenticate);
router.use(authorize("admin"));

router.post(
  "/",
  upload.single("image"),
  createMenuItem
);

router.get("/", getAllMenuItems);

router.get("/:id", getMenuItemById);

router.put(
  "/:id",
  upload.single("image"),
  updateMenuItem
);

router.delete("/:id", deleteMenuItem);

router.patch(
  "/:id/availability",
  updateAvailability
);

module.exports = router;
