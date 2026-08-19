const express = require('express');
const { createIntent, mockConfirm } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/create-intent', protect, createIntent);
router.post('/mock-confirm', protect, mockConfirm);

module.exports = router;
