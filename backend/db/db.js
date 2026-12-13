require("dotenv").config();

const { Sequelize } = require("sequelize");

const fs = require("fs");
const path = require("path");

// Create Sequelize instance
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: process.env.DB_DIALECT || "mysql",
    port: Number(process.env.DB_PORT) || 3306,
    logging: false,
    dialectOptions: {
      allowPublicKeyRetrieval: true,
    },
  }
);

// Create DB object container
const db = {};

// Dynamically load all models
const modelsDir = path.join(__dirname, "../model");

fs.readdirSync(modelsDir)
  .filter((file) => file.endsWith(".js"))
  .forEach((file) => {
    const model = require(path.join(modelsDir, file))(
      sequelize,
      Sequelize.DataTypes
    );

    db[model.name] = model;
  });

// Set up model associations
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// Database connection
const connectDB = async () => {
  await sequelize.authenticate();

  console.log("✅ Database connected successfully");

  // Create missing tables
  await sequelize.sync();

  console.log("✅ Models synchronized successfully");
};

db.sequelize = sequelize;
db.Sequelize = Sequelize;
db.connectDB = connectDB;

module.exports = db;