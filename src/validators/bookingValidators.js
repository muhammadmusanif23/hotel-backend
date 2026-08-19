const { body, param } = require('express-validator');
const handleValidation = require('../middleware/validate');

const createBooking = [
  body('hotelId').isMongoId().withMessage('Valid hotel is required'),
  body('roomId').isMongoId().withMessage('Valid room is required'),
  body('checkInDate').isISO8601().withMessage('Valid check-in date is required'),
  body('checkOutDate').isISO8601().withMessage('Valid check-out date is required'),
  body('guests').isInt({ min: 1 }).withMessage('Guests must be at least 1'),
  handleValidation,
];

const updateBooking = [
  param('id').isMongoId().withMessage('Invalid booking id'),
  body('checkInDate').optional().isISO8601(),
  body('checkOutDate').optional().isISO8601(),
  body('guests').optional().isInt({ min: 1 }),
  handleValidation,
];

module.exports = { createBooking, updateBooking };
