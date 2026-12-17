module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "users",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },

      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      phone: {
        type: DataTypes.STRING(15),
        allowNull: false,
        unique: true,
      },

      role: {
        type: DataTypes.ENUM(
          "admin",
          "waiter",
          "kitchen"
        ),
        allowNull: false,
      },

      kitchenStation: {
        type: DataTypes.ENUM(
          "main",
          "tandoor",
          "beverage",
          "dessert",
          "all"
        ),
        allowNull: true,
        defaultValue: null,
      },

      restaurantId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
      },

      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
    },
    {
      tableName: "users",
      timestamps: true,

      defaultScope: {
        attributes: {
          exclude: ["password"],
        },
      },
    }
  );

  return User;
};
