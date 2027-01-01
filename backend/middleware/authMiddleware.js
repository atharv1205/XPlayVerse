import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const ONE_DAY = 24 * 60 * 60 * 1000;

// Returns the user, or null when the token is missing, invalid, expired or its user is gone.
export const getUserFromToken = async (token) => {
  let id;
  try {
    id = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return null;
  }

  const user = await User.findById(id).select('-password');

  // The nightly cron deletes accounts by lastLogin, so people who just stay signed in must count as active.
  if (user && Date.now() - (user.lastLogin?.getTime() ?? 0) > ONE_DAY) {
    await User.updateOne({ _id: user._id }, { lastLogin: new Date() });
  }
  return user;
};

const readToken = (req) => {
  const header = req.headers.authorization;
  return req.cookies?.token || (header?.startsWith('Bearer ') ? header.slice(7) : null);
};

// For public pages that show a little more to people who are signed in.
export const optionalAuth = async (req, res, next) => {
  try {
    req.user = await getUserFromToken(readToken(req));
  } catch (err) {
    return next(err);
  }
  next();
};

const authMiddleware = (req, res, next) =>
  optionalAuth(req, res, (err) => {
    if (err) return next(err);
    if (!req.user) return res.status(401).json({ message: 'Please log in' });
    next();
  });

export default authMiddleware;
