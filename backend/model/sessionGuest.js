module.exports = (sequelize, DataTypes) => {
  const SessionGuest = sequelize.define(
    "session_guests",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      sessionId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      guestId: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true,
      },

      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "session_guests",
      timestamps: true,
    }
  );

  SessionGuest.associate = (db) => {
    SessionGuest.belongsTo(db.table_sessions, {
      foreignKey: "sessionId",
      as: "session",
      onDelete: "RESTRICT",
    });
  };

  return SessionGuest;
};
