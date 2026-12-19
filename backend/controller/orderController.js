const crypto = require("crypto");
const { z } = require("zod");
const db = require("../db/db");
const { emitToRooms } = require("../socket/socket");

const Order = db.orders;
const OrderItem = db.order_items;
const MenuItem = db.menu_items;

const STATUS_SEQUENCE = [
  "pending",
  "confirmed",
  "sent_to_kitchen",
  "preparing",
  "ready",
  "served",
  "completed",
];

const allowedTransitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["sent_to_kitchen", "cancelled"],
  sent_to_kitchen: ["preparing"],
  preparing: ["ready"],
  ready: ["served"],
  served: ["completed"],
  completed: [],
  cancelled: [],
};

const statusPermissions = {
  confirmed: ["admin", "waiter"],
  sent_to_kitchen: ["admin", "waiter"],
  preparing: ["kitchen"],
  ready: ["kitchen"],
  served: ["admin", "waiter"],
  completed: ["admin", "waiter"],
};

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const orderSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            menuItemId: z.number().int().positive(),
            quantity: z.number().int().min(1).max(20),
            customization: z
              .array(z.string().min(1).max(100))
              .max(30)
              .default([]),
            instructions: z.string().trim().max(500).default(""),
          })
          .strict()
      )
      .min(1)
      .max(50),

    instructions: z.string().trim().max(500).default(""),
  })
  .strict();

const cancelSchema = z
  .object({
    reason: z.string().trim().min(2, "Cancellation reason is required").max(500),
  })
  .strict();

const buildAvailableOptions = (food) => {
  const options = [];

  if (Array.isArray(food.customizations)) {
    for (const group of food.customizations) {
      for (const opt of group.options || []) {
        options.push({
          id: String(opt.id),
          groupId: String(group.id),
          groupName: group.name,
          name: opt.name,
          price: Number(opt.extraPrice || 0),
          isAvailable: true,
        });
      }
    }
  }

  if (Array.isArray(food.addOns)) {
    for (const addOn of food.addOns) {
      options.push({
        id: String(addOn.id),
        groupId: "addon",
        groupName: "Add-on",
        name: addOn.name,
        price: Number(addOn.price || 0),
        isAvailable: addOn.isAvailable !== false,
      });
    }
  }

  return options;
};

const createOrder = async (req, res, next) => {
  try {
    const parsed = orderSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid order details",
      });
    }

    const idempotencyKey = req.get("Idempotency-Key");

    if (!idempotencyKey || !/^[a-zA-Z0-9-]{16,64}$/.test(idempotencyKey)) {
      return res.status(400).json({
        success: false,
        message: "Valid Idempotency-Key required",
      });
    }

    const { restaurantId, tableId, sessionId, guestId } = req.guest;

    const result = await db.sequelize.transaction(async (transaction) => {
      const table = await db.restaurant_tables.findOne({
        where: {
          id: tableId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const session = await db.table_sessions.findOne({
        where: {
          id: sessionId,
          tableId,
          restaurantId,
          status: "active",
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!table || !session) {
        throw Object.assign(new Error("Dining session is closed"), {
          status: 409,
        });
      }

      const existingBill = await db.bills.findOne({
        where: {
          restaurantId,
          sessionId,
        },
        transaction,
      });

      if (existingBill) {
        throw Object.assign(
          new Error("Billing has started. New orders are not allowed."),
          { status: 409 }
        );
      }

      const existingOrder = await Order.findOne({
        where: {
          sessionId,
          guestId,
          idempotencyKey,
        },
        include: [{ model: OrderItem, as: "items" }],
        transaction,
      });

      if (existingOrder) {
        return {
          order: existingOrder,
          reused: true,
        };
      }

      let subtotalPaise = 0;
      const orderItems = [];

      const requestedItems = [...parsed.data.items].sort(
        (a, b) => a.menuItemId - b.menuItemId
      );

      for (const requested of requestedItems) {
        const food = await MenuItem.findOne({
          where: {
            id: requested.menuItemId,
            restaurantId,
            isAvailable: true,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!food) {
          throw Object.assign(new Error("A food item is unavailable"), {
            status: 409,
          });
        }

        const category = await db.categories.findOne({
          where: {
            id: food.categoryId,
            restaurantId,
            isActive: true,
          },
          transaction,
        });

        if (!category) {
          throw Object.assign(new Error("Food category unavailable"), {
            status: 409,
          });
        }

        const unitPricePaise = Math.round(Number(food.price) * 100);
        const availableOptions = buildAvailableOptions(food);
        const selectedIds = [...new Set(requested.customization)];

        const selectedOptions = selectedIds.map((id) =>
          availableOptions.find(
            (option) =>
              option.id === String(id) && option.isAvailable !== false
          )
        );

        if (selectedOptions.some((option) => !option)) {
          throw Object.assign(new Error("Invalid customization option"), {
            status: 400,
          });
        }

        const addonPaise = selectedOptions.reduce(
          (sum, option) => sum + Math.round(Number(option.price) * 100),
          0
        );

        const lineTotalPaise =
          (unitPricePaise + addonPaise) * requested.quantity;

        subtotalPaise += lineTotalPaise;

        orderItems.push({
          menuItemId: food.id,
          name: food.name,
          quantity: requested.quantity,
          unitPrice: unitPricePaise / 100,
          addonPrice: addonPaise / 100,
          lineTotal: lineTotalPaise / 100,
          customization: selectedOptions,
          instructions: requested.instructions,
          kitchenStation: food.kitchenStation || "main",
          preparationTime: food.preparationTime || 15,
          priority: "normal",
          status: "pending",
        });
      }

      const taxRate = Number(process.env.RESTAURANT_TAX_RATE ?? 5);

      if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
        throw new Error("Invalid tax configuration");
      }

      const taxPaise = Math.round((subtotalPaise * taxRate) / 100);
      const totalPaise = subtotalPaise + taxPaise;
      const orderNumber = `ORD-${crypto.randomUUID()}`;

      const order = await Order.create(
        {
          restaurantId,
          tableId,
          sessionId,
          guestId,
          orderNumber,
          idempotencyKey,
          subtotal: subtotalPaise / 100,
          taxRate,
          tax: taxPaise / 100,
          totalAmount: totalPaise / 100,
          instructions: parsed.data.instructions,
          orderStatus: "pending",
          paymentStatus: "unpaid",
        },
        { transaction }
      );

      const items = await OrderItem.bulkCreate(
        orderItems.map((item) => ({
          ...item,
          orderId: order.id,
        })),
        { transaction }
      );

      return {
        order: {
          ...order.toJSON(),
          items,
        },
        reused: false,
      };
    });

    if (!result.reused) {
      const order = result.order;
      const restaurantRoom = `restaurant:${order.restaurantId}`;

      emitToRooms(
        [
          `${restaurantRoom}:admins`,
          `${restaurantRoom}:waiters`,
          `${restaurantRoom}:guest:${order.guestId}`,
        ],
        "order:created",
        {
          orderId: order.id,
          orderNumber: order.orderNumber,
          tableId: order.tableId,
          sessionId: order.sessionId,
          orderStatus: order.orderStatus,
          createdAt: order.createdAt,
        }
      );
    }

    return res.status(result.reused ? 200 : 201).json({
      success: true,
      message: "Order placed successfully",
      order: result.order,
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

const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;

    const where = {
      restaurantId: req.user.restaurantId,
    };

    if (status !== undefined && status !== "") {
      if (![...STATUS_SEQUENCE, "cancelled"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status filter",
        });
      }
      where.orderStatus = status;
    }

    const orders = await Order.findAll({
      where,

      include: [
        {
          model: OrderItem,
          as: "items",
        },
        {
          model: db.restaurant_tables,
          as: "table",
          attributes: ["tableNumber"],
        },
        {
          model: db.session_guests,
          as: "guest",
          attributes: ["name"],
        },
      ],

      order: [["createdAt", "DESC"]],
      limit: 100,
    });

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      where: {
        id,
        restaurantId: req.user.restaurantId,
      },

      include: [
        {
          model: OrderItem,
          as: "items",
        },
        {
          model: db.restaurant_tables,
          as: "table",
          attributes: ["tableNumber"],
        },
        {
          model: db.session_guests,
          as: "guest",
          attributes: ["name"],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

const getSessionOrders = async (req, res, next) => {
  try {
    if (String(req.guest.sessionId) !== req.params.sessionId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const orders = await Order.findAll({
      where: {
        restaurantId: req.guest.restaurantId,
        sessionId: req.guest.sessionId,
        guestId: req.guest.guestId,
      },

      include: [
        {
          model: OrderItem,
          as: "items",
        },
      ],

      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

const getGuestOrderById = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      where: {
        id,
        restaurantId: req.guest.restaurantId,
        sessionId: req.guest.sessionId,
        guestId: req.guest.guestId,
      },

      include: [
        {
          model: OrderItem,
          as: "items",
        },
        {
          model: db.restaurant_tables,
          as: "table",
          attributes: ["tableNumber"],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const { status } = req.body;
    if (!status || !statusPermissions[status]) {
      return res.status(400).json({
        success: false,
        message: "Invalid target order status",
      });
    }

    if (!statusPermissions[status].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Permission denied",
      });
    }

    const updatedOrder = await db.sequelize.transaction(async (transaction) => {
      const order = await Order.findOne({
        where: {
          id,
          restaurantId: req.user.restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { status: 404 });
      }

      if (!allowedTransitions[order.orderStatus]?.includes(status)) {
        throw Object.assign(new Error("Invalid order status transition"), {
          status: 409,
        });
      }

      const items = await OrderItem.findAll({
        where: {
          orderId: order.id,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      for (const item of items) {
        if (item.status === "cancelled") continue;

        if (
          req.user.role === "kitchen" &&
          req.user.kitchenStation !== "all" &&
          item.kitchenStation !== req.user.kitchenStation
        ) {
          throw Object.assign(new Error("Station access denied"), {
            status: 403,
          });
        }

        if (!allowedTransitions[item.status]?.includes(status)) {
          throw Object.assign(
            new Error("Order items are not ready for this transition"),
            { status: 409 }
          );
        }

        await item.update(
          {
            status,
            ...(status === "sent_to_kitchen" && {
              sentToKitchenAt: new Date(),
            }),
            ...(status === "preparing" && {
              preparationStartedAt: new Date(),
            }),
            ...(status === "ready" && {
              readyAt: new Date(),
            }),
          },
          { transaction }
        );
      }

      await order.update({ orderStatus: status }, { transaction });

      return Order.findByPk(order.id, {
        include: [
          { model: OrderItem, as: "items" },
          {
            model: db.restaurant_tables,
            as: "table",
            attributes: ["tableNumber"],
          },
          { model: db.session_guests, as: "guest", attributes: ["name"] },
        ],
        transaction,
      });
    });

    const restaurantRoom = `restaurant:${updatedOrder.restaurantId}`;
    const baseRooms = [
      `${restaurantRoom}:admins`,
      `${restaurantRoom}:waiters`,
      `${restaurantRoom}:guest:${updatedOrder.guestId}`,
    ];

    if (updatedOrder.orderStatus === "confirmed") {
      emitToRooms(baseRooms, "order:confirmed", {
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        orderStatus: "confirmed",
      });
    } else if (updatedOrder.orderStatus === "sent_to_kitchen") {
      const kitchenStations = [
        ...new Set(
          (updatedOrder.items || []).map((item) => item.kitchenStation)
        ),
      ];
      const kitchenRooms = kitchenStations.map(
        (station) => `${restaurantRoom}:kitchen:${station}`
      );

      emitToRooms(
        [...kitchenRooms, `${restaurantRoom}:kitchen:all`, ...baseRooms],
        "order:kitchen",
        {
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          tableId: updatedOrder.tableId,
          orderStatus: "sent_to_kitchen",
        }
      );
    } else {
      const kitchenStations = [
        ...new Set(
          (updatedOrder.items || []).map((item) => item.kitchenStation)
        ),
      ];
      const kitchenRooms = kitchenStations.map(
        (station) => `${restaurantRoom}:kitchen:${station}`
      );

      emitToRooms(
        [...baseRooms, ...kitchenRooms, `${restaurantRoom}:kitchen:all`],
        "order:updated",
        {
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          orderStatus: updatedOrder.orderStatus,
        }
      );

      if (updatedOrder.orderStatus === "ready") {
        emitToRooms(baseRooms, "order:ready", {
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          tableId: updatedOrder.tableId,
          orderStatus: "ready",
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Order status updated",
      order: updatedOrder,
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

const updateItemStatus = async (req, res, next) => {
  try {
    const orderId = parsePositiveId(req.params.id);
    const itemId = parsePositiveId(req.params.itemId);

    if (!orderId || !itemId) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or item ID",
      });
    }

    const { status } = req.body;
    if (!status || !statusPermissions[status]) {
      return res.status(400).json({
        success: false,
        message: "Invalid target item status",
      });
    }

    if (!statusPermissions[status].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Permission denied",
      });
    }

    const updatedOrder = await db.sequelize.transaction(async (transaction) => {
      const order = await Order.findOne({
        where: {
          id: orderId,
          restaurantId: req.user.restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { status: 404 });
      }

      const items = await OrderItem.findAll({
        where: { orderId: order.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const targetItem = items.find((it) => it.id === itemId);
      if (!targetItem) {
        throw Object.assign(new Error("Order item not found"), { status: 404 });
      }

      if (
        req.user.role === "kitchen" &&
        req.user.kitchenStation !== "all" &&
        targetItem.kitchenStation !== req.user.kitchenStation
      ) {
        throw Object.assign(new Error("Station access denied"), {
          status: 403,
        });
      }

      if (!allowedTransitions[targetItem.status]?.includes(status)) {
        throw Object.assign(new Error("Invalid item status transition"), {
          status: 409,
        });
      }

      await targetItem.update({ status }, { transaction });

      // Recalculate parent order status from the least-advanced non-cancelled item
      const activeStatuses = items
        .filter((it) => it.status !== "cancelled")
        .map((it) => (it.id === itemId ? status : it.status));

      if (activeStatuses.length > 0) {
        let minIndex = STATUS_SEQUENCE.length - 1;
        for (const s of activeStatuses) {
          const idx = STATUS_SEQUENCE.indexOf(s);
          if (idx !== -1 && idx < minIndex) {
            minIndex = idx;
          }
        }
        const nextOrderStatus = STATUS_SEQUENCE[minIndex];
        if (nextOrderStatus !== order.orderStatus) {
          await order.update({ orderStatus: nextOrderStatus }, { transaction });
        }
      }

      return Order.findByPk(order.id, {
        include: [
          { model: OrderItem, as: "items" },
          {
            model: db.restaurant_tables,
            as: "table",
            attributes: ["tableNumber"],
          },
          { model: db.session_guests, as: "guest", attributes: ["name"] },
        ],
        transaction,
      });
    });

    const restaurantRoom = `restaurant:${updatedOrder.restaurantId}`;
    const kitchenStations = [
      ...new Set(
        (updatedOrder.items || []).map((item) => item.kitchenStation)
      ),
    ];
    const kitchenRooms = kitchenStations.map(
      (station) => `${restaurantRoom}:kitchen:${station}`
    );
    const baseRooms = [
      `${restaurantRoom}:admins`,
      `${restaurantRoom}:waiters`,
      `${restaurantRoom}:guest:${updatedOrder.guestId}`,
    ];

    emitToRooms(
      [...baseRooms, ...kitchenRooms, `${restaurantRoom}:kitchen:all`],
      "order:updated",
      {
        orderId: updatedOrder.id,
        orderStatus: updatedOrder.orderStatus,
      }
    );

    if (updatedOrder.orderStatus === "ready") {
      emitToRooms(baseRooms, "order:ready", {
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        tableId: updatedOrder.tableId,
        orderStatus: "ready",
      });
    }

    res.status(200).json({
      success: true,
      message: "Order item status updated",
      order: updatedOrder,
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

const cancelOrder = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const parsed = cancelSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message:
          parsed.error.issues[0]?.message || "Cancellation reason is required",
      });
    }

    const { reason } = parsed.data;

    const cancelledOrder = await db.sequelize.transaction(async (transaction) => {
      const order = await Order.findOne({
        where: {
          id,
          restaurantId: req.user.restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { status: 404 });
      }

      if (order.paymentStatus !== "unpaid") {
        throw Object.assign(
          new Error("Paid orders require a refund workflow"),
          { status: 409 }
        );
      }

      if (!["pending", "confirmed"].includes(order.orderStatus)) {
        throw Object.assign(
          new Error("Order cannot be cancelled once preparation starts"),
          { status: 409 }
        );
      }

      const items = await OrderItem.findAll({
        where: { orderId: order.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      for (const item of items) {
        if (item.status !== "cancelled") {
          await item.update({ status: "cancelled" }, { transaction });
        }
      }

      await order.update(
        {
          orderStatus: "cancelled",
          cancellationReason: reason,
        },
        { transaction }
      );

      return Order.findByPk(order.id, {
        include: [
          { model: OrderItem, as: "items" },
          {
            model: db.restaurant_tables,
            as: "table",
            attributes: ["tableNumber"],
          },
          { model: db.session_guests, as: "guest", attributes: ["name"] },
        ],
        transaction,
      });
    });

    const restaurantRoom = `restaurant:${cancelledOrder.restaurantId}`;
    emitToRooms(
      [
        `${restaurantRoom}:admins`,
        `${restaurantRoom}:waiters`,
        `${restaurantRoom}:guest:${cancelledOrder.guestId}`,
      ],
      "order:updated",
      {
        orderId: cancelledOrder.id,
        orderNumber: cancelledOrder.orderNumber,
        orderStatus: cancelledOrder.orderStatus,
      }
    );

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order: cancelledOrder,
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

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  getSessionOrders,
  getGuestOrderById,
  updateOrderStatus,
  updateItemStatus,
  cancelOrder,
};
