module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define(
    "categories",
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

      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      image: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },

      imagePublicId: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },

      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
    },
    {
      tableName: "categories",
      timestamps: true,

      indexes: [
        {
          unique: true,
          fields: ["restaurantId", "name"],
        },
      ],
    }
  );

  Category.associate = (db) => {
    Category.hasMany(db.menu_items, {
      foreignKey: "categoryId",
      as: "menuItems",
      onDelete: "RESTRICT",
    });
  };

  return Category;
};
