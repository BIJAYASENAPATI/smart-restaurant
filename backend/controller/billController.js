const { randomUUID } = require("crypto");
const { Op } = require("sequelize");
const { z } = require("zod");
const db = require("../db/db");
const { emitToRooms } = require("../socket/socket");
const {
  toPaise,
  assertPaise,
  splitEqually,
  allocateProportionally,
} = require("../utils/billingUtils");
const generateInvoice = require("../utils/invoiceGenerator");

const Bill = db.bills;
const BillOrder = db.bill_orders;
const BillSplit = db.bill_splits;
const Order = db.orders;
const TableSession = db.table_sessions;
const SessionGuest = db.session_guests;

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const billIncludes = [
  {
    association: "table",
    attributes: ["id", "tableNumber"],
  },
  {
    association: "orders",
    through: {
      attributes: [],
    },
    include: [
      {
        association: "items",
      },
    ],
  },
  {
    association: "splits",
  },
];

const splitFullOrEqualSchema = z
  .object({
    splitType: z.enum(["full", "equal"]),
    guestIds: z.array(z.string().min(1)).min(1),
  })
  .strict();

const splitItemWiseSchema = z
  .object({
    splitType: z.literal("item_wise"),
    allocations: z
      .array(
        z
          .object({
            guestId: z.string().min(1),
            items: z
              .array(
                z
                  .object({
                    orderItemId: z.number().int().positive(),
                    quantity: z.number().int().positive(),
                  })
                  .strict()
              )
              .min(1),
          })
          .strict()
      )
      .min(1),
  })
  .strict();

const buildGuestShares = (bill, splitType, selectedGuests) => {
  const total = assertPaise(bill.grandTotal);

  if (!selectedGuests.length) {
    throw Object.assign(new Error("Select at least one guest"), {
      status: 400,
    });
  }

  if (
    new Set(selectedGuests.map((g) => g.guestId)).size !==
    selectedGuests.length
  ) {
    throw Object.assign(new Error("Duplicate guests"), { status: 400 });
  }

  let amounts;

  if (splitType === "full") {
    if (selectedGuests.length !== 1) {
      throw Object.assign(new Error("Select exactly one paying guest"), {
        status: 400,
      });
    }
    amounts = [total];
  } else if (splitType === "equal") {
    amounts = splitEqually(total, selectedGuests.length);
  } else {
    throw Object.assign(new Error("Invalid split type"), { status: 400 });
  }

  return selectedGuests.map((guest, index) => ({
    billId: bill.id,
    guestId: guest.guestId,
    guestName: guest.name,
    amount: amounts[index],
    paidAmount: 0,
    remainingAmount: amounts[index],
    assignedItems: null,
    status: amounts[index] === 0 ? "paid" : "unpaid",
  }));
};

const attachSessionGuests = async (bill) => {
  if (!bill) return null;

  const sessionGuests = await SessionGuest.findAll({
    where: { sessionId: bill.sessionId },
    attributes: ["id", "guestId", "name", "joinedAt"],
    order: [
      ["joinedAt", "ASC"],
      ["id", "ASC"],
    ],
  });

  return {
    ...bill.toJSON(),
    sessionGuests,
  };
};

const generateBill = async (req, res) => {
  try {
    const sessionId = parsePositiveId(req.body?.sessionId);
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Valid sessionId is required",
      });
    }

    const { restaurantId } = req.user;

    const result = await db.sequelize.transaction(async (transaction) => {
      const session = await TableSession.findOne({
        where: {
          id: sessionId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!session) {
        return { error: "Session not found", code: 404 };
      }

      const existingBill = await Bill.findOne({
        where: {
          sessionId,
          restaurantId,
        },
        transaction,
      });

      if (existingBill) {
        return { bill: existingBill, existing: true };
      }

      if (session.status !== "active") {
        return { error: "Session is not active", code: 409 };
      }

      const orders = await Order.findAll({
        where: {
          restaurantId,
          sessionId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const validOrders = orders.filter(
        (order) => order.orderStatus !== "cancelled"
      );

      if (!validOrders.length) {
        return { error: "No valid orders found", code: 400 };
      }

      const unfinished = validOrders.some(
        (order) => !["served", "completed"].includes(order.orderStatus)
      );

      if (unfinished) {
        return { error: "Some orders are not completed", code: 409 };
      }

      const subtotal = validOrders.reduce(
        (sum, order) => sum + toPaise(order.subtotal),
        0
      );
      const tax = validOrders.reduce(
        (sum, order) => sum + toPaise(order.tax),
        0
      );
      const grandTotal = validOrders.reduce(
        (sum, order) => sum + toPaise(order.totalAmount),
        0
      );
      const discount = subtotal + tax - grandTotal;

      assertPaise(subtotal);
      assertPaise(tax);
      assertPaise(grandTotal);
      assertPaise(discount);

      const taxRateNum = Number(
        validOrders[0].taxRate ?? process.env.RESTAURANT_TAX_RATE ?? 5
      );
      const taxRateBps = Math.round(taxRateNum * 100);

      const bill = await Bill.create(
        {
          restaurantId,
          sessionId,
          tableId: session.tableId,
          billNumber: `BILL-${randomUUID().slice(0, 8).toUpperCase()}`,
          subtotal,
          taxRateBps,
          tax,
          discount,
          grandTotal,
          paidAmount: 0,
          remainingAmount: grandTotal,
          splitType: "full",
          status: grandTotal === 0 ? "paid" : "unpaid",
        },
        { transaction }
      );

      await BillOrder.bulkCreate(
        validOrders.map((order) => ({
          billId: bill.id,
          orderId: order.id,
        })),
        { transaction }
      );

      return { bill, existing: false };
    });

    if (result.error) {
      return res.status(result.code).json({
        success: false,
        message: result.error,
      });
    }

    if (!result.existing) {
      const room = `restaurant:${restaurantId}`;
      emitToRooms(
        [
          `${room}:admins`,
          `${room}:waiters`,
          `${room}:session:${sessionId}`,
        ],
        "bill:generated",
        {
          billId: result.bill.id,
          sessionId,
          tableId: result.bill.tableId,
          grandTotal: result.bill.grandTotal,
        }
      );
    }

    return res.status(result.existing ? 200 : 201).json({
      success: true,
      data: result.bill,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to generate bill",
    });
  }
};

const getAllBills = async (req, res) => {
  try {
    const { restaurantId } = req.user;
    const { status } = req.query;

    const where = { restaurantId };
    if (status && status !== "all") {
      if (!["unpaid", "partially_paid", "paid", "cancelled"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid bill status filter",
        });
      }
      where.status = status;
    }

    const bills = await Bill.findAll({
      where,
      include: [
        {
          association: "table",
          attributes: ["id", "tableNumber"],
        },
        {
          association: "splits",
          attributes: ["id", "guestId", "guestName", "amount", "status"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 100,
    });

    return res.status(200).json({
      success: true,
      data: bills,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch bills",
    });
  }
};

const getBillById = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID",
      });
    }

    const where = {
      id,
      restaurantId: req.user ? req.user.restaurantId : req.guest.restaurantId,
    };

    if (req.guest) {
      where.sessionId = req.guest.sessionId;
    }

    const bill = await Bill.findOne({
      where,
      include: billIncludes,
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    const data = await attachSessionGuests(bill);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch bill",
    });
  }
};

const getBillBySession = async (req, res) => {
  try {
    const sessionId = parsePositiveId(req.params.sessionId);
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID",
      });
    }

    if (req.guest && req.guest.sessionId !== sessionId) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const restaurantId = req.user
      ? req.user.restaurantId
      : req.guest.restaurantId;

    const bill = await Bill.findOne({
      where: {
        sessionId,
        restaurantId,
      },
      include: billIncludes,
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    const data = await attachSessionGuests(bill);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch session bill",
    });
  }
};

const splitBill = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID",
      });
    }

    const restaurantId = req.user
      ? req.user.restaurantId
      : req.guest.restaurantId;

    const splitType = req.body?.splitType;
    let parsed;

    if (splitType === "item_wise") {
      parsed = splitItemWiseSchema.safeParse(req.body);
    } else {
      parsed = splitFullOrEqualSchema.safeParse(req.body);
    }

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid split configuration",
      });
    }

    const result = await db.sequelize.transaction(async (transaction) => {
      const where = { id, restaurantId };
      if (req.guest) {
        where.sessionId = req.guest.sessionId;
      }

      const bill = await Bill.findOne({
        where,
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!bill) {
        throw Object.assign(new Error("Bill not found"), { status: 404 });
      }

      if (Number(bill.paidAmount) > 0 || bill.status !== "unpaid") {
        throw Object.assign(
          new Error("Cannot change split after payment has started"),
          { status: 409 }
        );
      }

      const sessionGuests = await SessionGuest.findAll({
        where: { sessionId: bill.sessionId },
        transaction,
      });

      const guestMap = new Map(sessionGuests.map((g) => [g.guestId, g]));

      let splitRows;

      if (parsed.data.splitType === "item_wise") {
        const { allocations } = parsed.data;

        if (
          new Set(allocations.map((a) => a.guestId)).size !== allocations.length
        ) {
          throw Object.assign(new Error("Duplicate guest in allocations"), {
            status: 400,
          });
        }

        const billedOrders = await bill.getOrders({
          include: [{ association: "items" }],
          transaction,
        });

        const orderItemMap = new Map();
        for (const order of billedOrders) {
          for (const item of order.items || []) {
            if (item.status !== "cancelled") {
              orderItemMap.set(item.id, item);
            }
          }
        }

        const allocatedQtyByItem = new Map();
        const guestAllocations = [];

        for (const alloc of allocations) {
          const guest = guestMap.get(alloc.guestId);
          if (!guest) {
            throw Object.assign(
              new Error("Selected guest does not belong to this session"),
              { status: 400 }
            );
          }

          let guestSubtotal = 0;
          const assignedItems = [];

          for (const entry of alloc.items) {
            const orderItem = orderItemMap.get(entry.orderItemId);
            if (!orderItem) {
              throw Object.assign(
                new Error("Order item does not belong to this bill"),
                { status: 400 }
              );
            }

            const prevQty = allocatedQtyByItem.get(entry.orderItemId) || 0;
            const newQty = prevQty + entry.quantity;
            if (newQty > orderItem.quantity) {
              throw Object.assign(
                new Error(`Over-allocated quantity for ${orderItem.name}`),
                { status: 400 }
              );
            }
            allocatedQtyByItem.set(entry.orderItemId, newQty);

            const lineTotalPaise = toPaise(orderItem.lineTotal);
            const perUnitBase = Math.floor(lineTotalPaise / orderItem.quantity);
            const remainder = lineTotalPaise % orderItem.quantity;

            let itemAmount = perUnitBase * entry.quantity;
            if (prevQty < remainder) {
              const extraUnits = Math.min(entry.quantity, remainder - prevQty);
              itemAmount += extraUnits;
            }

            guestSubtotal += itemAmount;
            assignedItems.push({
              orderItemId: orderItem.id,
              name: orderItem.name,
              quantity: entry.quantity,
              amount: itemAmount,
            });
          }

          guestAllocations.push({
            guest,
            subtotal: guestSubtotal,
            assignedItems,
          });
        }

        for (const [itemId, orderItem] of orderItemMap.entries()) {
          const allocated = allocatedQtyByItem.get(itemId) || 0;
          if (allocated !== orderItem.quantity) {
            throw Object.assign(
              new Error(
                `All quantities of ${orderItem.name} must be allocated`
              ),
              { status: 400 }
            );
          }
        }

        const guestSubtotals = guestAllocations.map((g) => g.subtotal);
        const guestTaxes = allocateProportionally(
          Number(bill.tax),
          guestSubtotals
        );
        const guestDiscounts = allocateProportionally(
          Number(bill.discount),
          guestSubtotals
        );

        splitRows = guestAllocations.map((g, idx) => {
          const amount = assertPaise(
            g.subtotal + guestTaxes[idx] - guestDiscounts[idx]
          );

          return {
            billId: bill.id,
            guestId: g.guest.guestId,
            guestName: g.guest.name,
            amount,
            paidAmount: 0,
            remainingAmount: amount,
            assignedItems: g.assignedItems,
            status: amount === 0 ? "paid" : "unpaid",
          };
        });
      } else {
        const selectedGuests = parsed.data.guestIds.map((gId) => {
          const guest = guestMap.get(gId);
          if (!guest) {
            throw Object.assign(
              new Error("Selected guest does not belong to this session"),
              { status: 400 }
            );
          }
          return guest;
        });

        splitRows = buildGuestShares(bill, parsed.data.splitType, selectedGuests);
      }

      await BillSplit.destroy({
        where: {
          billId: bill.id,
          paidAmount: 0,
        },
        transaction,
      });

      const createdSplits = await BillSplit.bulkCreate(splitRows, {
        transaction,
      });

      await bill.update(
        { splitType: parsed.data.splitType },
        { transaction }
      );

      return {
        billId: bill.id,
        sessionId: bill.sessionId,
        restaurantId: bill.restaurantId,
        splitType: parsed.data.splitType,
        grandTotal: Number(bill.grandTotal),
        splits: createdSplits,
      };
    });

    const room = `restaurant:${result.restaurantId}`;
    emitToRooms(
      [
        `${room}:admins`,
        `${room}:waiters`,
        `${room}:session:${result.sessionId}`,
      ],
      "bill:split",
      {
        billId: result.billId,
        splitType: result.splitType,
      }
    );

    return res.status(200).json({
      success: true,
      data: {
        billId: result.billId,
        splitType: result.splitType,
        grandTotal: result.grandTotal,
        splits: result.splits,
      },
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to split bill",
    });
  }
};

const downloadInvoice = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID",
      });
    }

    const where = {
      id,
      restaurantId: req.user ? req.user.restaurantId : req.guest.restaurantId,
    };

    if (req.guest) {
      where.sessionId = req.guest.sessionId;
    }

    const bill = await Bill.findOne({
      where,
      include: billIncludes,
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    const items = [];
    for (const order of bill.orders || []) {
      for (const item of order.items || []) {
        if (item.status !== "cancelled") {
          items.push({
            name: item.name,
            quantity: item.quantity,
            lineTotalPaise: toPaise(item.lineTotal),
          });
        }
      }
    }

    const restaurant = {
      name: process.env.RESTAURANT_NAME || "DineSync Smart Restaurant",
    };

    generateInvoice(bill, restaurant, items, res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to generate invoice",
      });
    }
  }
};

module.exports = {
  generateBill,
  getAllBills,
  getBillById,
  getBillBySession,
  splitBill,
  downloadInvoice,
};
