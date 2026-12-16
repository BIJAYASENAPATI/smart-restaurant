const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");

const Category = db.categories;
const MenuItem = db.menu_items;

const menuQuerySchema = z.object({
  search: z.string().max(100).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  foodType: z.enum(["veg", "non-veg"]).optional(),
});

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: {
        restaurantId: req.guest.restaurantId,
        isActive: true,
      },
      order: [["name", "ASC"]],
    });

    res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

const getMenu = async (req, res, next) => {
  try {
    const rawQuery = {
      search: req.query.search || undefined,
      categoryId: req.query.categoryId || undefined,
      foodType: req.query.foodType || undefined,
    };

    const parsed = menuQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message:
          parsed.error.issues[0]?.message || "Invalid menu filter parameters",
      });
    }

    const { search, categoryId, foodType } = parsed.data;

    const where = {
      restaurantId: req.guest.restaurantId,
      isAvailable: true,
    };

    if (search) {
      where.name = {
        [Op.like]: `%${search.trim()}%`,
      };
    }

    if (categoryId !== undefined) {
      where.categoryId = categoryId;
    }

    if (foodType !== undefined) {
      where.foodType = foodType;
    }

    const menuItems = await MenuItem.findAll({
      where,

      include: [
        {
          model: Category,
          as: "category",
          required: true,
          where: {
            isActive: true,
            restaurantId: req.guest.restaurantId,
          },
          attributes: ["id", "name"],
        },
      ],

      order: [["name", "ASC"]],
    });

    res.status(200).json({
      success: true,
      count: menuItems.length,
      menuItems,
    });
  } catch (error) {
    next(error);
  }
};

const getMenuItem = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid food item ID",
      });
    }

    const menuItem = await MenuItem.findOne({
      where: {
        id,
        restaurantId: req.guest.restaurantId,
        isAvailable: true,
      },

      include: [
        {
          model: Category,
          as: "category",
          required: true,
          where: {
            isActive: true,
            restaurantId: req.guest.restaurantId,
          },
          attributes: ["id", "name"],
        },
      ],
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Food item unavailable",
      });
    }

    res.status(200).json({
      success: true,
      menuItem,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getMenu,
  getMenuItem,
};
