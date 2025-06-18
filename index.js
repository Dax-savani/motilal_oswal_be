const express = require('express');
const axios = require('axios');
const { totp } = require('otplib');
const mongoose = require('mongoose');
const User = require('./models/User');

require('dotenv').config();
const app = express();

const { API_KEY, TOTP_SECRET, LOGIN_URL, MONGO_URI } = process.env;

// MongoDB connection
mongoose.connect(MONGO_URI).then(() => console.log('MongoDB Connected'));

// TOTP generator
const generateOTP = () => totp.generate(TOTP_SECRET);

app.post('/login', async (req, res) => {
    try {
        const otp = generateOTP();

        const response = await axios.post(LOGIN_URL, {
            apiKey: API_KEY,
            totp: otp
        }, {
            headers: { 'Content-Type': 'application/json' }
        });

        const data = response.data;

        // Store or update user in MongoDB
        const user = await User.findOneAndUpdate(
            { clientCode: data.clientCode },
            {
                clientCode: data.clientCode,
                sessionToken: data.token,
                loginAt: new Date(),
                name: data.name || '',
                email: data.email || '',
                phone: data.mobile || ''
            },
            { upsert: true, new: true }
        );

        res.json({ success: true, user });

    } catch (err) {
        console.error('Login failed:', err.response?.data || err.message);
        res.status(500).json({ success: false, message: 'Login failed.' });
    }
});

app.listen(8080, () => console.log('Server running on http://localhost:8080'));
