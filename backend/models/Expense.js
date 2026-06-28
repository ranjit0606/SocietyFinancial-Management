const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true },
  date: { type: Date, required: true, default: Date.now },
  category: { type: String, enum: ['maintenance', 'utilities', 'events', 'admin', 'other'], default: 'other' },
  description: { type: String },
  paidBy: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
