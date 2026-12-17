const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const {
  cloudinary,
  uploadImage,
} = require("../config/cloudinary");

const MenuItem = db.menu_items;
const Category = db.categories;

const parseJsonField = (rawValue, fieldName) => {
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return [];
  }

  if (typeof rawValue === "string") {
    try {
      return JSON.parse(rawValue);
    } catch {
      const error = new Error(`Invalid JSON format for ${fieldName}`);
      error.status = 400;
      throw error;
    }
  }

  return rawValue;
};

const strictBoolean = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean());

const stringArraySchema = (maxItems) =>
  z.array(z.string().trim().min(1).max(100)).max(maxItems);

const customizationOptionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(100),
  extraPrice: z.coerce.number().min(0).max(100000),
});

const customizationGroupSchema = z
  .object({
    id: z.string().trim().min(1).max(60),
    name: z.string().trim().min(1).max(100),
    required: z.boolean().default(false),
    options: z.array(customizationOptionSchema).min(1).max(20),
  })
  .superRefine((group, ctx) => {
    const optionIds = new Set();
    for (const opt of group.options) {
      if (optionIds.has(opt.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate option ID "${opt.id}" in customization "${group.name}"`,
        });
        return;
      }
      optionIds.add(opt.id);
    }
  });

const customizationsSchema = z
  .array(customizationGroupSchema)
  .max(20)
  .superRefine((groups, ctx) => {
    const groupIds = new Set();
    for (const group of groups) {
      if (groupIds.has(group.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate customization group ID "${group.id}"`,
        });
        return;
      }
      groupIds.add(group.id);
    }
  });

const addOnSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(100),
  price: z.coerce.number().min(0).max(100000),
  isAvailable: z.boolean().default(true),
});

const addOnsSchema = z
  .array(addOnSchema)
  .max(30)
  .superRefine((addOns, ctx) => {
    const ids = new Set();
    for (const addOn of addOns) {
      if (ids.has(addOn.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate add-on ID "${addOn.id}"`,
        });
        return;
      }
      ids.add(addOn.id);
    }
  });

const createMenuSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(150),
  description: z.string().max(3000).optional(),
  price: z.coerce.number().min(0).max(1000000),
  foodType: z.enum(["veg", "non-veg"]),
  spiceLevel: z.enum(["none", "mild", "medium", "spicy"]).default("mild"),
  preparationTime: z.coerce.number().int().min(1).max(300).default(15),
  kitchenStation: z
    .enum(["main", "tandoor", "beverage", "dessert"])
    .default("main"),
  isAvailable: strictBoolean.default(true),
});

const updateMenuSchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().max(3000).optional(),
  price: z.coerce.number().min(0).max(1000000).optional(),
  foodType: z.enum(["veg", "non-veg"]).optional(),
  spiceLevel: z.enum(["none", "mild", "medium", "spicy"]).optional(),
  preparationTime: z.coerce.number().int().min(1).max(300).optional(),
  kitchenStation: z.enum(["main", "tandoor", "beverage", "dessert"]).optional(),
  isAvailable: strictBoolean.optional(),
});

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const parseAndValidateJsonFields = (body, isUpdate = false) => {
  const result = {};

  if (!isUpdate || body.ingredients !== undefined) {
    const raw = parseJsonField(body.ingredients, "ingredients");
    const parsed = stringArraySchema(50).safeParse(raw);
    if (!parsed.success) {
      const err = new Error(
        parsed.error.issues[0]?.message || "Invalid ingredients"
      );
      err.status = 400;
      throw err;
    }
    result.ingredients = parsed.data;
  }

  if (!isUpdate || body.allergens !== undefined) {
    const raw = parseJsonField(body.allergens, "allergens");
    const parsed = stringArraySchema(30).safeParse(raw);
    if (!parsed.success) {
      const err = new Error(
        parsed.error.issues[0]?.message || "Invalid allergens"
      );
      err.status = 400;
      throw err;
    }
    result.allergens = parsed.data;
  }

  if (!isUpdate || body.customizations !== undefined) {
    const raw = parseJsonField(body.customizations, "customizations");
    const parsed = customizationsSchema.safeParse(raw);
    if (!parsed.success) {
      const err = new Error(
        parsed.error.issues[0]?.message || "Invalid customizations"
      );
      err.status = 400;
      throw err;
    }
    result.customizations = parsed.data;
  }

  if (!isUpdate || body.addOns !== undefined) {
    const raw = parseJsonField(body.addOns, "addOns");
    const parsed = addOnsSchema.safeParse(raw);
    if (!parsed.success) {
      const err = new Error(
        parsed.error.issues[0]?.message || "Invalid addOns"
      );
      err.status = 400;
      throw err;
    }
    result.addOns = parsed.data;
  }

  return result;
};

const createMenuItem = async (req, res, next) => {
  let uploadedImage;

  try {
    const parsed = createMenuSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid menu item details",
      });
    }

    const jsonFields = parseAndValidateJsonFields(req.body, false);
    const restaurantId = req.user.restaurantId;
    const {
      categoryId,
      name,
      description,
      price,
      foodType,
      spiceLevel,
      preparationTime,
      kitchenStation,
      isAvailable,
    } = parsed.data;

    const category = await Category.findOne({
      where: {
        id: categoryId,
        restaurantId,
        isActive: true,
      },
    });

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive category",
      });
    }

    const existingItem = await MenuItem.findOne({
      where: {
        restaurantId,
        categoryId,
        name,
      },
    });

    if (existingItem) {
      return res.status(409).json({
        success: false,
        message: "Menu item already exists in this category",
      });
    }

    if (req.file) {
      uploadedImage = await uploadImage(
        req.file.buffer,
        "smart-restaurant/menu"
      );
    }

    const createdItem = await MenuItem.create({
      restaurantId,
      categoryId,
      name,
      description,
      price,
      foodType,
      spiceLevel,
      preparationTime,
      kitchenStation,
      isAvailable,
      ...jsonFields,
      image: uploadedImage?.secure_url || null,
      imagePublicId: uploadedImage?.public_id || null,
    });

    const menuItem = await MenuItem.findByPk(createdItem.id, {
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "isActive"],
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully",
      menuItem,
    });
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch(console.error);
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Menu item already exists in this category",
      });
    }

    next(error);
  }
};

const getAllMenuItems = async (req, res, next) => {
  try {
    const {
      search,
      categoryId,
      foodType,
      isAvailable,
    } = req.query;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 12);

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 100000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination",
      });
    }

    const where = {
      restaurantId: req.user.restaurantId,
    };

    if (search !== undefined && search !== "") {
      if (typeof search !== "string" || search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Invalid search value",
        });
      }

      where.name = {
        [Op.like]: `%${search.trim()}%`,
      };
    }

    if (categoryId !== undefined && categoryId !== "") {
      const id = Number(categoryId);
      if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }
      where.categoryId = id;
    }

    if (foodType !== undefined && foodType !== "") {
      if (!["veg", "non-veg"].includes(foodType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid food type",
        });
      }
      where.foodType = foodType;
    }

    if (isAvailable !== undefined && isAvailable !== "") {
      if (!["true", "false"].includes(isAvailable)) {
        return res.status(400).json({
          success: false,
          message: "Invalid availability value",
        });
      }
      where.isAvailable = isAvailable === "true";
    }

    const { count, rows } = await MenuItem.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "isActive"],
        },
      ],
      limit,
      offset: (page - 1) * limit,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      menuItems: rows,
    });
  } catch (error) {
    next(error);
  }
};

const getMenuItemById = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const menuItem = await MenuItem.findOne({
      where: {
        id,
        restaurantId: req.user.restaurantId,
      },
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "isActive"],
        },
      ],
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    return res.status(200).json({
      success: true,
      menuItem,
    });
  } catch (error) {
    next(error);
  }
};

const updateMenuItem = async (req, res, next) => {
  let uploadedImage;

  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const parsed = updateMenuSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid update details",
      });
    }

    const jsonFields = parseAndValidateJsonFields(req.body, true);
    const updates = {
      ...parsed.data,
      ...jsonFields,
    };

    if (Object.keys(updates).length === 0 && !req.file) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    const restaurantId = req.user.restaurantId;
    const menuItem = await MenuItem.findOne({
      where: {
        id,
        restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    const targetCategoryId = updates.categoryId ?? menuItem.categoryId;
    const targetName = updates.name ?? menuItem.name;

    if (updates.categoryId !== undefined) {
      const category = await Category.findOne({
        where: {
          id: targetCategoryId,
          restaurantId,
          isActive: true,
        },
      });

      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive category",
        });
      }
    }

    if (
      targetCategoryId !== menuItem.categoryId ||
      targetName !== menuItem.name
    ) {
      const duplicate = await MenuItem.findOne({
        where: {
          restaurantId,
          categoryId: targetCategoryId,
          name: targetName,
          id: { [Op.ne]: menuItem.id },
        },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Menu item already exists in this category",
        });
      }
    }

    const oldPublicId = menuItem.imagePublicId;

    if (req.file) {
      uploadedImage = await uploadImage(
        req.file.buffer,
        "smart-restaurant/menu"
      );
      updates.image = uploadedImage.secure_url;
      updates.imagePublicId = uploadedImage.public_id;
    }

    await menuItem.update(updates);

    if (uploadedImage?.public_id && oldPublicId) {
      await cloudinary.uploader
        .destroy(oldPublicId)
        .catch(console.error);
    }

    const updatedItem = await MenuItem.findByPk(menuItem.id, {
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "isActive"],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully",
      menuItem: updatedItem,
    });
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch(console.error);
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Menu item already exists in this category",
      });
    }

    next(error);
  }
};

const deleteMenuItem = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const menuItem = await MenuItem.findOne({
      where: {
        id,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    const orderReferenceCount = await db.order_items.count({
      where: { menuItemId: menuItem.id },
    });

    if (orderReferenceCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete menu item referenced by existing orders. Mark it unavailable instead.",
      });
    }

    const oldPublicId = menuItem.imagePublicId;

    await menuItem.destroy();

    if (oldPublicId) {
      await cloudinary.uploader
        .destroy(oldPublicId)
        .catch(console.error);
    }

    return res.status(200).json({
      success: true,
      message: "Menu item deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

const updateAvailability = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be a boolean",
      });
    }

    const menuItem = await MenuItem.findOne({
      where: {
        id,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    await menuItem.update({
      isAvailable,
    });

    return res.status(200).json({
      success: true,
      message: "Availability updated successfully",
      menuItem,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMenuItem,
  getAllMenuItems,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  updateAvailability,
};
