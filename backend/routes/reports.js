const express  = require('express');
const router   = express.Router();
const Payment  = require('../models/Payment');
const Expense  = require('../models/Expense');

// GET /api/reports/monthly — last 12 months summary
router.get('/monthly', async (req, res) => {
  try {
    const now    = new Date();
    const months = [];

    for (let i = 11; i >= 0; i--) {
      const date       = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextDate   = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const monthName  = date.toLocaleString('default', { month: 'long' });
      const year       = date.getFullYear();
      const monthIndex = date.getMonth();

      // Total payments collected this month
      const payAgg = await Payment.aggregate([
        {
          $match: {
            month:  monthName,
            year:   year,
            status: 'paid'
          }
        },
        {
          $group: { _id: null, total: { $sum: '$amount' } }
        }
      ]);

      // Total expenses this month (by date range)
      const expAgg = await Expense.aggregate([
        {
          $match: {
            date: {
              $gte: new Date(year, monthIndex, 1),
              $lt:  nextDate
            }
          }
        },
        {
          $group: { _id: null, total: { $sum: '$amount' } }
        }
      ]);

      const collected = payAgg[0]?.total || 0;
      const expenses  = expAgg[0]?.total || 0;

      months.push({
        month:     monthName,
        year,
        collected,
        expenses,
        balance:   collected - expenses
      });
    }

    res.json(months);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;