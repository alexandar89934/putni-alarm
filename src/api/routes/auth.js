const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../../db');
const config = require('../../config');

const router = express.Router();

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dana
  secure: process.env.NODE_ENV === 'production',
};

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email i lozinka su obavezni.' });

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());

  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Pogrešan email ili lozinka.' });
  }

  if (!bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Pogrešan email ili lozinka.' });
  }

  const token = jwt.sign({ userId: user.id, email: user.email }, config.jwtSecret, { expiresIn: '30d' });
  res.cookie('token', token, COOKIE_OPTS);
  res.json({ success: true });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const token = req.cookies?.token;
  if (!token) return res.json({ user: null });

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = getDb().prepare('SELECT id, email, phone, notify_sms, notify_viber, notify_email, created_at FROM users WHERE id = ?').get(payload.userId);
    res.json({ user: user || null });
  } catch {
    res.clearCookie('token');
    res.json({ user: null });
  }
});

module.exports = router;