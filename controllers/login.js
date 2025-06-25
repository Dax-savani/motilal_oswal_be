const axios = require('axios');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { PROFILE_API, JWT_SECRET } = process.env;

// In-memory store to map loginToken → apikey (expires in 5 mins)
const loginTokens = new Map();

exports.motilalLogin = {
    // 🔐 1. Redirect to Motilal Oswal Login
    redirectToMotilal: (req, res) => {
        const { apikey } = req.query;

        if (!apikey) {
            return res.status(400).send('API key is required');
        }

        const loginToken = crypto.randomBytes(16).toString('hex');

        // Store the API key with expiry
        loginTokens.set(loginToken, {
            apikey,
            expiresAt: Date.now() + 30 * 60 * 1000 // 5 minutes
        });

        const callbackRedirect = `https://motilal-oswal-be.onrender.com/api/auth/callback`;

        const redirectUrl = `https://invest.motilaloswal.com/OpenAPI/Login.aspx?apikey=${apikey}&redirectUrl=${encodeURIComponent(callbackRedirect)}&state=${loginToken}`;

        res.redirect(redirectUrl);
    },

    // 🔄 2. Handle Callback After Login
    handleCallback: async (req, res) => {
        const { authtoken, state: loginToken } = req.query;

        if (!authtoken || !loginToken) {
            return res.status(400).send('Missing authtoken or loginToken');
        }

        const record = loginTokens.get(loginToken);

        if (!record || Date.now() > record.expiresAt) {
            return res.status(400).send('Login token expired or invalid');
        }

        const apikey = record.apikey;

        try {
            const response = await axios.post(PROFILE_API, {}, {
                headers: {
                    Accept: 'application/json',
                    Authorization: authtoken,
                    'User-Agent': 'MOSL/V.1.0.0',
                    apikey,
                    sourceid: "web",
                    macaddress: "00:50:56:BD:F4:0B",
                    clientlocalip: "127.0.0.1",
                    clientpublicip: "1.2.3.4"
                },
            });

            const data = response.data;

            if (data.status !== 'SUCCESS') {
                return res.status(400).json(data);
            }

            const userInfo = data.data;

            const user = await User.findOneAndUpdate(
                { clientcode: userInfo.clientcode },
                {
                    ...userInfo,
                    authtoken,
                    apikey
                },
                { upsert: true, new: true }
            );

            const token = jwt.sign(
                { userId: user._id, clientcode: user.clientcode },
                JWT_SECRET
            );

            loginTokens.delete(loginToken); // Cleanup after success

            res.json({
                message: 'Login successful',
                user: {
                    id: user._id,
                    name: user.name,
                    clientcode: user.clientcode,
                    refUser: user.refUser,
                    isRefUserApproved: user.isRefUserApproved
                },
                token,
            });

        } catch (err) {
            console.error('Error fetching profile:', err.response?.data || err.message);
            res.status(500).send('Error fetching profile from Motilal Oswal.');
        }
    }
};
