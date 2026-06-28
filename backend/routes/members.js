const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Activity = require('../models/Activity');
const Payment = require('../models/Payment');
const Loan = require('../models/Loan');

// GET all members
router.get('/', async (req, res) => {
  try {
    const { search, status } = req.query;
    let query = {};
    if (status) query.status = status;
    if (search) query.name = { $regex: search, $options: 'i' };
    const members = await Member.find(query).sort({ createdAt: -1 });
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single member with full details
router.get('/:id', async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    const payments = await Payment.find({ memberId: req.params.id }).sort({ date: -1 });
    const loans = await Loan.find({ memberId: req.params.id }).sort({ createdAt: -1 });
    res.json({ member, payments, loans });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create member
router.post('/', async (req, res) => {
  try {
    const member = new Member(req.body);
    await member.save();
    await Activity.create({
      type: 'member_added',
      description: `New member ${member.name} added`,
      referenceId: member._id,
      memberName: member.name
    });
    res.status(201).json(member);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update member
router.put('/:id', async (req, res) => {
  try {
    const member = await Member.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!member) return res.status(404).json({ error: 'Member not found' });
    await Activity.create({
      type: 'member_updated',
      description: `Member ${member.name} updated`,
      referenceId: member._id,
      memberName: member.name
    });
    res.json(member);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE member
router.delete('/:id', async (req, res) => {
  try {
    const member = await Member.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    res.json({ message: 'Member deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
