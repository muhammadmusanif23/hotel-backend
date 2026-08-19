const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hotel',
      required: true,
      index: true,
    },
    roomType: { type: String, required: [true, 'Room type is required'], trim: true },
    pricePerNight: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    capacity: { type: Number, required: true, min: 1 },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    totalUnits: { type: Number, required: true, min: 1, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
