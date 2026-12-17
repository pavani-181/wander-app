import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../services/emailService.js";

function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

const COOKIE_OPTS_ACCESS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 15 * 60 * 1000, // 15 min
};

const COOKIE_OPTS_REFRESH = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

function signAccess(id) {
  return jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
  });
}

function signRefresh(id) {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d",
  });
}

function clientUrl() {
  return process.env.CLIENT_URL || "http://localhost:5173";
}

// POST /api/auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "Email already in use" });
    }

    // Generate a 6-digit OTP
    const otp = generateOTP();

    const user = await User.create({
      name,
      email,
      password,
      verificationToken: otp,
      verificationExpires: new Date(Date.now() + OTP_EXPIRY_MS),
      isVerified: false,
    });

    // Send verification OTP email
    try {
      await sendVerificationEmail(user.email, otp);
    } catch (mailErr) {
      console.error("Failed to send verification email:", mailErr.message);
    }

    res.status(201).json({
      message: "Account created. Check your email to verify your account.",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.isBanned) {
      return res.status(403).json({ message: "Account banned" });
    }

    // Allow login but flag unverified status so frontend can show banner
    const accessToken = signAccess(user._id);
    const refreshToken = signRefresh(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    res
      .cookie("access_token", accessToken, COOKIE_OPTS_ACCESS)
      .cookie("refresh_token", refreshToken, COOKIE_OPTS_REFRESH)
      .json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          bio: user.bio,
          role: user.role,
          isVerified: user.isVerified,
        },
      });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
export async function logout(req, res, next) {
  try {
    const token = req.cookies?.refresh_token;
    if (token) {
      const user = await User.findOne({ refreshToken: token });
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
    }
    res
      .clearCookie("access_token")
      .clearCookie("refresh_token")
      .json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh-token
export async function refreshToken(req, res, next) {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) return res.status(401).json({ message: "No refresh token" });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ message: "Refresh token reuse detected" });
    }

    const newAccess = signAccess(user._id);
    const newRefresh = signRefresh(user._id);
    user.refreshToken = newRefresh;
    await user.save();

    res
      .cookie("access_token", newAccess, COOKIE_OPTS_ACCESS)
      .cookie("refresh_token", newRefresh, COOKIE_OPTS_REFRESH)
      .json({ message: "Token refreshed" });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
export async function getMe(req, res) {
  const u = req.user;
  res.json({
    user: {
      id: u._id,
      name: u.name,
      email: u.email,
      avatar: u.avatar,
      bio: u.bio,
      role: u.role,
      isVerified: u.isVerified,
    },
  });
}

// POST /api/auth/verify-email
export async function verifyEmail(req, res, next) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      verificationToken: otp,
      verificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    if (user.isVerified) {
      return res.json({ message: "Email already verified" });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationExpires = null;
    await user.save();

    res.json({ message: "Email verified successfully! You can now log in." });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/resend-verification
export async function resendVerification(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return 200 to avoid user enumeration
    if (user && !user.isVerified) {
      const otp = generateOTP();
      user.verificationToken = otp;
      user.verificationExpires = new Date(Date.now() + OTP_EXPIRY_MS);
      await user.save();

      try {
        await sendVerificationEmail(user.email, otp);
      } catch (mailErr) {
        console.error("Failed to resend verification email:", mailErr.message);
      }
    }

    res.json({ message: "If that email is registered and unverified, a new code was sent." });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/forgot-password
export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    // Always return 200 to avoid user enumeration
    if (user) {
      const token = jwt.sign({ id: user._id }, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "1h",
      });
      user.resetPasswordToken = token;
      user.resetPasswordExpires = new Date(Date.now() + 3600000);
      await user.save();

      const resetUrl = `${clientUrl()}/reset-password/${token}`;
      try {
        await sendPasswordResetEmail(user.email, resetUrl);
      } catch (mailErr) {
        // Log but don't expose email errors to client
        console.error("Failed to send reset email:", mailErr.message);
      }
    }
    res.json({ message: "If that email exists, a reset link was sent." });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password/:token
export async function resetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const { password } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findOne({
      _id: decoded.id,
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }
    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.json({ message: "Password reset successfully" });
  } catch (err) {
    next(err);
  }
}
