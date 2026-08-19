const express = require('express');
const { register, login, me } = require('../controllers/authController');
const { register: registerRules, login: loginRules } = require('../validators/authValidators');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', registerRules, register);
router.post('/login', loginRules, login);
router.get('/me', protect, me);

module.exports = router;
