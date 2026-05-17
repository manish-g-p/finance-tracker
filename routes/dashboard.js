const express = require('express');
const router  = express.Router();
const pool    = require('../db/connection');
const auth    = require('../middleware/auth');

router.use(auth);

// ── GET /api/dashboard/summary ────────────────────────────────
// Returns totals, monthly trend (last 6 months), spending by category
router.get('/summary', async (req, res) => {
  const userId = req.user.id;
  const { month, year } = req.query;

  const now      = new Date();
  const selYear  = parseInt(year  || now.getFullYear());
  const selMonth = parseInt(month || now.getMonth() + 1);

  const startDate = `${selYear}-${String(selMonth).padStart(2,'0')}-01`;
  const endDate   = new Date(selYear, selMonth, 0).toISOString().split('T')[0];

  try {
    // ── Total income & expense for selected month
    const [[totals]] = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expense
       FROM transactions
       WHERE user_id = ? AND date BETWEEN ? AND ?`,
      [userId, startDate, endDate]
    );

    // ── Account balances
    const [accounts] = await pool.query(
      'SELECT id, name, type, balance, currency FROM accounts WHERE user_id = ?',
      [userId]
    );

    // ── Spending by category (current month, expenses only)
    const [byCategory] = await pool.query(
      `SELECT c.name, c.color, c.icon, SUM(t.amount) AS total
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ? AND t.type = 'expense' AND t.date BETWEEN ? AND ?
       GROUP BY c.id, c.name, c.color, c.icon
       ORDER BY total DESC`,
      [userId, startDate, endDate]
    );

    // ── Monthly trend: last 6 months
    const [monthlyTrend] = await pool.query(
      `SELECT
         DATE_FORMAT(date, '%Y-%m') AS month,
         SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS income,
         SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
       FROM transactions
       WHERE user_id = ? AND date >= DATE_SUB(?, INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(date, '%Y-%m')
       ORDER BY month ASC`,
      [userId, endDate]
    );

    // ── Recent 5 transactions
    const [recent] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
              a.name AS account_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN accounts   a ON t.account_id  = a.id
       WHERE t.user_id = ?
       ORDER BY t.date DESC, t.created_at DESC
       LIMIT 5`,
      [userId]
    );

    res.json({
      period: { year: selYear, month: selMonth, startDate, endDate },
      totals: {
        income:  parseFloat(totals.total_income),
        expense: parseFloat(totals.total_expense),
        net:     parseFloat(totals.total_income) - parseFloat(totals.total_expense),
      },
      accounts,
      byCategory,
      monthlyTrend,
      recentTransactions: recent,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch dashboard data.' });
  }
});

module.exports = router;
