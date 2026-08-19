const express = require('express');
const { listHotels, getHotel } = require('../controllers/hotelController');
const { listRooms } = require('../controllers/roomController');

const router = express.Router();

router.get('/', listHotels);
router.get('/:id', getHotel);
router.get('/:hotelId/rooms', listRooms);

module.exports = router;
