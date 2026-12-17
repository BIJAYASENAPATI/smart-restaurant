const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const db = require("../db/db");
const { disconnectRoom } = require("../socket/socket");

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

const getRefreshTokenDays = () => {
  const days = Number(process.env.REFRESH_TOKEN_DAYS);
  return Number.isFinite(days) && days > 0 ? days : 7;
};

const getAccessMaxAgeMs = () => {
  const raw = process.env.JWT_EXPIRES_IN || "15m";
  const match = String(raw).match(/^(\d+)([smhd])$/i);
  if (!match) return 15 * 60 * 1000;

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
};

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: String(user.id),
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
      algorithm: "HS256",
    }
  );
};

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

const hashToken = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const refreshDays = getRefreshTokenDays();

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: getAccessMaxAgeMs(),
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: refreshDays * 24 * 60 * 60 * 1000,
  });
};

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  restaurantId: user.restaurantId,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid input",
      });
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    const user = await db.users.unscoped().findOne({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated",
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();
    const refreshDays = getRefreshTokenDays();

    await db.refresh_tokens.create({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
    });

    setAuthCookies(res, accessToken, refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.refreshToken;
    if (!incomingToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token required",
      });
    }

    const incomingHash = hashToken(incomingToken);
    const refreshDays = getRefreshTokenDays();

    const result = await db.sequelize.transaction(async (transaction) => {
      const storedToken = await db.refresh_tokens.findOne({
        where: { tokenHash: incomingHash },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });

      if (!storedToken) {
        return { errorStatus: 401, errorMessage: "Invalid refresh token" };
      }

      if (storedToken.expiresAt <= new Date()) {
        await storedToken.destroy({ transaction });
        return { errorStatus: 401, errorMessage: "Refresh token expired" };
      }

      const user = await db.users.findByPk(storedToken.userId, {
        transaction,
      });

      if (!user || !user.isActive) {
        await storedToken.destroy({ transaction });
        return { errorStatus: 401, errorMessage: "Invalid or inactive account" };
      }

      const newRefreshToken = generateRefreshToken();
      await storedToken.destroy({ transaction });
      await db.refresh_tokens.create(
        {
          userId: user.id,
          tokenHash: hashToken(newRefreshToken),
          expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
        },
        { transaction }
      );

      const newAccessToken = generateAccessToken(user);

      return {
        user,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    });

    if (result.errorStatus) {
      res.clearCookie("accessToken", cookieOptions);
      res.clearCookie("refreshToken", cookieOptions);
      return res.status(result.errorStatus).json({
        success: false,
        message: result.errorMessage,
      });
    }

    setAuthCookies(res, result.accessToken, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed",
      user: sanitizeUser(result.user),
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.refreshToken;

    if (incomingToken) {
      const tokenHash = hashToken(incomingToken);
      const storedToken = await db.refresh_tokens.findOne({
        where: { tokenHash },
      });

      if (storedToken) {
        const user = await db.users.findByPk(storedToken.userId);
        await storedToken.destroy();

        if (user) {
          disconnectRoom(
            `restaurant:${user.restaurantId}:staff-session:${tokenHash}`
          );
        }
      }
    }

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

module.exports = {
  login,
  logout,
  getMe,
  refresh,
};
