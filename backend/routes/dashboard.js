const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Loan = require('../models/Loan');

router.get('/', async (req, res) => {
  try {
    const totalMembers = await Member.countDocuments({ status: 'active' });
    const totalPayments = await Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalExpenses = await Expense.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalLoansOut = await Loan.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$remainingBalance' }, count: { $sum: 1 } } }
    ]);
    const currentMonth = new Date().toLocaleString('default', { month: 'long' });
    const currentYear = new Date().getFullYear();
    const activeMembers = await Member.find({ status: 'active' });
    let pendingDues = 0;
    for (const member of activeMembers) {
      const paid = await Payment.findOne({ memberId: member._id, month: currentMonth, year: currentYear, paymentType: 'monthly_due', status: 'paid' });
      if (!paid) pendingDues++;
    }
    const collected = totalPayments[0]?.total || 0;
    const expenses = totalExpenses[0]?.total || 0;
    const loansOut = totalLoansOut[0]?.total || 0;
    const activeLoans = totalLoansOut[0]?.count || 0;
    res.json({
      totalMembers,
      totalFunds: collected - expenses,
      totalCollected: collected,
      totalExpenses: expenses,
      pendingDues,
      activeLoans,
      totalLoansOut: loansOut
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
