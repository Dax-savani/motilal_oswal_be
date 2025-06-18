require('dotenv').config();
const express = require('express');
const axios = require('axios');
const app = express();

const {
    CLIENT_ID,
    CLIENT_SECRET,
    REDIRECT_URI,
    AUTH_URL,
    TOKEN_URL,
} = process.env;

// Step 1: Redirect user to Motilal Login
app.get('/login', (req, res) => {
    const loginUrl = `${AUTH_URL}?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}`;
    res.redirect(loginUrl);
});

// Step 2: Callback URL – Exchange code for token
app.get('/callback', async (req, res) => {
    const { code } = req.query;

    try {
        const response = await axios.post(
            TOKEN_URL,
            {
                grant_type: 'authorization_code',
                code,
                redirect_uri: REDIRECT_URI,
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        const accessToken = response.data.access_token;
        res.send(`Login successful. Access Token: ${accessToken}`);
    } catch (err) {
        console.error('Token exchange failed:', err.response?.data || err.message);
        res.status(500).send('Login failed.');
    }
});

// Run server
app.listen(3000, () => {
    console.log('Server running at http://localhost:3000');
});
