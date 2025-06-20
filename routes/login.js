const express = require('express');
const router = express.Router();
const loginController = require('../controllers/login');

router.get('/login', loginController.redirectToMotilal);
router.get('/callback', loginController.handleCallback);

module.exports = router;