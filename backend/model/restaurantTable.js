module.exports = (sequelize, DataTypes) => {
  const RestaurantTable = sequelize.define(
    "restaurant_tables",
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

      tableNumber: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: {
          min: 1,
        },
      },

      capacity: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: {
          min: 1,
          max: 50,
        },
      },

      qrToken: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true,
      },

      status: {
        type: DataTypes.ENUM(
          "available",
          "occupied",
          "reserved",
          "maintenance"
        ),
        allowNull: false,
        defaultValue: "available",
      },
    },
    {
      tableName: "restaurant_tables",
      timestamps: true,

      indexes: [
        {
          unique: true,
          fields: ["restaurantId", "tableNumber"],
        },
      ],
    }
  );

  RestaurantTable.associate = (db) => {
    RestaurantTable.hasMany(db.table_sessions, {
      foreignKey: "tableId",
      as: "sessions",
      onDelete: "RESTRICT",
    });
  };

  return RestaurantTable;
};
