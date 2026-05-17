const express = require('express');
const router  = express.Router();
const pool    = require('../db/connection');
const auth    = require('../middleware/auth');

// All routes require auth
router.use(auth);

// ── GET /api/categories ───────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY type, name',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories.' });
  }
});

// ── POST /api/categories ──────────────────────────────────────
router.post('/', async (req, res) => {
  const { name, type, color, icon } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'Name and type are required.' });

  try {
    const [result] = await pool.query(
      'INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, type, color || '#6366f1', icon || '💰']
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

// ── PUT /api/categories/:id ───────────────────────────────────
router.put('/:id', async (req, res) => {
  const { name, color, icon } = req.body;
  try {
    await pool.query(
      'UPDATE categories SET name = ?, color = ?, icon = ? WHERE id = ? AND user_id = ?',
      [name, color, icon, req.params.id, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

// ── DELETE /api/categories/:id ────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM categories WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

module.exports = router;
