const { Op } = require("sequelize");
const db = require("../db/db");
const { emitToRooms } = require("../socket/socket");

const WaiterRequest = db.waiter_requests;
const TableSession = db.table_sessions;

const requestTypes = [
  "drinking_water",
  "call_waiter",
  "extra_plates",
  "cleaning",
  "request_bill",
  "other",
];

const parsePositiveId = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const createWaiterRequest = async (req, res) => {
  try {
    const { requestType, message } = req.body;
    const { restaurantId, tableId, sessionId, guestId } = req.guest;

    if (!requestTypes.includes(requestType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request type",
      });
    }

    if (
      message != null &&
      (typeof message !== "string" || message.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request message",
      });
    }

    if (requestType === "other" && !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please describe your request",
      });
    }

    const result = await db.sequelize.transaction(async (transaction) => {
      const session = await TableSession.findOne({
        where: {
          id: sessionId,
          restaurantId,
          tableId,
          status: "active",
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!session) {
        return { sessionClosed: true };
      }

      const existingRequest = await WaiterRequest.findOne({
        where: {
          restaurantId,
          sessionId,
          guestId,
          requestType,
          status: {
            [Op.in]: ["pending", "accepted"],
          },
        },
        transaction,
      });

      if (existingRequest) {
        return { duplicate: true };
      }

      const request = await WaiterRequest.create(
        {
          restaurantId,
          tableId,
          sessionId,
          guestId,
          requestType,
          message: message?.trim() || null,
          status: "pending",
        },
        { transaction }
      );

      return { request };
    });

    if (result.sessionClosed) {
      return res.status(403).json({
        success: false,
        message: "Dining session is closed",
      });
    }

    if (result.duplicate) {
      return res.status(409).json({
        success: false,
        message: "You already have an active request",
      });
    }

    const request = result.request;
    const room = `restaurant:${restaurantId}`;

    emitToRooms(
      [`${room}:waiters`, `${room}:admins`, `${room}:guest:${guestId}`],
      "waiter:called",
      {
        requestId: request.id,
        tableId,
        requestType,
        status: request.status,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Waiter request sent successfully",
      data: request,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to create waiter request",
    });
  }
};

const getAllWaiterRequests = async (req, res) => {
  try {
    const { restaurantId } = req.user;
    const { status } = req.query;

    const where = {
      restaurantId,
    };

    const allowedStatuses = ["pending", "accepted", "resolved", "cancelled"];

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter",
        });
      }

      where.status = status;
    }

    const requests = await WaiterRequest.findAll({
      where,
      include: [
        {
          association: "table",
          attributes: ["id", "tableNumber"],
        },
        {
          association: "waiter",
          attributes: ["id", "name"],
        },
      ],
      order: [["requestedAt", "DESC"]],
      limit: 100,
    });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch requests",
    });
  }
};

const getMyWaiterRequests = async (req, res) => {
  try {
    const { restaurantId, sessionId, guestId } = req.guest;

    const requests = await WaiterRequest.findAll({
      where: {
        restaurantId,
        sessionId,
        guestId,
      },
      include: [
        {
          association: "waiter",
          attributes: ["id", "name"],
        },
      ],
      order: [["requestedAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your requests",
    });
  }
};

const acceptWaiterRequest = async (req, res) => {
  try {
    const requestId = parsePositiveId(req.params.id);
    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }

    const { restaurantId, id: waiterId } = req.user;

    const result = await db.sequelize.transaction(async (transaction) => {
      const request = await WaiterRequest.findOne({
        where: {
          id: requestId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        return { notFound: true };
      }

      if (request.status !== "pending") {
        return { conflict: `Request is already ${request.status}` };
      }

      await request.update(
        {
          status: "accepted",
          assignedWaiter: waiterId,
          acceptedAt: new Date(),
        },
        { transaction }
      );

      const updated = await WaiterRequest.findByPk(request.id, {
        include: [
          {
            association: "table",
            attributes: ["id", "tableNumber"],
          },
          {
            association: "waiter",
            attributes: ["id", "name"],
          },
        ],
        transaction,
      });

      return { request: updated };
    });

    if (result.notFound) {
      return res.status(404).json({
        success: false,
        message: "Waiter request not found",
      });
    }

    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message: result.conflict,
      });
    }

    const updated = result.request;
    const room = `restaurant:${restaurantId}`;

    emitToRooms(
      [
        `${room}:waiters`,
        `${room}:admins`,
        `${room}:guest:${updated.guestId}`,
      ],
      "waiter:accepted",
      {
        requestId: updated.id,
        tableId: updated.tableId,
        assignedWaiter: updated.assignedWaiter,
        status: updated.status,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Request accepted successfully",
      data: updated,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to accept request",
    });
  }
};

const resolveWaiterRequest = async (req, res) => {
  try {
    const requestId = parsePositiveId(req.params.id);
    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }

    const { restaurantId, id: userId, role } = req.user;

    const result = await db.sequelize.transaction(async (transaction) => {
      const request = await WaiterRequest.findOne({
        where: {
          id: requestId,
          restaurantId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        return { notFound: true };
      }

      if (request.status !== "accepted") {
        return {
          conflict: "Only accepted requests can be marked resolved",
        };
      }

      if (role !== "admin" && request.assignedWaiter !== userId) {
        return {
          forbidden: "Only the assigned waiter can resolve this request",
        };
      }

      await request.update(
        {
          status: "resolved",
          resolvedAt: new Date(),
        },
        { transaction }
      );

      const updated = await WaiterRequest.findByPk(request.id, {
        include: [
          {
            association: "table",
            attributes: ["id", "tableNumber"],
          },
          {
            association: "waiter",
            attributes: ["id", "name"],
          },
        ],
        transaction,
      });

      return { request: updated };
    });

    if (result.notFound) {
      return res.status(404).json({
        success: false,
        message: "Waiter request not found",
      });
    }

    if (result.forbidden) {
      return res.status(403).json({
        success: false,
        message: result.forbidden,
      });
    }

    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message: result.conflict,
      });
    }

    const updated = result.request;
    const room = `restaurant:${restaurantId}`;

    emitToRooms(
      [
        `${room}:waiters`,
        `${room}:admins`,
        `${room}:guest:${updated.guestId}`,
      ],
      "waiter:resolved",
      {
        requestId: updated.id,
        tableId: updated.tableId,
        assignedWaiter: updated.assignedWaiter,
        status: updated.status,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Request resolved successfully",
      data: updated,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to resolve request",
    });
  }
};

module.exports = {
  createWaiterRequest,
  getAllWaiterRequests,
  getMyWaiterRequests,
  acceptWaiterRequest,
  resolveWaiterRequest,
};
