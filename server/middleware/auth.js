import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export const AUTH_COOKIE_NAME = 'royal_auth';
const TOKEN_TTL = '7d';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function signAuthToken(user) {
  if (!env.jwtSecret) {
    const err = new Error('Server JWT_SECRET is not configured.');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      stallId: user.stallId ? String(user.stallId) : null,
    },
    env.jwtSecret,
    { expiresIn: TOKEN_TTL }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  });
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    if (!env.jwtSecret) {
      return res.status(500).json({ error: 'Server authentication secret is not configured.' });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash');

    if (!user || !user.isActive) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session expired or account disabled. Please sign in again.' });
    }

    req.user = user;
    next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

/**
 * Strictly scopes Stall Owner requests to their own assigned stallId.
 */
export function requireStallOwner(req, res, next) {
  if (!req.user || req.user.role !== 'stall') {
    return res.status(403).json({ error: 'Stall owner access required.' });
  }
  if (!req.user.stallId) {
    return res.status(403).json({ error: 'No stall is assigned to this account. Contact the administrator.' });
  }
  req.stallId = req.user.stallId;
  next();
}
