module.exports = (sequelize, DataTypes) => {
  const Bill = sequelize.define(
    "bills",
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

      sessionId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
      },

      tableId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      billNumber: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },

      subtotal: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      taxRateBps: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      tax: {
        type: DataTypes.BIGINT,
        defaultValue: 0,
        allowNull: false,
      },

      discount: {
        type: DataTypes.BIGINT,
        defaultValue: 0,
        allowNull: false,
      },

      grandTotal: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      paidAmount: {
        type: DataTypes.BIGINT,
        defaultValue: 0,
        allowNull: false,
      },

      remainingAmount: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      splitType: {
        type: DataTypes.ENUM("full", "equal", "item_wise"),
        defaultValue: "full",
        allowNull: false,
      },

      status: {
        type: DataTypes.ENUM("unpaid", "partially_paid", "paid", "cancelled"),
        defaultValue: "unpaid",
        allowNull: false,
      },

      generatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false,
      },
    },
    {
      tableName: "bills",
      timestamps: true,
      indexes: [
        {
          fields: ["restaurantId", "status"],
        },
      ],
    }
  );

  Bill.associate = (db) => {
    Bill.belongsTo(db.restaurant_tables, {
      foreignKey: "tableId",
      as: "table",
      onDelete: "RESTRICT",
    });

    Bill.belongsTo(db.table_sessions, {
      foreignKey: "sessionId",
      as: "session",
      onDelete: "RESTRICT",
    });

    Bill.hasMany(db.bill_splits, {
      foreignKey: "billId",
      as: "splits",
      onDelete: "CASCADE",
    });

    Bill.belongsToMany(db.orders, {
      through: db.bill_orders,
      foreignKey: "billId",
      otherKey: "orderId",
      as: "orders",
    });
  };

  return Bill;
};
