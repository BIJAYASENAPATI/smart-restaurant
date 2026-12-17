module.exports = (sequelize, DataTypes) => {
  const OrderItem = sequelize.define(
    "order_items",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      orderId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      menuItemId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },

      quantity: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: {
          min: 1,
          max: 20,
        },
      },

      unitPrice: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },

      addonPrice: {
        type: DataTypes.DECIMAL(12, 2),
        defaultValue: 0,
        allowNull: false,
      },

      lineTotal: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },

      customization: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },

      instructions: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      kitchenStation: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      preparationTime: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 15,
      },

      sentToKitchenAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      preparationStartedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      readyAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      preparedBy: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
      },

      priority: {
        type: DataTypes.ENUM("normal", "high", "urgent"),
        allowNull: false,
        defaultValue: "normal",
      },

      status: {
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
    },
    {
      tableName: "order_items",
      timestamps: true,
    }
  );

  OrderItem.associate = (db) => {
    OrderItem.belongsTo(db.orders, {
      foreignKey: "orderId",
      as: "order",
      onDelete: "RESTRICT",
    });

    OrderItem.belongsTo(db.menu_items, {
      foreignKey: "menuItemId",
      as: "menuItem",
      onDelete: "RESTRICT",
    });
  };

  return OrderItem;
};
