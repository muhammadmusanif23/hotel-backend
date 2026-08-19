const Booking = require('../models/Booking');

const overlapQuery = (roomId, checkIn, checkOut, excludeBookingId) => {
  const query = {
    roomId,
    status: { $nin: ['cancelled'] },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  return query;
};

const countOverlappingBookings = (roomId, checkIn, checkOut, excludeBookingId) =>
  Booking.countDocuments(overlapQuery(roomId, checkIn, checkOut, excludeBookingId));

const getRemainingUnits = async (room, checkIn, checkOut, excludeBookingId) => {
  if (!checkIn || !checkOut) return room.totalUnits;
  const count = await countOverlappingBookings(
    room._id,
    checkIn,
    checkOut,
    excludeBookingId
  );
  return Math.max(0, room.totalUnits - count);
};

module.exports = {
  overlapQuery,
  countOverlappingBookings,
  getRemainingUnits,
};
