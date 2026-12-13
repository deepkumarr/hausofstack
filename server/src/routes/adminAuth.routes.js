import express from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import {
  clearAuthCookies,
  issueCsrfCookie,
  requireAdminAuth,
  requireCsrf,
  setAuthCookies,
  signAuthToken,
} from '../middleware/auth.js';
import { loginRateLimiter } from '../middleware/rateLimiters.js';
import { validateBody } from '../middleware/validate.js';
import { logActivity } from '../utils/activity.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

router.get('/csrf', (req, res) => {
  const csrfToken = issueCsrfCookie(req, res);
  return sendSuccess(res, { csrfToken });
});

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', loginRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const user = await User.findOne({ email });

    if (!user || !user.isActive) {
      return sendError(res, 'Invalid email or password', 401);
    }

    if (user.isLocked()) {
      const minutesLeft = Math.max(
        1,
        Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000)
      );
      return sendError(
        res,
        `Account temporarily locked due to failed attempts. Try again in ${minutesLeft} minute(s).`,
        423
      );
    }

    const matched = await user.comparePassword(req.body.password);
    if (!matched) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }
      await user.save();

      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - user.failedLoginAttempts);
      const message =
        remaining === 0
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid email or password. ${remaining} attempt(s) remaining before lockout.`;
      return sendError(res, message, 401);
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user);
    const csrfToken = setAuthCookies(res, token);

    await logActivity({
      user,
      action: 'login',
      entity: 'User',
      entityId: user._id,
      summary: `Admin ${user.email} signed in`,
    });

    return sendSuccess(
      res,
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
          lastLoginAt: user.lastLoginAt,
        },
        csrfToken,
      },
      'Signed in successfully'
    );
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAdminAuth, requireCsrf, async (req, res) => {
  await logActivity({
    user: req.user,
    action: 'logout',
    entity: 'User',
    entityId: req.user._id,
    summary: `Admin ${req.user.email} signed out`,
  });
  clearAuthCookies(res);
  return sendSuccess(res, null, 'Logged out');
});

router.get('/me', requireAdminAuth, (req, res) => {
  const csrfToken = issueCsrfCookie(req, res);
  return sendSuccess(res, { user: req.user, csrfToken });
});

const profileSchema = z.object({
  name: z.string().min(2).max(120),
  bio: z.string().max(500).optional().default(''),
  avatarUrl: z.string().max(500).optional().default(''),
});

router.put(
  '/profile',
  requireAdminAuth,
  requireCsrf,
  validateBody(profileSchema),
  async (req, res, next) => {
    try {
      const updated = await User.findByIdAndUpdate(
        req.user._id,
        {
          name: req.body.name,
          bio: req.body.bio,
          avatarUrl: req.body.avatarUrl,
        },
        { new: true }
      ).select('-passwordHash');

      await logActivity({
        user: req.user,
        action: 'update',
        entity: 'User',
        entityId: req.user._id,
        summary: `Updated profile for ${req.user.email}`,
      });

      return sendSuccess(res, updated, 'Profile updated');
    } catch (err) {
      return next(err);
    }
  }
);

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

router.put(
  '/change-password',
  requireAdminAuth,
  requireCsrf,
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id);
      const ok = await user.comparePassword(req.body.currentPassword);
      if (!ok) {
        return sendError(res, 'Current password is incorrect', 400);
      }

      user.passwordHash = await User.hashPassword(req.body.newPassword);
      await user.save();

      await logActivity({
        user: req.user,
        action: 'update',
        entity: 'User',
        entityId: user._id,
        summary: `Changed password for ${user.email}`,
      });

      return sendSuccess(res, null, 'Password updated successfully');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
