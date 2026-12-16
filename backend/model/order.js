module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define(
    "orders",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      restaurantId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      tableId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      sessionId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      guestId: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },

      orderNumber: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },

      idempotencyKey: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },

      subtotal: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },

      taxRate: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
      },

      tax: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },

      totalAmount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },

      instructions: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      orderStatus: {
        type: DataTypes.ENUM(
          "pending",
          "confirmed",
          "sent_to_kitchen",
          "preparing",
          "ready",
          "served",
          "completed",
          "cancelled"
        ),
        defaultValue: "pending",
        allowNull: false,
      },

      paymentStatus: {
        type: DataTypes.ENUM(
          "unpaid",
          "partially_paid",
          "paid",
          "refunded"
        ),
        defaultValue: "unpaid",
        allowNull: false,
      },

      cancellationReason: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
    },
    {
      tableName: "orders",
      timestamps: true,

      indexes: [
        {
          fields: ["restaurantId", "orderStatus"],
        },
        {
          fields: ["sessionId"],
        },
        {
          unique: true,
          fields: ["sessionId", "guestId", "idempotencyKey"],
        },
      ],
    }
  );

  Order.associate = (db) => {
    Order.hasMany(db.order_items, {
      foreignKey: "orderId",
      as: "items",
      onDelete: "RESTRICT",
    });

    Order.belongsTo(db.restaurant_tables, {
      foreignKey: "tableId",
      as: "table",
      onDelete: "RESTRICT",
    });

    Order.belongsTo(db.table_sessions, {
      foreignKey: "sessionId",
      as: "session",
      onDelete: "RESTRICT",
    });

    Order.belongsTo(db.session_guests, {
      foreignKey: "guestId",
      targetKey: "guestId",
      as: "guest",
      onDelete: "RESTRICT",
    });
  };

  return Order;
};
