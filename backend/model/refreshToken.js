module.exports = (sequelize, DataTypes) => {
  const RefreshToken = sequelize.define(
    "refresh_tokens",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      tokenHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true,
      },

      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: "refresh_tokens",
      timestamps: true,
    }
  );

  RefreshToken.associate = (db) => {
    RefreshToken.belongsTo(db.users, {
      foreignKey: "userId",
      onDelete: "CASCADE",
    });
  };

  return RefreshToken;
};
