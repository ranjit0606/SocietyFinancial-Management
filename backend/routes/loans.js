const express = require('express');
const router = express.Router();
const Loan = require('../models/Loan');
const LoanPayment = require('../models/LoanPayment');
const Member = require('../models/Member');
const Activity = require('../models/Activity');

router.get('/', async (req, res) => {
  try {
    const { status, memberId } = req.query;
    let query = {};
    if (status) query.status = status;
    if (memberId) query.memberId = memberId;
    const loans = await Loan.find(query).populate('memberId', 'name phone').sort({ createdAt: -1 });
    res.json(loans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id).populate('memberId', 'name phone address');
    if (!loan) return res.status(404).json({ error: 'Loan not found' });
    const repayments = await LoanPayment.find({ loanId: req.params.id }).sort({ date: -1 });
    res.json({ loan, repayments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const member = await Member.findById(req.body.memberId);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    const loan = new Loan(req.body);
    await loan.save();
    await Activity.create({
      type: 'loan_issued',
      description: `Loan of ₹${loan.amount} issued to ${member.name}`,
      referenceId: loan._id,
      amount: loan.amount,
      memberName: member.name
    });
    res.status(201).json(loan);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const loan = await Loan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(loan);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
