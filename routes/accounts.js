const express = require('express');
const router  = express.Router();
const pool    = require('../db/connection');
const auth    = require('../middleware/auth');

router.use(auth);

// ── GET /api/accounts ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM accounts WHERE user_id = ? ORDER BY name',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch accounts.' });
  }
});

// ── POST /api/accounts ────────────────────────────────────────
router.post('/', async (req, res) => {
  const { name, type, balance, currency } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'Name and type are required.' });

  try {
    const [result] = await pool.query(
      'INSERT INTO accounts (user_id, name, type, balance, currency) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, type, balance || 0, currency || 'USD']
    );
    const [rows] = await pool.query('SELECT * FROM accounts WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

// ── PUT /api/accounts/:id ─────────────────────────────────────
router.put('/:id', async (req, res) => {
  const { name, type, currency } = req.body;
  try {
    await pool.query(
      'UPDATE accounts SET name = ?, type = ?, currency = ? WHERE id = ? AND user_id = ?',
      [name, type, currency, req.params.id, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM accounts WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update account.' });
  }
});

// ── DELETE /api/accounts/:id ──────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM accounts WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Account deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete account.' });
  }
});

module.exports = router;
