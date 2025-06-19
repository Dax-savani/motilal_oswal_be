const axios = require('axios');
const User = require('../models/User');
const { API_KEY, REDIRECT_URL, PROFILE_API } = process.env;

exports.redirectToMotilal = (req, res) => {
    const url = `https://uattrade.motilaloswaluat.com/OpenAPI/Login.aspx?apikey=${API_KEY}`;
    res.redirect(url);
};

exports.handleCallback = async (req, res) => {
    const { authtoken } = req.query;

    if (!authtoken) {
        return res.status(400).send('Missing authtoken from Motilal Oswal.');
    }

    try {
        const response = await axios.post(PROFILE_API, {}, {
            headers: {
                Accept: 'application/json',
                Authorization: authtoken,
            },
        });

        const data = response.data;

        if (data.status !== 'SUCCESS') {
            return res.status(400).json(data);
        }

        const userInfo = data.data;

        await User.findOneAndUpdate(
            { clientcode: userInfo.clientcode },
            { ...userInfo, authtoken },
            { upsert: true, new: true }
        );

        res.json({
            message: 'Login successful',
            user: userInfo,
            authtoken,
        });
    } catch (err) {
        console.error('Error fetching profile:', err.response?.data || err.message);
        res.status(500).send('Error fetching profile from Motilal Oswal.');
    }
};
