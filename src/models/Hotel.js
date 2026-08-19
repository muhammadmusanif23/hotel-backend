const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Hotel name is required'], trim: true },
    location: {
      city: { type: String, required: [true, 'City is required'], trim: true },
      country: { type: String, required: [true, 'Country is required'], trim: true },
      address: { type: String, default: '', trim: true },
    },
    description: { type: String, default: '' },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

hotelSchema.index({ 'location.city': 1, isActive: 1 });

module.exports = mongoose.model('Hotel', hotelSchema);
