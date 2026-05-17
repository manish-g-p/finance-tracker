const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const pool    = require('../db/connection');

// Default categories created for every new user
const DEFAULT_CATEGORIES = [
  { name: 'Salary',        type: 'income',  color: '#10b981', icon: '💼' },
  { name: 'Freelance',     type: 'income',  color: '#06b6d4', icon: '💻' },
  { name: 'Investments',   type: 'income',  color: '#8b5cf6', icon: '📈' },
  { name: 'Food & Dining', type: 'expense', color: '#f59e0b', icon: '🍔' },
  { name: 'Transport',     type: 'expense', color: '#3b82f6', icon: '🚗' },
  { name: 'Shopping',      type: 'expense', color: '#ec4899', icon: '🛍️' },
  { name: 'Utilities',     type: 'expense', color: '#64748b', icon: '💡' },
  { name: 'Health',        type: 'expense', color: '#ef4444', icon: '🏥' },
  { name: 'Entertainment', type: 'expense', color: '#f97316', icon: '🎬' },
  { name: 'Education',     type: 'expense', color: '#14b8a6', icon: '📚' },
];

// ── POST /api/auth/register ───────────────────────────────────
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields are required.' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  try {
    // Check duplicate email
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(409).json({ error: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 12);

    // Insert user
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashed]
    );
    const userId = result.insertId;

    // Seed default categories
    const catValues = DEFAULT_CATEGORIES.map(c => [userId, c.name, c.type, c.color, c.icon]);
    await pool.query(
      'INSERT INTO categories (user_id, name, type, color, icon) VALUES ?',
      [catValues]
    );

    // Create a default bank account
    await pool.query(
      'INSERT INTO accounts (user_id, name, type, balance) VALUES (?, ?, ?, ?)',
      [userId, 'Main Account', 'bank', 0.00]
    );

    const token = jwt.sign(
      { id: userId, email, name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: { id: userId, name, email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0)
      return res.status(401).json({ error: 'Invalid email or password.' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password.' });

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────
const authMiddleware = require('../middleware/auth');
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
