const Booking = require('../models/Booking');
const Hotel = require('../models/Hotel');
const Room = require('../models/Room');
const Payment = require('../models/Payment');
const stripe = require('../config/stripe');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { getRemainingUnits } = require('../utils/overlap');
const { nightsBetween, cancellationDeadline, startOfDay } = require('../utils/pricing');

const populateBooking = (query) =>
  query
    .populate('hotelId', 'name location images')
    .populate('roomId', 'roomType pricePerNight capacity images')
    .populate('userId', 'name email phone');

const assertDates = (checkIn, checkOut) => {
  const inDate = startOfDay(checkIn);
  const outDate = startOfDay(checkOut);
  const today = startOfDay(new Date());
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
    throw new AppError('Invalid dates', 400);
  }
  if (inDate < today) throw new AppError('Check-in cannot be in the past', 400);
  if (outDate <= inDate) throw new AppError('Check-out must be after check-in', 400);
  return { inDate, outDate, nights: nightsBetween(inDate, outDate) };
};

const canAccess = (booking, user) =>
  user.role === 'admin' || String(booking.userId._id || booking.userId) === String(user._id);

exports.createBooking = asyncHandler(async (req, res) => {
  const { hotelId, roomId, checkInDate, checkOutDate, guests } = req.body;
  const { inDate, outDate, nights } = assertDates(checkInDate, checkOutDate);

  const hotel = await Hotel.findById(hotelId);
  if (!hotel || !hotel.isActive) throw new AppError('Hotel not found', 404);

  const room = await Room.findById(roomId);
  if (!room || !room.isActive || String(room.hotelId) !== String(hotelId)) {
    throw new AppError('Room not found', 404);
  }
  if (guests > room.capacity) {
    throw new AppError(`This room sleeps up to ${room.capacity} guests`, 400);
  }

  const remaining = await getRemainingUnits(room, inDate, outDate);
  if (remaining < 1) {
    throw new AppError('Room is not available for the selected dates', 409);
  }

  const booking = await Booking.create({
    userId: req.user._id,
    hotelId,
    roomId,
    checkInDate: inDate,
    checkOutDate: outDate,
    guests,
    totalPrice: nights * room.pricePerNight,
    cancellationDeadline: cancellationDeadline(inDate),
    status: 'pending',
  });

  const populated = await populateBooking(Booking.findById(booking._id));
  res.status(201).json({ booking: populated });
});

exports.myBookings = asyncHandler(async (req, res) => {
  const bookings = await populateBooking(
    Booking.find({ userId: req.user._id }).sort({ createdAt: -1 })
  );
  res.json({ bookings });
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) throw new AppError('Booking not found', 404);
  if (!canAccess(booking, req.user)) throw new AppError('Not authorized', 403);
  res.json({ booking });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  if (!canAccess(booking, req.user)) throw new AppError('Not authorized', 403);

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new AppError('This booking cannot be cancelled', 400);
  }

  if (booking.status === 'confirmed' && new Date() >= booking.cancellationDeadline) {
    throw new AppError('Cancellation window has closed (48 hours before check-in)', 400);
  }

  if (booking.status === 'confirmed') {
    const payment = await Payment.findOne({ bookingId: booking._id, status: 'paid' });
    if (payment) {
      if (payment.method === 'stripe' && stripe && payment.transactionId) {
        await stripe.refunds.create({ payment_intent: payment.transactionId });
      }
      payment.status = 'refunded';
      await payment.save();
    }
  }

  booking.status = 'cancelled';
  await booking.save();

  const populated = await populateBooking(Booking.findById(booking._id));
  res.json({ booking: populated });
});

exports.updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  if (!canAccess(booking, req.user)) throw new AppError('Not authorized', 403);

  if (booking.status !== 'pending') {
    throw new AppError('Only pending bookings can be modified', 400);
  }

  const checkInDate = req.body.checkInDate || booking.checkInDate;
  const checkOutDate = req.body.checkOutDate || booking.checkOutDate;
  const guests = req.body.guests || booking.guests;
  const { inDate, outDate, nights } = assertDates(checkInDate, checkOutDate);

  const room = await Room.findById(booking.roomId);
  if (!room || !room.isActive) throw new AppError('Room no longer available', 400);
  if (guests > room.capacity) {
    throw new AppError(`This room sleeps up to ${room.capacity} guests`, 400);
  }

  const remaining = await getRemainingUnits(room, inDate, outDate, booking._id);
  if (remaining < 1) {
    throw new AppError('Room is not available for the selected dates', 409);
  }

  booking.checkInDate = inDate;
  booking.checkOutDate = outDate;
  booking.guests = guests;
  booking.totalPrice = nights * room.pricePerNight;
  booking.cancellationDeadline = cancellationDeadline(inDate);
  await booking.save();

  const populated = await populateBooking(Booking.findById(booking._id));
  res.json({ booking: populated });
});
