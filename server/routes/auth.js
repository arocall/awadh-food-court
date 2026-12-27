import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Stall } from '../models/Stall.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { asyncHandler, parseWithSchema } from '../middleware/validate.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait a few minutes and try again.' },
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your username, email, or stall ID.'),
  password: z.string().min(1, 'Please enter your password.'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.').max(100),
});

function serializeUser(user) {
  return {
    id: user._id,
    role: user.role,
    username: user.username,
    email: user.email,
    loginId: user.loginId || null,
    stallId: user.stallId || null,
    lastLoginAt: user.lastLoginAt || null,
  };
}

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const { identifier, password } = parseWithSchema(loginSchema, req.body);

    const normalizedLower = identifier.toLowerCase();
    const normalizedUpper = identifier.toUpperCase();

    const user = await User.findOne({
      $or: [
        { username: normalizedLower },
        { email: normalizedLower },
        { loginId: normalizedUpper },
      ],
    }).select('+passwordHash');

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials. Please check and try again.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials. Please check and try again.' });
    }

    let stall = null;
    if (user.role === 'stall' && user.stallId) {
      stall = await Stall.findById(user.stallId).select('-imagePublicId');
      if (!stall) {
        return res.status(403).json({
          error: 'The stall linked to this account no longer exists. Contact the admin.',
        });
      }
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({
      user: serializeUser(user),
      stall,
    });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    let stall = null;
    if (req.user.role === 'stall' && req.user.stallId) {
      stall = await Stall.findById(req.user.stallId).select('-imagePublicId');
    }
    res.json({
      user: serializeUser(req.user),
      stall,
    });
  })
);

router.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = parseWithSchema(changePasswordSchema, req.body);

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    res.json({ ok: true, message: 'Password updated successfully.' });
  })
);

export default router;
