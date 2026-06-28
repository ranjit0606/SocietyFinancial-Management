const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const Activity = require('../models/Activity');

router.get('/', async (req, res) => {
  try {
    const { category, month, year } = req.query;
    let query = {};
    if (category) query.category = category;
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.date = { $gte: start, $lte: end };
    }
    const expenses = await Expense.find(query).sort({ date: -1 });
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    res.json({ expenses, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const expense = new Expense(req.body);
    await expense.save();
    await Activity.create({
      type: 'expense_added',
      description: `Expense: ${expense.title} - ₹${expense.amount}`,
      referenceId: expense._id,
      amount: expense.amount
    });
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
