const express = require("express");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
} = require("../controller/categoryController");

const router = express.Router();

router.use(authenticate);
router.use(authorize("admin"));

router.post(
  "/",
  upload.single("image"),
  createCategory
);

router.get("/", getAllCategories);

router.put(
  "/:id",
  upload.single("image"),
  updateCategory
);

router.delete("/:id", deleteCategory);

module.exports = router;
