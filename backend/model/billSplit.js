module.exports = (sequelize, DataTypes) => {
  const BillSplit = sequelize.define(
    "bill_splits",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      billId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      guestId: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      guestName: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      amount: {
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

      assignedItems: {
        type: DataTypes.JSON,
        allowNull: true,
      },

      status: {
        type: DataTypes.ENUM("unpaid", "partially_paid", "paid"),
        defaultValue: "unpaid",
        allowNull: false,
      },
    },
    {
      tableName: "bill_splits",
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ["billId", "guestId"],
        },
      ],
    }
  );

  BillSplit.associate = (db) => {
    BillSplit.belongsTo(db.bills, {
      foreignKey: "billId",
      as: "bill",
      onDelete: "CASCADE",
    });
  };

  return BillSplit;
};
