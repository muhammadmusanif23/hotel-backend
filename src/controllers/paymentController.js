const stripe = require('../config/stripe');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');

const confirmPaidBooking = async (booking, payment) => {
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();
  booking.status = 'confirmed';
  await booking.save();
};

exports.createIntent = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found', 404);
  if (String(booking.userId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Not authorized', 403);
  }
  if (booking.status !== 'pending') {
    throw new AppError('Booking is not awaiting payment', 400);
  }

  let payment = await Payment.findOne({ bookingId: booking._id, status: 'pending' });

  if (stripe) {
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(booking.totalPrice * 100),
      currency: 'pkr',
      metadata: { bookingId: String(booking._id) },
      automatic_payment_methods: { enabled: true },
    });

    if (payment) {
      payment.transactionId = intent.id;
      payment.amount = booking.totalPrice;
      payment.method = 'stripe';
      await payment.save();
    } else {
      payment = await Payment.create({
        bookingId: booking._id,
        amount: booking.totalPrice,
        method: 'stripe',
        status: 'pending',
        transactionId: intent.id,
      });
    }

    return res.json({
      clientSecret: intent.client_secret,
      mock: false,
      paymentId: payment._id,
    });
  }

  if (!payment) {
    payment = await Payment.create({
      bookingId: booking._id,
      amount: booking.totalPrice,
      method: 'mock',
      status: 'pending',
      transactionId: `mock_${booking._id}`,
    });
  }

  res.json({
    clientSecret: null,
    mock: true,
    paymentId: payment._id,
  });
});

exports.mockConfirm = asyncHandler(async (req, res) => {
  if (stripe) {
    throw new AppError('Stripe is configured; use the card checkout', 400);
  }
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found', 404);
  if (String(booking.userId) !== String(req.user._id)) {
    throw new AppError('Not authorized', 403);
  }
  if (booking.status !== 'pending') {
    throw new AppError('Booking is not awaiting payment', 400);
  }

  let payment = await Payment.findOne({ bookingId: booking._id, status: 'pending' });
  if (!payment) {
    payment = await Payment.create({
      bookingId: booking._id,
      amount: booking.totalPrice,
      method: 'mock',
      status: 'pending',
      transactionId: `mock_${booking._id}`,
    });
  }

  await confirmPaidBooking(booking, payment);
  res.json({ booking, payment });
});

exports.webhook = asyncHandler(async (req, res) => {
  if (!stripe) {
    return res.status(400).json({ message: 'Stripe is not configured' });
  }

  const signature = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    throw new AppError(`Webhook error: ${err.message}`, 400);
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const payment = await Payment.findOne({ transactionId: intent.id });
    if (payment && payment.status === 'pending') {
      const booking = await Booking.findById(payment.bookingId);
      if (booking && booking.status === 'pending') {
        await confirmPaidBooking(booking, payment);
      }
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object;
    const payment = await Payment.findOne({ transactionId: intent.id });
    if (payment && payment.status === 'pending') {
      payment.status = 'failed';
      await payment.save();
    }
  }

  res.json({ received: true });
});
