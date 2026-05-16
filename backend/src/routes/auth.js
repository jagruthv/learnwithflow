const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const admin = require('../config/firebase');
const { query } = require('../config/db');
const { authenticate, revokeToken } = require('../middleware/auth');

const router = express.Router();

// ── Helper ───────────────────────────────────────────────────────────────────
function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function validateErrors(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return false;
  }
  return true;
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register',
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  async (req, res, next) => {
    if (!validateErrors(req, res)) return;
    try {
      const { name, email, password } = req.body;

      const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (exists.rows[0]) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const password_hash = await bcrypt.hash(password, 12);
      const result = await query(
        `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
         RETURNING id, name, email, role, avatar_url, created_at`,
        [name, email, password_hash]
      );

      const user = result.rows[0];
      const token = signToken(user);
      res.status(201).json({ user, token });
    } catch (err) { next(err); }
  }
);

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login',
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  async (req, res, next) => {
    if (!validateErrors(req, res)) return;
    try {
      const { email, password } = req.body;

      const result = await query(
        'SELECT id, name, email, password_hash, role, avatar_url, is_active FROM users WHERE email = $1',
        [email]
      );
      const user = result.rows[0];

      if (!user || !user.password_hash) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      if (!user.is_active) {
        return res.status(403).json({ error: 'Account deactivated' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const { password_hash, ...safeUser } = user;
      const token = signToken(safeUser);
      res.json({ user: safeUser, token });
    } catch (err) { next(err); }
  }
);

// ── POST /api/auth/google ─────────────────────────────────────────────────────
// Frontend sends the Firebase ID token after Google sign-in
router.post('/google', async (req, res, next) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'idToken required' });

    const decoded = await admin.auth().verifyIdToken(idToken);
    const { uid, email, name, picture } = decoded;

    // Upsert user based on email (since email is UNIQUE and users might sign up with email first)
    const result = await query(
      `INSERT INTO users (name, email, firebase_uid, avatar_url)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET firebase_uid = EXCLUDED.firebase_uid, name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url, updated_at = NOW()
       RETURNING id, name, email, role, avatar_url`,
      [name || email.split('@')[0], email, uid, picture]
    );

    const user = result.rows[0];
    const token = signToken(user);
    res.json({ user, token });
  } catch (err) { next(err); }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
// Revokes the JWT so it can't be reused even within its 7-day window
router.post('/logout', authenticate, async (req, res) => {
  await revokeToken(req.token);
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
