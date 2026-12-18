module.exports = (sequelize, DataTypes) => {
  const WaiterRequest = sequelize.define(
    "waiter_requests",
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
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      requestType: {
        type: DataTypes.ENUM(
          "drinking_water",
          "call_waiter",
          "extra_plates",
          "cleaning",
          "request_bill",
          "other"
        ),
        allowNull: false,
      },

      message: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },

      assignedWaiter: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        defaultValue: null,
      },

      status: {
        type: DataTypes.ENUM("pending", "accepted", "resolved", "cancelled"),
        defaultValue: "pending",
        allowNull: false,
      },

      requestedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false,
      },

      acceptedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      resolvedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "waiter_requests",
      timestamps: true,
      indexes: [
        {
          fields: ["restaurantId", "status"],
        },
        {
          fields: ["sessionId", "status"],
        },
        {
          fields: ["assignedWaiter", "status"],
        },
      ],
    }
  );

  WaiterRequest.associate = (db) => {
    WaiterRequest.belongsTo(db.restaurant_tables, {
      foreignKey: "tableId",
      as: "table",
      onDelete: "RESTRICT",
    });

    WaiterRequest.belongsTo(db.table_sessions, {
      foreignKey: "sessionId",
      as: "session",
      onDelete: "RESTRICT",
    });

    WaiterRequest.belongsTo(db.users, {
      foreignKey: "assignedWaiter",
      as: "waiter",
      onDelete: "SET NULL",
    });
  };

  return WaiterRequest;
};
