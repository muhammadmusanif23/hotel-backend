const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Payment = require('../models/Payment');
const User = require('../models/User');
const stripe = require('../config/stripe');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { startOfDay, overlappingNights } = require('../utils/pricing');

const populateBooking = (query) =>
  query
    .populate('hotelId', 'name location')
    .populate('roomId', 'roomType pricePerNight')
    .populate('userId', 'name email phone');

exports.listBookings = asyncHandler(async (req, res) => {
  const { from, to, hotelId, status } = req.query;
  const filter = {};
  if (hotelId) filter.hotelId = hotelId;
  if (status) filter.status = status;
  if (from || to) {
    filter.checkInDate = {};
    if (from) filter.checkInDate.$gte = new Date(from);
    if (to) filter.checkInDate.$lte = new Date(to);
  }
  const bookings = await populateBooking(Booking.find(filter).sort({ createdAt: -1 }));
  res.json({ bookings });
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const allowed = ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'];
  const { status } = req.body;
  if (!allowed.includes(status)) {
    throw new AppError('Invalid status', 400);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  booking.status = status;
  await booking.save();

  const populated = await populateBooking(Booking.findById(booking._id));
  res.json({ booking: populated });
});

exports.listPayments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const payments = await Payment.find(filter)
    .populate({
      path: 'bookingId',
      populate: [
        { path: 'userId', select: 'name email' },
        { path: 'hotelId', select: 'name' },
      ],
    })
    .sort({ createdAt: -1 });
  res.json({ payments });
});

exports.refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status !== 'paid') throw new AppError('Only paid payments can be refunded', 400);

  if (payment.method === 'stripe' && stripe && payment.transactionId) {
    await stripe.refunds.create({ payment_intent: payment.transactionId });
  }

  payment.status = 'refunded';
  await payment.save();

  const booking = await Booking.findById(payment.bookingId);
  if (booking && booking.status === 'confirmed') {
    booking.status = 'cancelled';
    await booking.save();
  }

  res.json({ payment });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'client' }).sort({ createdAt: -1 });
  res.json({ users });
});

exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  const bookings = await populateBooking(
    Booking.find({ userId: user._id }).sort({ createdAt: -1 })
  );
  res.json({ user, bookings });
});

exports.dashboard = asyncHandler(async (req, res) => {
  const today = startOfDay(new Date());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const rangeEnd = new Date(today);
  rangeEnd.setDate(rangeEnd.getDate() + 30);

  const [totalBookings, revenueAgg, rooms, overlappingBookings, checkIns, checkOuts] =
    await Promise.all([
      Booking.countDocuments({ status: { $ne: 'cancelled' } }),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Room.find({ isActive: true }),
      Booking.find({
        status: { $nin: ['cancelled'] },
        checkInDate: { $lt: rangeEnd },
        checkOutDate: { $gt: today },
      }),
      Booking.countDocuments({
        status: 'confirmed',
        checkInDate: { $gte: today, $lt: tomorrow },
      }),
      Booking.countDocuments({
        status: 'checked-in',
        checkOutDate: { $gte: today, $lt: tomorrow },
      }),
    ]);

  const totalUnits = rooms.reduce((sum, r) => sum + r.totalUnits, 0);
  const bookedUnitNights = overlappingBookings.reduce(
    (sum, b) => sum + overlappingNights(today, rangeEnd, b.checkInDate, b.checkOutDate),
    0
  );
  const occupancyRate =
    totalUnits > 0 ? Math.round((bookedUnitNights / (totalUnits * 30)) * 1000) / 10 : 0;

  res.json({
    stats: {
      totalBookings,
      revenue: revenueAgg[0]?.total || 0,
      occupancyRate,
      upcomingCheckIns: checkIns,
      upcomingCheckOuts: checkOuts,
    },
  });
});

exports.uploadImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new AppError('No images uploaded', 400);

  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const origin = `${proto}://${req.get('host')}`;

  const images = files.map((file) => {
    if (file.buffer) {
      return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    }
    return `${origin}/uploads/${file.filename}`;
  });

  res.status(201).json({ images });
});
