const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  joinDate: { type: Date, required: true, default: Date.now },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  monthlyDue: { type: Number, default: 500 }
}, { timestamps: true });

module.exports = mongoose.model('Member', memberSchema);
