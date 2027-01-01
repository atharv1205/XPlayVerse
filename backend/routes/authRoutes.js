import crypto from 'crypto';
import express from 'express';
import passport from 'passport';
import { hasGoogle } from '../config/passportGoogle.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { ownUser } from '../utils/publicUser.js';
import { startSession } from '../utils/session.js';

const router = express.Router();

const stateCookie = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth/google'
});

router.use('/auth/google', (req, res, next) =>
  hasGoogle() ? next() : res.status(503).json({ message: 'Google login is not available right now' })
);

router.get('/auth/google', (req, res, next) => {
  // Google sends this value back. The callback only accepts it in the browser that started the login.
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('oauth_state', state, { ...stateCookie(), maxAge: 10 * 60 * 1000 });
  passport.authenticate('google', { scope: ['profile', 'email'], state })(req, res, next);
});

router.get('/auth/google/callback', (req, res, next) => {
  const frontend = process.env.FRONTEND_URL;
  const expected = req.cookies.oauth_state;
  res.clearCookie('oauth_state', stateCookie());
  if (!expected || req.query.state !== expected) {
    return res.redirect(`${frontend}/login?error=oauth_failed`);
  }

  passport.authenticate('google', { session: false }, (err, user) => {
    if (err) console.error('Google OAuth error:', err.message);
    if (err || !user) return res.redirect(`${frontend}/login?error=oauth_failed`);

    startSession(res, user);
    return res.redirect(`${frontend}/auth/success`);
  })(req, res, next);
});

router.get('/me', authMiddleware, (req, res) => res.json({ user: ownUser(req.user) }));

export default router;
