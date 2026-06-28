const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  amount: { type: Number, required: true },
  interestRate: { type: Number, required: true, default: 5 },
  issueDate: { type: Date, required: true, default: Date.now },
  dueDate: { type: Date },
  status: { type: String, enum: ['active', 'closed', 'defaulted'], default: 'active' },
  purpose: { type: String },
  totalPaid: { type: Number, default: 0 },
  remainingBalance: { type: Number }
}, { timestamps: true });

loanSchema.pre('save', function(next) {
  if (this.isNew) {
    const interest = (this.amount * this.interestRate) / 100;
    this.remainingBalance = this.amount + interest;
  }
  next();
});

module.exports = mongoose.model('Loan', loanSchema);
