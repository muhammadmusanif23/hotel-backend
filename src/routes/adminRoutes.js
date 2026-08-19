const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { hotelBody, roomBody } = require('../validators/hotelValidators');
const {
  createHotel,
  updateHotel,
  deleteHotel,
  adminListHotels,
} = require('../controllers/hotelController');
const {
  createRoom,
  updateRoom,
  deleteRoom,
  adminListRooms,
} = require('../controllers/roomController');
const {
  listBookings,
  updateBookingStatus,
  listPayments,
  refundPayment,
  listUsers,
  getUser,
  dashboard,
  uploadImages,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, adminOnly);

router.post('/upload', upload.array('images', 8), uploadImages);

router.get('/dashboard', dashboard);

router.get('/hotels', adminListHotels);
router.post('/hotels', hotelBody, createHotel);
router.put('/hotels/:id', hotelBody, updateHotel);
router.delete('/hotels/:id', deleteHotel);

router.get('/hotels/:hotelId/rooms', adminListRooms);
router.post('/hotels/:hotelId/rooms', roomBody, createRoom);
router.put('/hotels/:hotelId/rooms/:id', roomBody, updateRoom);
router.delete('/hotels/:hotelId/rooms/:id', deleteRoom);

router.get('/bookings', listBookings);
router.patch('/bookings/:id/status', updateBookingStatus);

router.get('/payments', listPayments);
router.patch('/payments/:id/refund', refundPayment);

router.get('/users', listUsers);
router.get('/users/:id', getUser);

module.exports = router;
