require('dotenv').config();
const express = require('express');
const axios = require('axios');
const { totp } = require('otplib');

const app = express();

const {
    API_KEY,
    TOTP_SECRET,
    LOGIN_URL,
    PORT = 3000,
} = process.env;

const generateOTP = () => {
    return totp.generate(TOTP_SECRET);
};

app.get('/login', async (req, res) => {
    try {
        const otp = generateOTP();

        const response = await axios.post(
            LOGIN_URL,
            {
                apiKey: API_KEY,
                totp: otp
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        const data = response.data;
        res.send(`Login successful. Response: ${JSON.stringify(data)}`);
    } catch (err) {
        console.error('Login failed:', err.response?.data || err.message);
        res.status(500).send('Login failed. See console for details.');
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
