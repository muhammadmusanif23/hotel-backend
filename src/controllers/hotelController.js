const Hotel = require('../models/Hotel');
const Room = require('../models/Room');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { getRemainingUnits } = require('../utils/overlap');

const parseDate = (value) => (value ? new Date(value) : null);

exports.listHotels = asyncHandler(async (req, res) => {
  const { city, checkIn, checkOut, guests } = req.query;
  const guestCount = guests ? Number(guests) : 0;
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);

  const hotelFilter = { isActive: true };
  if (city) {
    hotelFilter['location.city'] = new RegExp(city.trim(), 'i');
  }

  const hotels = await Hotel.find(hotelFilter).sort({ createdAt: -1 });

  if (!guestCount && !checkInDate) {
    return res.json({ hotels });
  }

  const hotelIds = hotels.map((h) => h._id);
  const roomFilter = { hotelId: { $in: hotelIds }, isActive: true };
  if (guestCount) roomFilter.capacity = { $gte: guestCount };

  const rooms = await Room.find(roomFilter);
  const availableHotelIds = new Set();

  await Promise.all(
    rooms.map(async (room) => {
      if (!checkInDate || !checkOutDate) {
        availableHotelIds.add(String(room.hotelId));
        return;
      }
      const remaining = await getRemainingUnits(room, checkInDate, checkOutDate);
      if (remaining > 0) availableHotelIds.add(String(room.hotelId));
    })
  );

  res.json({
    hotels: hotels.filter((h) => availableHotelIds.has(String(h._id))),
  });
});

exports.getHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel || !hotel.isActive) {
    throw new AppError('Hotel not found', 404);
  }

  const { checkIn, checkOut, guests } = req.query;
  const guestCount = guests ? Number(guests) : 0;
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);

  const roomFilter = { hotelId: hotel._id, isActive: true };
  if (guestCount) roomFilter.capacity = { $gte: guestCount };

  const rooms = await Room.find(roomFilter);
  const roomsWithAvailability = await Promise.all(
    rooms.map(async (room) => {
      const remaining = await getRemainingUnits(room, checkInDate, checkOutDate);
      return { ...room.toObject(), remainingUnits: remaining };
    })
  );

  res.json({ hotel, rooms: roomsWithAvailability });
});

exports.createHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ hotel });
});

exports.updateHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!hotel) throw new AppError('Hotel not found', 404);
  res.json({ hotel });
});

exports.deleteHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!hotel) throw new AppError('Hotel not found', 404);
  await Room.updateMany({ hotelId: hotel._id }, { isActive: false });
  res.json({ message: 'Hotel deactivated', hotel });
});

exports.adminListHotels = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find().sort({ createdAt: -1 });
  res.json({ hotels });
});
