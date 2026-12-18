const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const { disconnectRoom } = require("../socket/socket");

const STAFF_ROLES = ["waiter", "kitchen"];
const ALLOWED_STATIONS = ["main", "tandoor", "beverage", "dessert", "all"];

const createStaffSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().email("Valid email is required"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password must be at most 72 characters"),
  phone: z
    .string()
    .trim()
    .min(7, "Phone must be at least 7 characters")
    .max(15, "Phone must be at most 15 characters"),
  role: z.enum(["waiter", "kitchen"], {
    message: "Role must be waiter or kitchen",
  }),
  kitchenStation: z
    .enum(["main", "tandoor", "beverage", "dessert", "all"])
    .nullable()
    .optional(),
});

const updateStaffSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters")
      .optional(),
    email: z.string().trim().email("Valid email is required").optional(),
    phone: z
      .string()
      .trim()
      .min(7, "Phone must be at least 7 characters")
      .max(15, "Phone must be at most 15 characters")
      .optional(),
    role: z
      .enum(["waiter", "kitchen"], {
        message: "Role must be waiter or kitchen",
      })
      .optional(),
    kitchenStation: z
      .enum(["main", "tandoor", "beverage", "dessert", "all"])
      .nullable()
      .optional(),
    isActive: z.boolean().optional(),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(72, "Password must be at most 72 characters")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  kitchenStation: user.kitchenStation,
  restaurantId: user.restaurantId,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const createStaff = async (req, res, next) => {
  try {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid input",
      });
    }

    const name = parsed.data.name;
    const email = parsed.data.email.toLowerCase();
    const phone = parsed.data.phone;
    const role = parsed.data.role;
    const password = parsed.data.password;
    const kitchenStation = parsed.data.kitchenStation;

    if (
      role === "kitchen" &&
      !ALLOWED_STATIONS.includes(kitchenStation)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid kitchen station is required",
      });
    }

    const existingUser = await db.users.findOne({
      where: {
        [Op.or]: [{ email }, { phone }],
      },
    });

    if (existingUser) {
      const conflictField =
        existingUser.email === email ? "Email" : "Phone";
      return res.status(409).json({
        success: false,
        message: `${conflictField} is already registered`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const createdStaff = await db.users.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role,
      kitchenStation: role === "kitchen" ? kitchenStation : null,
      restaurantId: req.user.restaurantId,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Staff created successfully",
      staff: sanitizeUser(createdStaff),
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Email or phone is already registered",
      });
    }
    next(error);
  }
};

const getAllStaff = async (req, res, next) => {
  try {
    const staff = await db.users.findAll({
      where: {
        restaurantId: req.user.restaurantId,
        role: { [Op.in]: STAFF_ROLES },
      },
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      staff,
    });
  } catch (error) {
    next(error);
  }
};

const updateStaff = async (req, res, next) => {
  try {
    const staffId = Number(req.params.id);
    if (!Number.isInteger(staffId) || staffId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid staff ID",
      });
    }

    const parsed = updateStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid input",
      });
    }

    const target = await db.users.findOne({
      where: {
        id: staffId,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found",
      });
    }

    if (target.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Cannot modify administrator accounts",
      });
    }

    const updates = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.email !== undefined) {
      updates.email = parsed.data.email.toLowerCase();
    }
    if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
    if (parsed.data.role !== undefined) updates.role = parsed.data.role;
    if (parsed.data.kitchenStation !== undefined) {
      updates.kitchenStation = parsed.data.kitchenStation;
    }

    const effectiveRole = updates.role ?? target.role;
    const effectiveStation =
      updates.kitchenStation !== undefined
        ? updates.kitchenStation
        : target.kitchenStation;

    if (effectiveRole === "kitchen") {
      if (!ALLOWED_STATIONS.includes(effectiveStation)) {
        return res.status(400).json({
          success: false,
          message: "Valid kitchen station is required",
        });
      }
      updates.kitchenStation = effectiveStation;
    } else {
      updates.kitchenStation = null;
    }
    if (parsed.data.isActive !== undefined) {
      updates.isActive = parsed.data.isActive;
    }

    const duplicateChecks = [];
    if (updates.email && updates.email !== target.email) {
      duplicateChecks.push({ email: updates.email });
    }
    if (updates.phone && updates.phone !== target.phone) {
      duplicateChecks.push({ phone: updates.phone });
    }

    if (duplicateChecks.length > 0) {
      const conflict = await db.users.findOne({
        where: {
          id: { [Op.ne]: staffId },
          [Op.or]: duplicateChecks,
        },
      });

      if (conflict) {
        const conflictField =
          updates.email && conflict.email === updates.email ? "Email" : "Phone";
        return res.status(409).json({
          success: false,
          message: `${conflictField} is already registered`,
        });
      }
    }

    const passwordChanged = parsed.data.password !== undefined;
    if (passwordChanged) {
      updates.password = await bcrypt.hash(parsed.data.password, 12);
    }

    const shouldRevokeTokens =
      updates.isActive === false || passwordChanged;

    const shouldDisconnectSockets =
      updates.isActive === false ||
      (updates.role !== undefined && updates.role !== target.role) ||
      (updates.kitchenStation !== undefined &&
        updates.kitchenStation !== target.kitchenStation);

    await db.sequelize.transaction(async (transaction) => {
      await target.update(updates, { transaction });

      if (shouldRevokeTokens) {
        await db.refresh_tokens.destroy({
          where: { userId: target.id },
          transaction,
        });
      }
    });

    if (shouldDisconnectSockets) {
      disconnectRoom(`restaurant:${target.restaurantId}:staff:${target.id}`);
    }

    const updatedStaff = await db.users.findByPk(target.id);

    return res.status(200).json({
      success: true,
      message: "Staff updated successfully",
      staff: updatedStaff,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Email or phone is already registered",
      });
    }
    next(error);
  }
};

module.exports = {
  createStaff,
  getAllStaff,
  updateStaff,
};
