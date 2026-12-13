require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("../db/db");

const createAdmin = async () => {
  try {
    await db.connectDB();

    const email = process.env.ADMIN_EMAIL
      ?.trim()
      .toLowerCase();

    const password = process.env.ADMIN_PASSWORD;

    if (
      !email ||
      !password ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error("Invalid admin credentials configuration");
    }

    const existingAdmin = await db.users.findOne({
      where: { email },
    });

    if (existingAdmin) {
      console.log("Account already exists");
      return;
    }

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    await db.users.create({
      name: process.env.ADMIN_NAME,
      email,
      password: hashedPassword,
      phone: process.env.ADMIN_PHONE,
      role: "admin",
      restaurantId: 1,
      isActive: true,
    });

    console.log("Admin created successfully");

  } catch (error) {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;

  } finally {
    await db.sequelize.close();
  }
};

createAdmin();