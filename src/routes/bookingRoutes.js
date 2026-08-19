const express = require('express');
const {
  createBooking,
  myBookings,
  getBooking,
  cancelBooking,
  updateBooking,
} = require('../controllers/bookingController');
const { createBooking: createRules, updateBooking: updateRules } = require('../validators/bookingValidators');
const { protect, clientOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', clientOnly, createRules, createBooking);
router.get('/me', myBookings);
router.get('/:id', getBooking);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id', updateRules, updateBooking);

module.exports = router;
