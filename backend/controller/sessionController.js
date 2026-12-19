const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const { emitToRooms, disconnectRoom } = require("../socket/socket");

const RestaurantTable = db.restaurant_tables;
const TableSession = db.table_sessions;
const SessionGuest = db.session_guests;

const joinSchema = z
  .object({
    qrToken: z.string().regex(/^[a-f0-9]{64}$/),
    name: z.string().trim().min(2).max(100),
  })
  .strict();

const joinSession = async (req, res, next) => {
  try {
    const parsed = joinSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid guest or QR details",
      });
    }

    const { qrToken, name } = parsed.data;

    const result = await db.sequelize.transaction(async (transaction) => {
      const table = await RestaurantTable.findOne({
        where: { qrToken },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!table) {
        throw Object.assign(new Error("Invalid table QR code"), {
          status: 404,
        });
      }

      if (["reserved", "maintenance"].includes(table.status)) {
        throw Object.assign(new Error("Table is currently unavailable"), {
          status: 409,
        });
      }

      let session = await TableSession.findOne({
        where: {
          tableId: table.id,
          status: "active",
        },
        transaction,
      });

      let tableBecameOccupied = false;

      if (!session) {
        session = await TableSession.create(
          {
            restaurantId: table.restaurantId,
            tableId: table.id,
            status: "active",
          },
          { transaction }
        );

        await table.update({ status: "occupied" }, { transaction });
        tableBecameOccupied = true;
      }

      const guestCount = await SessionGuest.count({
        where: {
          sessionId: session.id,
        },
        transaction,
      });

      if (guestCount >= table.capacity) {
        throw Object.assign(new Error("Table capacity reached"), {
          status: 409,
        });
      }

      const guest = await SessionGuest.create(
        {
          sessionId: session.id,
          guestId: crypto.randomUUID(),
          name,
        },
        { transaction }
      );

      const guestToken = jwt.sign(
        {
          type: "guest",
          guestId: guest.guestId,
          sessionId: session.id,
          restaurantId: table.restaurantId,
        },
        process.env.GUEST_JWT_SECRET,
        {
          expiresIn: process.env.GUEST_JWT_EXPIRES_IN || "12h",
          algorithm: "HS256",
          audience: "restaurant-guest",
        }
      );

      return {
        restaurantId: table.restaurantId,
        tableId: table.id,
        tableNumber: table.tableNumber,
        tableBecameOccupied,
        sessionId: session.id,
        guestId: guest.guestId,
        guestName: guest.name,
        guestToken,
      };
    });

    const restaurantRoom = `restaurant:${result.restaurantId}`;

    emitToRooms(
      [
        `${restaurantRoom}:admins`,
        `${restaurantRoom}:waiters`,
        `${restaurantRoom}:session:${result.sessionId}`,
      ],
      "guest:joined",
      {
        sessionId: result.sessionId,
        tableId: result.tableId,
        joinedAt: new Date().toISOString(),
      }
    );

    if (result.tableBecameOccupied) {
      emitToRooms(
        [`${restaurantRoom}:admins`, `${restaurantRoom}:waiters`],
        "table:updated",
        {
          tableId: result.tableId,
          tableNumber: result.tableNumber,
          status: "occupied",
        }
      );
    }

    return res.status(201).json({
      success: true,
      message: "Dining session joined successfully",
      tableNumber: result.tableNumber,
      sessionId: result.sessionId,
      guestId: result.guestId,
      guestName: result.guestName,
      guestToken: result.guestToken,
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

const getSession = async (req, res, next) => {
  try {
    if (String(req.guest.sessionId) !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const session = await TableSession.findOne({
      where: {
        id: req.guest.sessionId,
        restaurantId: req.guest.restaurantId,
        status: "active",
      },

      include: [
        {
          model: RestaurantTable,
          as: "table",
          attributes: ["tableNumber", "capacity"],
        },
      ],
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    const guestCount = await SessionGuest.count({
      where: {
        sessionId: session.id,
      },
    });

    return res.status(200).json({
      success: true,
      session,
      guestCount,
    });
  } catch (error) {
    next(error);
  }
};

const closeSession = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId;

    const closed = await db.sequelize.transaction(async (transaction) => {
      const existingSession = await TableSession.findOne({
        where: {
          id: req.params.id,
          restaurantId,
        },
        transaction,
      });

      if (!existingSession) {
        throw Object.assign(new Error("Session not found"), { status: 404 });
      }

      const table = await RestaurantTable.findOne({
        where: {
          id: existingSession.tableId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!table) {
        throw Object.assign(new Error("Table not found"), { status: 404 });
      }

      const session = await TableSession.findOne({
        where: {
          id: existingSession.id,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (session.status !== "active") {
        throw Object.assign(new Error("Session already closed"), {
          status: 409,
        });
      }

      const unfinishedOrders = await db.orders.count({
        where: {
          sessionId: session.id,
          [Op.or]: [
            {
              orderStatus: {
                [Op.notIn]: ["completed", "cancelled"],
              },
            },
            {
              orderStatus: {
                [Op.ne]: "cancelled",
              },
              paymentStatus: {
                [Op.ne]: "paid",
              },
            },
          ],
        },
        transaction,
      });

      if (unfinishedOrders > 0) {
        throw Object.assign(
          new Error("Cannot close session with unfinished or unpaid orders"),
          { status: 409 }
        );
      }

      const validOrderCount = await db.orders.count({
        where: {
          sessionId: session.id,
          restaurantId,
          orderStatus: { [Op.ne]: "cancelled" },
        },
        transaction,
      });

      const bill = await db.bills.findOne({
        where: {
          sessionId: session.id,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (validOrderCount > 0 && !bill) {
        throw Object.assign(
          new Error("Generate the final bill before closing the session"),
          { status: 409 }
        );
      }

      if (bill && Number(bill.remainingAmount) > 0) {
        throw Object.assign(
          new Error("Complete the bill payment before closing the session"),
          { status: 409 }
        );
      }

      await session.update(
        {
          status: "closed",
          endedAt: new Date(),
        },
        { transaction }
      );

      await db.waiter_requests.update(
        { status: "cancelled" },
        {
          where: {
            sessionId: session.id,
            status: { [Op.in]: ["pending", "accepted"] },
          },
          transaction,
        }
      );

      await table.update(
        {
          status: "available",
        },
        { transaction }
      );

      return {
        sessionId: session.id,
        restaurantId: session.restaurantId,
        tableId: table.id,
        tableNumber: table.tableNumber,
      };
    });

    const restaurantRoom = `restaurant:${closed.restaurantId}`;
    const sessionRoom = `${restaurantRoom}:session:${closed.sessionId}`;

    emitToRooms([sessionRoom], "session:closed", {
      sessionId: closed.sessionId,
      tableId: closed.tableId,
      status: "closed",
    });

    disconnectRoom(sessionRoom);

    emitToRooms(
      [`${restaurantRoom}:admins`, `${restaurantRoom}:waiters`],
      "waiter:cancelled",
      {
        sessionId: closed.sessionId,
        tableId: closed.tableId,
      }
    );

    emitToRooms(
      [`${restaurantRoom}:admins`, `${restaurantRoom}:waiters`],
      "table:updated",
      {
        tableId: closed.tableId,
        tableNumber: closed.tableNumber,
        status: "available",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Session closed successfully",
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

module.exports = {
  joinSession,
  getSession,
  closeSession,
};
