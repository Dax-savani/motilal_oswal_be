const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    clientCode: { type: String, unique: true },
    sessionToken: String,
    loginAt: Date,
    name: String,
    email: String,
    phone: String,
    isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('User', userSchema);
