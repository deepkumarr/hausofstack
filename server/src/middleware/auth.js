import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { sendError } from '../utils/response.js';

export const AUTH_COOKIE_NAME = 'hos_admin_token';
export const CSRF_COOKIE_NAME = 'hos_csrf_token';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function setAuthCookies(res, token) {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const common = {
    sameSite: env.isProd ? 'strict' : 'lax',
    secure: env.isProd,
    path: '/',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...common,
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...common,
    httpOnly: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return csrfToken;
}

export function clearAuthCookies(res) {
  const common = {
    sameSite: env.isProd ? 'strict' : 'lax',
    secure: env.isProd,
    path: '/',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
  res.clearCookie(AUTH_COOKIE_NAME, { ...common, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...common, httpOnly: false });
}

export function issueCsrfCookie(req, res) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, token, {
      sameSite: env.isProd ? 'strict' : 'lax',
      secure: env.isProd,
      httpOnly: false,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
    });
  }
  return token;
}

export async function requireAdminAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return sendError(res, 'Authentication required', 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      clearAuthCookies(res);
      return sendError(res, 'Session expired or invalid token', 401);
    }

    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user || !user.isActive || user.role !== 'admin') {
      clearAuthCookies(res);
      return sendError(res, 'Admin access denied', 403);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireCsrf(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return sendError(res, 'Invalid or missing CSRF token', 403);
  }

  return next();
}
