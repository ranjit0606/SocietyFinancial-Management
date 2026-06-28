const express  = require('express');
const router   = express.Router();
const Payment  = require('../models/Payment');
const Member   = require('../models/Member');
const Activity = require('../models/Activity');

// GET all payments
router.get('/', async (req, res) => {
  try {
    const { memberId, status, month, year } = req.query;
    let query = {};
    if (memberId) query.memberId = memberId;
    if (status)   query.status   = status;
    if (month)    query.month    = month;
    if (year)     query.year     = parseInt(year);
    const payments = await Payment.find(query)
      .populate('memberId', 'name phone')
      .sort({ date: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add payment
router.post('/', async (req, res) => {
  try {
    const member = await Member.findById(req.body.memberId);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    const payment = new Payment(req.body);
    await payment.save();
    await Activity.create({
      type:        'payment_made',
      description: `Payment of ₹${payment.amount} received from ${member.name}`,
      referenceId: payment._id,
      amount:      payment.amount,
      memberName:  member.name
    });
    res.status(201).json(payment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE payment
router.delete('/:id', async (req, res) => {
  try {
    await Payment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Payment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /dues/pending — members with outstanding dues
router.get('/dues/pending', async (req, res) => {
  try {
    const now     = new Date();
    const members = await Member.find({ status: 'active' });
    const dues    = [];

    for (const member of members) {
      const joinDate = new Date(member.joinDate);

      // Count how many full months have passed since joining (including current month)
      // e.g. joined Jan 1 → by April 3 → owes for Jan, Feb, Mar, Apr = 4 months
      const monthsDiff =
        (now.getFullYear() - joinDate.getFullYear()) * 12 +
        (now.getMonth()    - joinDate.getMonth()) + 1;

      const totalDue = Math.max(0, monthsDiff) * (member.monthlyDue || 500);

      // Sum all monthly_due payments made by this member
      const paidAgg = await Payment.aggregate([
        {
          $match: {
            memberId:    member._id,
            paymentType: 'monthly_due',
            status:      'paid'
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      const totalPaid     = paidAgg[0]?.total || 0;
      const pendingAmount = Math.max(0, totalDue - totalPaid);

      // Skip members who are fully paid
      if (pendingAmount <= 0) continue;

      const monthsBehind = Math.ceil(pendingAmount / (member.monthlyDue || 500));

      // Find the last payment date to calculate real overdue days
      const lastPayment = await Payment.findOne({
        memberId:    member._id,
        paymentType: 'monthly_due',
        status:      'paid'
      }).sort({ date: -1 });

      // Overdue days = days since last payment (or join date if never paid)
      const lastPaidDate  = lastPayment ? new Date(lastPayment.date) : joinDate;
      const overdueDays   = Math.floor((now - lastPaidDate) / (1000 * 60 * 60 * 24));

      dues.push({
        member,
        totalDue,
        totalPaid,
        pendingAmount,
        monthsBehind,
        overdueDays:  Math.max(0, overdueDays),
        lastPaidDate
      });
    }

    // Sort: most overdue first
    dues.sort((a, b) => b.overdueDays - a.overdueDays);
    res.json(dues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;