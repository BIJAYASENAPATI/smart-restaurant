module.exports = (sequelize, DataTypes) => {
  const BillOrder = sequelize.define(
    "bill_orders",
    {
      billId: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        allowNull: false,
      },

      orderId: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        allowNull: false,
        unique: true,
      },
    },
    {
      tableName: "bill_orders",
      timestamps: false,
    }
  );

  return BillOrder;
};
