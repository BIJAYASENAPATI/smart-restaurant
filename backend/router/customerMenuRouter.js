const express = require("express");

const authenticateGuest = require("../middleware/guestMiddleware");

const {
  getCategories,
  getMenu,
  getMenuItem,
} = require("../controller/customerMenuController");

const router = express.Router();

router.use(authenticateGuest);

router.get("/categories", getCategories);
router.get("/menu", getMenu);
router.get("/menu/:id", getMenuItem);

module.exports = router;
