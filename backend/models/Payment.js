const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  amount: { type: Number, required: true },
  date: { type: Date, required: true, default: Date.now },
  paymentType: { type: String, enum: ['monthly_due', 'special', 'fine', 'other'], default: 'monthly_due' },
  month: { type: String },
  year: { type: Number },
  notes: { type: String },
  status: { type: String, enum: ['paid', 'pending', 'overdue'], default: 'paid' }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
