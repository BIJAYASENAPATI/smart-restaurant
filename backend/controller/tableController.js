const crypto = require("crypto");
const QRCode = require("qrcode");
const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const { emitToRooms } = require("../socket/socket");

const RestaurantTable = db.restaurant_tables;
const TableSession = db.table_sessions;
const SessionGuest = db.session_guests;

const createTableSchema = z
  .object({
    tableNumber: z.number().int().positive(),
    capacity: z.number().int().min(1).max(50),
  })
  .strict();

const updateTableSchema = z
  .object({
    tableNumber: z.number().int().positive().optional(),
    capacity: z.number().int().min(1).max(50).optional(),
    status: z.enum(["available", "reserved", "maintenance"]).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const createTable = async (req, res, next) => {
  try {
    const parsed = createTableSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid table details",
      });
    }

    const { tableNumber, capacity } = parsed.data;
    const restaurantId = req.user.restaurantId;

    const existingTable = await RestaurantTable.findOne({
      where: {
        restaurantId,
        tableNumber,
      },
    });

    if (existingTable) {
      return res.status(409).json({
        success: false,
        message: "Table number already exists",
      });
    }

    const qrToken = crypto.randomBytes(32).toString("hex");

    const table = await RestaurantTable.create({
      restaurantId,
      tableNumber,
      capacity,
      qrToken,
      status: "available",
    });

    const restaurantRoom = `restaurant:${table.restaurantId}`;
    emitToRooms(
      [`${restaurantRoom}:admins`, `${restaurantRoom}:waiters`],
      "table:updated",
      {
        tableId: table.id,
        tableNumber: table.tableNumber,
        status: table.status,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Table created successfully",
      table,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Duplicate table details",
      });
    }

    next(error);
  }
};

const getAllTables = async (req, res, next) => {
  try {
    const tables = await RestaurantTable.findAll({
      where: {
        restaurantId: req.user.restaurantId,
      },

      include: [
        {
          model: TableSession,
          as: "sessions",
          where: {
            status: "active",
          },
          required: false,

          include: [
            {
              model: SessionGuest,
              as: "guests",
              attributes: ["id", "name", "joinedAt"],
            },
          ],
        },
      ],

      order: [["tableNumber", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      count: tables.length,
      tables,
    });
  } catch (error) {
    next(error);
  }
};

const updateTable = async (req, res, next) => {
  try {
    const tableId = parsePositiveId(req.params.id);
    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
    }

    const parsed = updateTableSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid table update details",
      });
    }

    const restaurantId = req.user.restaurantId;
    const updates = { ...parsed.data };

    const updatedTable = await db.sequelize.transaction(async (transaction) => {
      const table = await RestaurantTable.findOne({
        where: {
          id: tableId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!table) {
        throw Object.assign(new Error("Table not found"), { status: 404 });
      }

      if (
        updates.tableNumber !== undefined &&
        updates.tableNumber !== table.tableNumber
      ) {
        const duplicate = await RestaurantTable.findOne({
          where: {
            restaurantId,
            tableNumber: updates.tableNumber,
            id: { [Op.ne]: table.id },
          },
          transaction,
        });

        if (duplicate) {
          throw Object.assign(new Error("Table number already exists"), {
            status: 409,
          });
        }
      }

      const activeSession = await TableSession.findOne({
        where: {
          tableId: table.id,
          restaurantId,
          status: "active",
        },
        transaction,
      });

      if (activeSession) {
        if (updates.status !== undefined) {
          throw Object.assign(
            new Error(
              "Cannot change table status while an active dining session exists"
            ),
            { status: 409 }
          );
        }

        if (updates.capacity !== undefined) {
          const guestCount = await SessionGuest.count({
            where: { sessionId: activeSession.id },
            transaction,
          });

          if (updates.capacity < guestCount) {
            throw Object.assign(
              new Error(
                `Capacity cannot be less than current guest count (${guestCount})`
              ),
              { status: 409 }
            );
          }
        }
      }

      await table.update(updates, { transaction });
      return table;
    });

    const restaurantRoom = `restaurant:${updatedTable.restaurantId}`;
    emitToRooms(
      [`${restaurantRoom}:admins`, `${restaurantRoom}:waiters`],
      "table:updated",
      {
        tableId: updatedTable.id,
        tableNumber: updatedTable.tableNumber,
        status: updatedTable.status,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Table updated successfully",
      table: updatedTable,
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Table number already exists",
      });
    }

    next(error);
  }
};

const deleteTable = async (req, res, next) => {
  try {
    const tableId = parsePositiveId(req.params.id);
    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
    }

    const restaurantId = req.user.restaurantId;

    await db.sequelize.transaction(async (transaction) => {
      const table = await RestaurantTable.findOne({
        where: {
          id: tableId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!table) {
        throw Object.assign(new Error("Table not found"), { status: 404 });
      }

      const sessionCount = await TableSession.count({
        where: {
          tableId: table.id,
          restaurantId,
        },
        transaction,
      });

      if (sessionCount > 0) {
        throw Object.assign(
          new Error(
            "Cannot delete table with dining session history. Set status to maintenance instead."
          ),
          { status: 409 }
        );
      }

      await table.destroy({ transaction });
    });

    return res.status(200).json({
      success: true,
      message: "Table deleted successfully",
    });
  } catch (error) {
    if ([404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

const getTableQR = async (req, res, next) => {
  try {
    const tableId = parsePositiveId(req.params.id);
    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID",
      });
    }

    const table = await RestaurantTable.findOne({
      where: {
        id: tableId,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(
      /\/+$/,
      ""
    );

    const url = `${clientUrl}/table/${table.qrToken}`;

    const qrCode = await QRCode.toDataURL(url, {
      width: 400,
      margin: 4,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    });

    return res.status(200).json({
      success: true,
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      url,
      qrCode,
    });
  } catch (error) {
    next(error);
  }
};

const getTableByToken = async (req, res, next) => {
  try {
    const table = await RestaurantTable.findOne({
      where: {
        qrToken: req.params.qrToken,
      },

      attributes: ["tableNumber", "capacity", "status"],
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Invalid table QR code",
      });
    }

    return res.status(200).json({
      success: true,
      table,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTable,
  getAllTables,
  updateTable,
  deleteTable,
  getTableQR,
  getTableByToken,
};
