const express     = require('express');
const router      = express.Router();
const LoanPayment = require('../models/LoanPayment');
const Loan        = require('../models/Loan');
const Member      = require('../models/Member');
const Activity    = require('../models/Activity');

// GET all loan payments (optionally filter by loanId)
router.get('/', async (req, res) => {
  try {
    const query = req.query.loanId ? { loanId: req.query.loanId } : {};
    const payments = await LoanPayment.find(query)
      .populate('memberId', 'name phone')
      .populate('loanId')
      .sort({ date: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST record a loan repayment
router.post('/', async (req, res) => {
  try {
    const { loanId, amount, date, notes } = req.body;

    if (!loanId || !amount) {
      return res.status(400).json({ error: 'loanId and amount are required' });
    }

    // Find the loan
    const loan = await Loan.findById(loanId);
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found' });
    }
    if (loan.status === 'closed') {
      return res.status(400).json({ error: 'This loan is already closed' });
    }

    const paidAmount = parseFloat(amount);

    // Find the member for activity log
    const member = await Member.findById(loan.memberId);

    // Create loan payment record
    const loanPayment = new LoanPayment({
      loanId,
      memberId: loan.memberId,
      amount:   paidAmount,
      date:     date || new Date(),
      notes:    notes || ''
    });
    await loanPayment.save();

    // Update loan totals
    loan.totalPaid        = (loan.totalPaid || 0) + paidAmount;
    loan.remainingBalance = Math.max(0, (loan.remainingBalance || 0) - paidAmount);
    if (loan.remainingBalance === 0) {
      loan.status = 'closed';
    }
    await loan.save();

    // Log activity
    await Activity.create({
      type:        'loan_payment',
      description: `Loan repayment of ₹${paidAmount} received from ${member ? member.name : 'Member'}`,
      amount:      paidAmount,
      referenceId: loanPayment._id
    });

    res.status(201).json({ loanPayment, loan });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;