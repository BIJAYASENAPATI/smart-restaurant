const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const {
  cloudinary,
  uploadImage,
} = require("../config/cloudinary");

const Category = db.categories;

const booleanFromInput = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean());

const createSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().max(2000).optional(),
  })
  .strict();

const updateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().max(2000).optional(),
    isActive: booleanFromInput.optional(),
  })
  .strict();

const parseCategoryId = (rawId) => {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const createCategory = async (req, res, next) => {
  let uploadedImage;

  try {
    const parsed = createSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category details",
      });
    }

    const { name, description } = parsed.data;
    const restaurantId = req.user.restaurantId;

    const existingCategory = await Category.findOne({
      where: {
        restaurantId,
        name,
      },
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category already exists",
      });
    }

    if (req.file) {
      uploadedImage = await uploadImage(
        req.file.buffer,
        "smart-restaurant/categories"
      );
    }

    const category = await Category.create({
      restaurantId,
      name,
      description,
      image: uploadedImage?.secure_url || null,
      imagePublicId: uploadedImage?.public_id || null,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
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
        message: "Category already exists",
      });
    }

    next(error);
  }
};

const getAllCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: {
        restaurantId: req.user.restaurantId,
      },
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  let uploadedImage;

  try {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const parsed = updateSchema.safeParse(req.body);
    if (
      !parsed.success ||
      (Object.keys(parsed.data).length === 0 && !req.file)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category update details",
      });
    }

    const restaurantId = req.user.restaurantId;
    const category = await Category.findOne({
      where: {
        id: categoryId,
        restaurantId,
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const updates = { ...parsed.data };

    if (updates.name && updates.name !== category.name) {
      const duplicate = await Category.findOne({
        where: {
          restaurantId,
          name: updates.name,
          id: { [Op.ne]: category.id },
        },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Category already exists",
        });
      }
    }

    const oldPublicId = category.imagePublicId;

    if (req.file) {
      uploadedImage = await uploadImage(
        req.file.buffer,
        "smart-restaurant/categories"
      );
      updates.image = uploadedImage.secure_url;
      updates.imagePublicId = uploadedImage.public_id;
    }

    await category.update(updates);

    if (uploadedImage?.public_id && oldPublicId) {
      await cloudinary.uploader
        .destroy(oldPublicId)
        .catch(console.error);
    }

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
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
        message: "Category already exists",
      });
    }

    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const restaurantId = req.user.restaurantId;
    const category = await Category.findOne({
      where: {
        id: categoryId,
        restaurantId,
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const menuCount = await db.menu_items.count({
      where: {
        categoryId: category.id,
        restaurantId,
      },
    });

    if (menuCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete category containing menu items",
      });
    }

    const oldPublicId = category.imagePublicId;

    await category.destroy();

    if (oldPublicId) {
      await cloudinary.uploader
        .destroy(oldPublicId)
        .catch(console.error);
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
};
