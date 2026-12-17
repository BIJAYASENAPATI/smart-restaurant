module.exports = (sequelize, DataTypes) => {
  const MenuItem = sequelize.define(
    "menu_items",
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

      categoryId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },

      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
          min: 0,
        },
      },

      image: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },

      imagePublicId: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },

      foodType: {
        type: DataTypes.ENUM("veg", "non-veg"),
        allowNull: false,
      },

      ingredients: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },

      allergens: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },

      spiceLevel: {
        type: DataTypes.ENUM(
          "none",
          "mild",
          "medium",
          "spicy"
        ),
        defaultValue: "mild",
        allowNull: false,
      },

      preparationTime: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 15,
      },

      kitchenStation: {
        type: DataTypes.ENUM(
          "main",
          "tandoor",
          "beverage",
          "dessert"
        ),
        allowNull: false,
        defaultValue: "main",
      },

      customizations: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },

      addOns: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },

      isAvailable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "menu_items",
      timestamps: true,

      indexes: [
        {
          unique: true,
          fields: [
            "restaurantId",
            "categoryId",
            "name",
          ],
        },
        {
          fields: ["restaurantId", "isAvailable"],
        },
      ],
    }
  );

  MenuItem.associate = (db) => {
    MenuItem.belongsTo(db.categories, {
      foreignKey: "categoryId",
      as: "category",
      onDelete: "RESTRICT",
    });
  };

  return MenuItem;
};
