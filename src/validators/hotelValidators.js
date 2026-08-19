const { body, param } = require('express-validator');
const handleValidation = require('../middleware/validate');

const hotelBody = [
  body('name').trim().notEmpty().withMessage('Hotel name is required'),
  body('location.city').trim().notEmpty().withMessage('City is required'),
  body('location.country').trim().notEmpty().withMessage('Country is required'),
  body('location.address').optional().trim(),
  body('description').optional().trim(),
  body('amenities').optional().isArray(),
  body('images').optional().isArray(),
  handleValidation,
];

const roomBody = [
  body('roomType').trim().notEmpty().withMessage('Room type is required'),
  body('pricePerNight').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('totalUnits').isInt({ min: 1 }).withMessage('Total units must be at least 1'),
  body('amenities').optional().isArray(),
  body('images').optional().isArray(),
  handleValidation,
];

const mongoId = (name) => param(name).isMongoId().withMessage(`Invalid ${name}`);

module.exports = { hotelBody, roomBody, mongoId };
