const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ['member_added', 'payment_made', 'expense_added', 'loan_issued', 'loan_payment', 'member_updated'], required: true },
  description: { type: String, required: true },
  referenceId: { type: mongoose.Schema.Types.ObjectId },
  amount: { type: Number },
  memberName: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Activity', activitySchema);
