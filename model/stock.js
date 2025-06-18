// model/stock.js
const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
    stockName: { type: String, required: true, trim: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    action: { type: String, enum: ['buy', 'sell'], required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'confirmed'], default: 'pending' },
    otp: { type: String },
    otpExpiresAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Stock', stockSchema);
