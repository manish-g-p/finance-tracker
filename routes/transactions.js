const express = require('express');
const router  = express.Router();
const pool    = require('../db/connection');
const auth    = require('../middleware/auth');

router.use(auth);

// ── GET /api/transactions ─────────────────────────────────────
// Query params: page, limit, type, category_id, account_id, start_date, end_date, search
router.get('/', async (req, res) => {
  const {
    page = 1, limit = 20,
    type, category_id, account_id,
    start_date, end_date, search
  } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  let where    = ['t.user_id = ?'];
  let params   = [req.user.id];

  if (type)        { where.push('t.type = ?');        params.push(type); }
  if (category_id) { where.push('t.category_id = ?'); params.push(category_id); }
  if (account_id)  { where.push('t.account_id = ?');  params.push(account_id); }
  if (start_date)  { where.push('t.date >= ?');        params.push(start_date); }
  if (end_date)    { where.push('t.date <= ?');        params.push(end_date); }
  if (search)      { where.push('t.description LIKE ?'); params.push(`%${search}%`); }

  const whereSQL = 'WHERE ' + where.join(' AND ');

  try {
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM transactions t ${whereSQL}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN accounts   a ON t.account_id  = a.id
       ${whereSQL}
       ORDER BY t.date DESC, t.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      data: rows,
      pagination: {
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions.' });
  }
});

// ── GET /api/transactions/:id ─────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN accounts   a ON t.account_id  = a.id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Transaction not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch transaction.' });
  }
});

// ── POST /api/transactions ────────────────────────────────────
router.post('/', async (req, res) => {
  const { account_id, category_id, type, amount, description, date } = req.body;

  if (!account_id || !type || !amount || !description || !date)
    return res.status(400).json({ error: 'account_id, type, amount, description, and date are required.' });

  if (!['income', 'expense'].includes(type))
    return res.status(400).json({ error: 'Type must be income or expense.' });

  if (parseFloat(amount) <= 0)
    return res.status(400).json({ error: 'Amount must be positive.' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      'INSERT INTO transactions (user_id, account_id, category_id, type, amount, description, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, account_id, category_id || null, type, amount, description, date]
    );

    // Update account balance
    const balanceChange = type === 'income' ? parseFloat(amount) : -parseFloat(amount);
    await conn.query(
      'UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?',
      [balanceChange, account_id, req.user.id]
    );

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN accounts   a ON t.account_id  = a.id
       WHERE t.id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to create transaction.' });
  } finally {
    conn.release();
  }
});

// ── PUT /api/transactions/:id ─────────────────────────────────
router.put('/:id', async (req, res) => {
  const { account_id, category_id, type, amount, description, date } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Get the old transaction to reverse its balance effect
    const [[old]] = await conn.query(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!old) { await conn.rollback(); return res.status(404).json({ error: 'Transaction not found.' }); }

    // Reverse old balance effect
    const oldChange = old.type === 'income' ? -parseFloat(old.amount) : parseFloat(old.amount);
    await conn.query(
      'UPDATE accounts SET balance = balance + ? WHERE id = ?',
      [oldChange, old.account_id]
    );

    // Apply new balance effect
    const newChange = type === 'income' ? parseFloat(amount) : -parseFloat(amount);
    await conn.query(
      'UPDATE accounts SET balance = balance + ? WHERE id = ?',
      [newChange, account_id]
    );

    await conn.query(
      'UPDATE transactions SET account_id=?, category_id=?, type=?, amount=?, description=?, date=? WHERE id=? AND user_id=?',
      [account_id, category_id || null, type, amount, description, date, req.params.id, req.user.id]
    );

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN accounts   a ON t.account_id  = a.id
       WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to update transaction.' });
  } finally {
    conn.release();
  }
});

// ── DELETE /api/transactions/:id ──────────────────────────────
router.delete('/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[tx]] = await conn.query(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!tx) { await conn.rollback(); return res.status(404).json({ error: 'Transaction not found.' }); }

    // Reverse balance
    const revert = tx.type === 'income' ? -parseFloat(tx.amount) : parseFloat(tx.amount);
    await conn.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [revert, tx.account_id]);
    await conn.query('DELETE FROM transactions WHERE id = ?', [tx.id]);

    await conn.commit();
    res.json({ message: 'Transaction deleted.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: 'Failed to delete transaction.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
