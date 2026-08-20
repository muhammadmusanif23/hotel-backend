require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const upload = require('./middleware/upload');
const { webhook } = require('./controllers/paymentController');

const app = express();
const isVercel = Boolean(process.env.VERCEL);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((value) => {
    try {
      return new URL(value.trim()).origin;
    } catch {
      return value.trim().replace(/\/$/, '');
    }
  })
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning'],
  })
);

let dbReady;
const ensureDb = async (_req, _res, next) => {
  try {
    if (!dbReady) dbReady = connectDB();
    await dbReady;
    next();
  } catch (err) {
    next(err);
  }
};

app.use(ensureDb);

app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  webhook
);

app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(upload.uploadDir));

app.get(['/', '/api'], (_req, res) =>
  res.json({
    ok: true,
    name: 'Grand Hotel PK API',
    health: '/api/health',
    hotels: '/api/hotels',
  })
);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/hotels', require('./routes/hotelRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorHandler);

if (!isVercel) {
  const PORT = process.env.PORT || 5000;
  dbReady = connectDB();
  dbReady
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server', err);
      process.exit(1);
    });
}

module.exports = app;
