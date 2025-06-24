const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { API_KEY, PROFILE_API, JWT_SECRET } = process.env;

exports.redirectToMotilal = (req, res) => {
    const { apikey } = req.query;

    if (!apikey) {
        return res.status(400).send('API key is required');
    }
    req.session.apikey = apikey;
    const url = `https://invest.motilaloswal.com/OpenAPI/Login.aspx?apikey=${apikey}`;
    res.redirect(url);
};


exports.handleCallback = async (req, res) => {
    const { authtoken} = req.query;
    const apikey = req.session.apikey;

    if (!authtoken || !apikey) {
        return res.status(400).send('Missing authtoken or apikey');
    }

    try {
        const response = await axios.post(PROFILE_API, {}, {
            headers: {
                Accept: 'application/json',
                Authorization: authtoken,
                'User-Agent': 'MOSL/V.1.0.0',
                apikey: apikey,
                sourceid: "web",
                macaddress: "00:50:56:BD:F4:0B",
                clientlocalip: "127.0.0.1",
                clientpublicip: "1.2.3.4"
            },
        });

        const data = response.data;
        console.log("Motilal Profile Response:", data);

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
