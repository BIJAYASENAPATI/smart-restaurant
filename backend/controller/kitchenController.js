const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const { emitToRooms } = require("../socket/socket");

const Order = db.orders;
const OrderItem = db.order_items;
const User = db.users;

const ALLOWED_STATIONS = [
  "main",
  "tandoor",
  "beverage",
  "dessert",
  "all",
];

const prioritySchema = z
  .object({
    priority: z.enum(["normal", "high", "urgent"]),
  })
  .strict();

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const getKitchenAccess = async (req) => {
  const staff = await User.findOne({
    where: {
      id: req.user.id,
      restaurantId: req.user.restaurantId,
      isActive: true,
    },
  });

  if (!staff) {
    throw Object.assign(new Error("Staff access denied"), { status: 403 });
  }

  if (staff.role === "admin") {
    return {
      staff,
      station: "all",
    };
  }

  if (
    staff.role !== "kitchen" ||
    !ALLOWED_STATIONS.includes(staff.kitchenStation)
  ) {
    throw Object.assign(new Error("Kitchen access denied"), { status: 403 });
  }

  return {
    staff,
    station: staff.kitchenStation,
  };
};

const synchronizeOrderStatus = async (order, transaction) => {
  const items = await OrderItem.findAll({
    where: {
      orderId: order.id,
      status: {
        [Op.ne]: "cancelled",
      },
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!items.length) {
    return order.orderStatus;
  }

  const allReady = items.every((item) => item.status === "ready");
  const hasStarted = items.some(
    (item) => item.status === "preparing" || item.status === "ready"
  );

  let newStatus = order.orderStatus;
  if (allReady) {
    newStatus = "ready";
  } else if (hasStarted) {
    newStatus = "preparing";
  } else {
    newStatus = "sent_to_kitchen";
  }

  if (newStatus !== order.orderStatus) {
    await order.update({ orderStatus: newStatus }, { transaction });
  }

  return newStatus;
};

const getKitchenOrders = async (req, res, next) => {
  try {
    const access = await getKitchenAccess(req);
    const { station } = req.query;

    if (station && !ALLOWED_STATIONS.includes(station)) {
      return res.status(400).json({
        success: false,
        message: "Invalid kitchen station",
      });
    }

    if (
      access.station !== "all" &&
      station &&
      station !== access.station
    ) {
      return res.status(403).json({
        success: false,
        message: "Station access denied",
      });
    }

    const itemWhere = {
      status: {
        [Op.in]: ["sent_to_kitchen", "preparing", "ready"],
      },
    };

    if (access.station !== "all") {
      itemWhere.kitchenStation = access.station;
    } else if (station && station !== "all") {
      itemWhere.kitchenStation = station;
    }

    const orders = await Order.findAll({
      where: {
        restaurantId: access.staff.restaurantId,
        orderStatus: {
          [Op.in]: ["sent_to_kitchen", "preparing", "ready"],
        },
      },

      attributes: [
        "id",
        "orderNumber",
        "orderStatus",
        "instructions",
        "createdAt",
      ],

      include: [
        {
          model: OrderItem,
          as: "items",
          where: itemWhere,
          required: true,
          attributes: [
            "id",
            "name",
            "quantity",
            "customization",
            "instructions",
            "kitchenStation",
            "preparationTime",
            "sentToKitchenAt",
            "preparationStartedAt",
            "readyAt",
            "priority",
            "status",
          ],
        },
        {
          model: db.restaurant_tables,
          as: "table",
          attributes: ["id", "tableNumber"],
        },
      ],

      order: [["createdAt", "ASC"]],
    });

    res.status(200).json({
      success: true,
      station: access.station,
      count: orders.length,
      orders,
    });
  } catch (error) {
    if ([400, 403].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

const getKitchenOrderById = async (req, res, next) => {
  try {
    const access = await getKitchenAccess(req);
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const itemWhere =
      access.station !== "all" ? { kitchenStation: access.station } : undefined;

    const order = await Order.findOne({
      where: {
        id,
        restaurantId: access.staff.restaurantId,
        orderStatus: {
          [Op.in]: ["sent_to_kitchen", "preparing", "ready"],
        },
      },
      attributes: [
        "id",
        "orderNumber",
        "orderStatus",
        "instructions",
        "createdAt",
      ],
      include: [
        {
          model: OrderItem,
          as: "items",
          ...(itemWhere && { where: itemWhere }),
          required: true,
          attributes: [
            "id",
            "name",
            "quantity",
            "customization",
            "instructions",
            "kitchenStation",
            "preparationTime",
            "sentToKitchenAt",
            "preparationStartedAt",
            "readyAt",
            "priority",
            "status",
          ],
        },
        {
          model: db.restaurant_tables,
          as: "table",
          attributes: ["id", "tableNumber"],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Kitchen order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    if ([400, 403, 404].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

const getKitchenStats = async (req, res, next) => {
  try {
    const access = await getKitchenAccess(req);
    const { station } = req.query;

    if (station && !ALLOWED_STATIONS.includes(station)) {
      return res.status(400).json({
        success: false,
        message: "Invalid kitchen station",
      });
    }

    if (
      access.station !== "all" &&
      station &&
      station !== access.station
    ) {
      return res.status(403).json({
        success: false,
        message: "Station access denied",
      });
    }

    const itemWhere = {
      status: {
        [Op.in]: ["sent_to_kitchen", "preparing", "ready"],
      },
    };

    if (access.station !== "all") {
      itemWhere.kitchenStation = access.station;
    } else if (station && station !== "all") {
      itemWhere.kitchenStation = station;
    }

    const items = await OrderItem.findAll({
      where: itemWhere,
      include: [
        {
          model: Order,
          as: "order",
          required: true,
          where: {
            restaurantId: access.staff.restaurantId,
            orderStatus: {
              [Op.in]: ["sent_to_kitchen", "preparing", "ready"],
            },
          },
          attributes: ["id", "createdAt"],
        },
      ],
      attributes: [
        "id",
        "orderId",
        "status",
        "preparationTime",
        "sentToKitchenAt",
        "createdAt",
      ],
    });

    const now = Date.now();
    const newOrderIds = new Set();
    const preparingOrderIds = new Set();
    const readyOrderIds = new Set();
    const delayedOrderIds = new Set();

    for (const item of items) {
      if (item.status === "sent_to_kitchen") newOrderIds.add(item.orderId);
      if (item.status === "preparing") preparingOrderIds.add(item.orderId);
      if (item.status === "ready") readyOrderIds.add(item.orderId);

      if (["sent_to_kitchen", "preparing"].includes(item.status)) {
        const started = new Date(
          item.sentToKitchenAt || item.createdAt
        ).getTime();
        const elapsedMinutes = (now - started) / 60000;
        if (elapsedMinutes > Number(item.preparationTime || 15)) {
          delayedOrderIds.add(item.orderId);
        }
      }
    }

    res.status(200).json({
      success: true,
      station: access.station,
      stats: {
        newOrders: newOrderIds.size,
        preparingOrders: preparingOrderIds.size,
        readyOrders: readyOrderIds.size,
        delayedOrders: delayedOrderIds.size,
      },
    });
  } catch (error) {
    if ([400, 403].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

const updateKitchenItem = async (req, res, next, targetStatus) => {
  try {
    const access = await getKitchenAccess(req);
    const itemId = parsePositiveId(req.params.id);

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    const expectedStatus =
      targetStatus === "preparing" ? "sent_to_kitchen" : "preparing";

    const result = await db.sequelize.transaction(async (transaction) => {
      const itemReference = await OrderItem.findByPk(itemId, {
        attributes: ["id", "orderId"],
        transaction,
      });

      if (!itemReference) {
        throw Object.assign(new Error("Order item not found"), { status: 404 });
      }

      // Lock the parent order first
      const order = await Order.findOne({
        where: {
          id: itemReference.orderId,
          restaurantId: access.staff.restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { status: 404 });
      }

      if (
        !["sent_to_kitchen", "preparing", "ready"].includes(order.orderStatus)
      ) {
        throw Object.assign(new Error("Order is not active in kitchen"), {
          status: 409,
        });
      }

      const item = await OrderItem.findOne({
        where: {
          id: itemId,
          orderId: order.id,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!item) {
        throw Object.assign(new Error("Item not found"), { status: 404 });
      }

      if (
        access.station !== "all" &&
        item.kitchenStation !== access.station
      ) {
        throw Object.assign(new Error("Station access denied"), {
          status: 403,
        });
      }

      if (item.status === targetStatus) {
        return {
          item,
          orderStatus: order.orderStatus,
          changed: false,
        };
      }

      if (item.status !== expectedStatus) {
        throw Object.assign(new Error("Invalid preparation status"), {
          status: 409,
        });
      }

      const previousOrderStatus = order.orderStatus;

      const updates = {
        status: targetStatus,
      };

      if (targetStatus === "preparing") {
        updates.preparationStartedAt = new Date();
        updates.preparedBy = access.staff.id;
      }

      if (targetStatus === "ready") {
        updates.readyAt = new Date();
      }

      await item.update(updates, { transaction });

      const orderStatus = await synchronizeOrderStatus(order, transaction);

      return {
        item,
        orderStatus,
        previousOrderStatus,
        orderId: order.id,
        orderNumber: order.orderNumber,
        restaurantId: order.restaurantId,
        guestId: order.guestId,
        tableId: order.tableId,
        changed: true,
      };
    });

    if (result.changed) {
      const restaurantRoom = `restaurant:${result.restaurantId}`;

      emitToRooms(
        [
          `${restaurantRoom}:admins`,
          `${restaurantRoom}:waiters`,
          `${restaurantRoom}:guest:${result.guestId}`,
          `${restaurantRoom}:kitchen:${result.item.kitchenStation}`,
          `${restaurantRoom}:kitchen:all`,
        ],
        "order:updated",
        {
          orderId: result.orderId,
          itemId: result.item.id,
          itemStatus: result.item.status,
          orderStatus: result.orderStatus,
        }
      );

      if (
        result.orderStatus === "ready" &&
        result.previousOrderStatus !== "ready"
      ) {
        emitToRooms(
          [
            `${restaurantRoom}:admins`,
            `${restaurantRoom}:waiters`,
            `${restaurantRoom}:guest:${result.guestId}`,
          ],
          "order:ready",
          {
            orderId: result.orderId,
            orderNumber: result.orderNumber,
            tableId: result.tableId,
            orderStatus: "ready",
          }
        );
      }
    }

    res.status(200).json({
      success: true,
      message:
        targetStatus === "preparing"
          ? "Cooking started successfully"
          : "Food marked ready successfully",
      item: result.item,
      orderStatus: result.orderStatus,
    });
  } catch (error) {
    if ([400, 403, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

const startCooking = (req, res, next) =>
  updateKitchenItem(req, res, next, "preparing");

const markItemReady = (req, res, next) =>
  updateKitchenItem(req, res, next, "ready");

const updatePriority = async (req, res, next) => {
  try {
    const access = await getKitchenAccess(req);
    const itemId = parsePositiveId(req.params.id);

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    const parsed = prioritySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Priority must be normal, high, or urgent",
      });
    }

    const item = await db.sequelize.transaction(async (transaction) => {
      const targetItem = await OrderItem.findByPk(itemId, { transaction });
      if (!targetItem) {
        throw Object.assign(new Error("Order item not found"), { status: 404 });
      }

      const order = await Order.findOne({
        where: {
          id: targetItem.orderId,
          restaurantId: access.staff.restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { status: 404 });
      }

      if (
        !["pending", "confirmed", "sent_to_kitchen", "preparing"].includes(
          order.orderStatus
        )
      ) {
        throw Object.assign(
          new Error("Cannot change priority for completed or cancelled orders"),
          { status: 409 }
        );
      }

      await targetItem.update(
        { priority: parsed.data.priority },
        { transaction }
      );

      return targetItem;
    });

    res.status(200).json({
      success: true,
      message: "Item priority updated",
      item,
    });
  } catch (error) {
    if ([400, 403, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

module.exports = {
  getKitchenOrders,
  getKitchenOrderById,
  getKitchenStats,
  startCooking,
  markItemReady,
  updatePriority,
};
