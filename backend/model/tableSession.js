module.exports = (sequelize, DataTypes) => {
  const TableSession = sequelize.define(
    "table_sessions",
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

      status: {
        type: DataTypes.ENUM("active", "closed"),
        allowNull: false,
        defaultValue: "active",
      },

      startedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },

      endedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "table_sessions",
      timestamps: true,

      indexes: [
        {
          fields: ["tableId", "status"],
        },
        {
          fields: ["restaurantId", "status"],
        },
      ],
    }
  );

  TableSession.associate = (db) => {
    TableSession.belongsTo(db.restaurant_tables, {
      foreignKey: "tableId",
      as: "table",
      onDelete: "RESTRICT",
    });

    TableSession.hasMany(db.session_guests, {
      foreignKey: "sessionId",
      as: "guests",
      onDelete: "RESTRICT",
    });
  };

  return TableSession;
};
