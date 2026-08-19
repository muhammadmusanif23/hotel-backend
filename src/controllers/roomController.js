const Hotel = require('../models/Hotel');
const Room = require('../models/Room');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { getRemainingUnits } = require('../utils/overlap');

const parseDate = (value) => (value ? new Date(value) : null);

exports.listRooms = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.hotelId);
  if (!hotel || !hotel.isActive) throw new AppError('Hotel not found', 404);

  const { checkIn, checkOut, guests } = req.query;
  const guestCount = guests ? Number(guests) : 0;
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);

  const filter = { hotelId: hotel._id, isActive: true };
  if (guestCount) filter.capacity = { $gte: guestCount };

  const rooms = await Room.find(filter);
  const data = await Promise.all(
    rooms.map(async (room) => {
      const remaining = await getRemainingUnits(room, checkInDate, checkOutDate);
      return { ...room.toObject(), remainingUnits: remaining };
    })
  );

  res.json({ rooms: data });
});

exports.getAvailability = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room || !room.isActive) throw new AppError('Room not found', 404);

  const checkInDate = parseDate(req.query.checkIn);
  const checkOutDate = parseDate(req.query.checkOut);
  if (!checkInDate || !checkOutDate) {
    throw new AppError('checkIn and checkOut are required', 400);
  }

  const remainingUnits = await getRemainingUnits(room, checkInDate, checkOutDate);
  res.json({ remainingUnits, available: remainingUnits > 0 });
});

exports.getRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id).populate('hotelId');
  if (!room) throw new AppError('Room not found', 404);
  res.json({ room });
});

exports.createRoom = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.hotelId);
  if (!hotel) throw new AppError('Hotel not found', 404);
  const room = await Room.create({ ...req.body, hotelId: hotel._id });
  res.status(201).json({ room });
});

exports.updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findOneAndUpdate(
    { _id: req.params.id, hotelId: req.params.hotelId },
    req.body,
    { new: true, runValidators: true }
  );
  if (!room) throw new AppError('Room not found', 404);
  res.json({ room });
});

exports.deleteRoom = asyncHandler(async (req, res) => {
  const room = await Room.findOneAndUpdate(
    { _id: req.params.id, hotelId: req.params.hotelId },
    { isActive: false },
    { new: true }
  );
  if (!room) throw new AppError('Room not found', 404);
  res.json({ message: 'Room deactivated', room });
});

exports.adminListRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.find({ hotelId: req.params.hotelId }).sort({ createdAt: -1 });
  res.json({ rooms });
});
