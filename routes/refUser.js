const express = require('express');
const router = express.Router();
const refUserController = require('../controllers/RefUser');
const authMiddleware = require('../middleware/auth');

router.post('/select-ref-user',  refUserController.selectRefUser);
router.post('/verify-otp',  refUserController.verifyOTPAndApprove);
router.get('/connected-users',  refUserController.getConnectedUsers);

module.exports = router;