const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { PROFILE_API, JWT_SECRET } = process.env;
const crypto = require('crypto');
const loginTokens = new Map();

exports.redirectToMotilal = (req, res) => {
    const { apikey } = req.query;

    if (!apikey) {
        return res.status(400).send('API key is required');
    }

    // Generate a secure random token
    const loginToken = crypto.randomBytes(16).toString('hex');

    // Store apikey mapped to this token
    loginTokens.set(loginToken, {
        apikey,
        expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes validity
    });

    const redirectUrl = `https://invest.motilaloswal.com/OpenAPI/Login.aspx?apikey=${apikey}&loginToken=${loginToken}`;

    // You can’t actually send loginToken to Motilal and get it back,
    // so we’ll use a query param to store it in *our* redirect URL instead
    const callbackRedirect = `https://motilal-oswal-be.onrender.com/api/auth/callback?loginToken=${loginToken}`;

    // This is a workaround: after login, user comes back with authtoken and loginToken
    res.redirect(redirectUrl + `&redirectUrl=${encodeURIComponent(callbackRedirect)}`);
};


exports.handleCallback = async (req, res) => {
    const { authtoken, loginToken } = req.query;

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

        // Cleanup token after use
        loginTokens.delete(loginToken);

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
};
