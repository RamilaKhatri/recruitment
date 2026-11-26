import crypto from "node:crypto";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../config/database.js";
import {
  sendPasswordReset,
  sendRegistrationConfirmation
} from "../services/emailService.js";
import { notifyHRNewCandidateRegistration } from "../services/notificationService.js";

const ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
const REMEMBER_TOKEN_EXPIRES_IN = process.env.JWT_REMEMBER_EXPIRES_IN || "30d";
const RESET_TOKEN_EXPIRES_IN = process.env.PASSWORD_RESET_EXPIRES_IN || "1h";
const REFRESH_COOKIE_NAME = "rms_refresh_token";

const durationToMs = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  const match = normalized.match(/^(\d+)(ms|s|m|h|d|w)$/);

  if (match) {
    const amount = Number(match[1]);
    const multipliers = {
      ms: 1,
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
      w: 7 * 24 * 60 * 60 * 1000
    };

    return amount * multipliers[match[2]];
  }

  if (/^\d+$/.test(normalized)) return Number(normalized) * 1000;

  return 24 * 60 * 60 * 1000;
};

const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

const generateOpaqueToken = () => crypto.randomBytes(48).toString("base64url");

const cookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
  maxAge
});

const readCookie = (req, name) => {
  const header = req.headers.cookie;

  if (!header) return null;

  const entry = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  if (!entry) return null;

  try {
    return decodeURIComponent(entry.slice(name.length + 1));
  } catch {
    return entry.slice(name.length + 1);
  }
};

const createToken = (user, expiresIn = ACCESS_TOKEN_EXPIRES_IN) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn,
    algorithm: "HS256"
  });

const publicUser = (user) => {
  const { password, ...safeUser } = user;
  return safeUser;
};

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

const passwordValidationError = (password) => {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must include a lowercase letter.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must include an uppercase letter.";
  }

  if (!/\d/.test(password)) {
    return "Password must include a number.";
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include a special character.";
  }

  return null;
};

const issueRefreshToken = async (res, userId) => {
  const maxAge = durationToMs(REMEMBER_TOKEN_EXPIRES_IN);
  const rawToken = generateOpaqueToken();

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + maxAge)
    }
  });

  res.cookie(REFRESH_COOKIE_NAME, rawToken, cookieOptions(maxAge));

  return rawToken;
};

const clearRefreshCookie = (res) =>
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions(0));

export const registerCandidate = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, phone, role } = req.body;

    if (role && role !== "CANDIDATE") {
      return res.status(400).json({
        success: false,
        message: "Public registration is only available for candidates."
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }

    const passwordError = passwordValidationError(password);

    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match."
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone ? String(phone).trim() : null,
        role: "CANDIDATE"
      }
    });

    let emailSent = false;

    try {
      const result = await sendRegistrationConfirmation({
        candidateName: user.name,
        candidateEmail: user.email
      });
      emailSent = Boolean(result?.sent ?? result);
    } catch (error) {
      console.error("Registration email error:", error.message);
    }

    try {
      await notifyHRNewCandidateRegistration(user);
    } catch (error) {
      console.error("Registration HR notification error:", error.message);
    }

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: "Candidate registered successfully. Please log in.",
      token,
      user: publicUser(user),
      emailSent
    });
  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to register candidate."
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password, remember } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const rememberSession = remember === true || remember === "true";

    if (rememberSession) {
      await issueRefreshToken(res, user.id);
    }

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: publicUser(user),
      remember: rememberSession
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log in."
    });
  }
};

export const refreshSession = async (req, res) => {
  try {
    const rawToken = readCookie(req, REFRESH_COOKIE_NAME);

    if (!rawToken) {
      return res.status(401).json({
        success: false,
        message: "No active session to restore."
      });
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { user: true }
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt.getTime() <= Date.now()
    ) {
      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again."
      });
    }

    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() }
    });

    await issueRefreshToken(res, storedToken.userId);

    return res.status(200).json({
      success: true,
      message: "Session restored.",
      token: createToken(storedToken.user),
      user: publicUser(storedToken.user)
    });
  } catch (error) {
    console.error("Session refresh error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to restore session."
    });
  }
};

export const logoutUser = async (req, res) => {
  try {
    const rawToken = readCookie(req, REFRESH_COOKIE_NAME);

    if (rawToken) {
      await prisma.refreshToken.updateMany({
        where: {
          tokenHash: hashToken(rawToken),
          revokedAt: null
        },
        data: { revokedAt: new Date() }
      });
    }

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully."
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log out."
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() }
      });

      const rawToken = generateOpaqueToken();
      const maxAge = durationToMs(RESET_TOKEN_EXPIRES_IN);

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + maxAge)
        }
      });

      const frontendUrl = (
        process.env.FRONTEND_URL || "http://localhost:5173"
      )
        .trim()
        .replace(/\/$/, "");

      try {
        await sendPasswordReset({
          candidateName: user.name,
          candidateEmail: user.email,
          resetUrl: `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`,
          expiresIn: RESET_TOKEN_EXPIRES_IN
        });
      } catch (error) {
        console.error("Password reset email error:", error.message);
      }
    }

    return res.status(200).json({
      success: true,
      message:
        "If an account exists for that email, password reset instructions have been sent."
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request."
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required."
      });
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match."
      });
    }

    const passwordError = passwordValidationError(password);

    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    const storedToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) }
    });

    if (
      !storedToken ||
      storedToken.usedAt ||
      storedToken.expiresAt.getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "This password reset link is invalid or has expired."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: storedToken.userId },
        data: { password: hashedPassword }
      }),
      prisma.passwordResetToken.update({
        where: { id: storedToken.id },
        data: { usedAt: new Date() }
      }),
      prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() }
      })
    ]);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in."
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password."
    });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    return res.status(200).json({
      success: true,
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve profile."
    });
  }
};
