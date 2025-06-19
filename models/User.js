const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    clientcode: String,
    name: String,
    exchanges: [String],
    products: [String],
    usertype: String,
    authtoken: String,
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
