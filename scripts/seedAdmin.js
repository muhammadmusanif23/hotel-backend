require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Hotel = require('../src/models/Hotel');
const Room = require('../src/models/Room');

const hotelsSeed = [
  {
    name: 'Grand Harbour House',
    location: {
      city: 'Karachi',
      country: 'Pakistan',
      address: '14 Clifton Marine Drive',
    },
    description:
      'A waterfront hideaway with teak interiors, a courtyard pool, and rooms that open to the Arabian Sea. Breakfast is served on the terrace until late morning.',
    amenities: ['Sea view', 'Pool', 'Spa', 'Free Wi-Fi', 'Airport transfer', 'Restaurant'],
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80',
    ],
    rooms: [
      {
        roomType: 'Deluxe King',
        pricePerNight: 145,
        capacity: 2,
        totalUnits: 8,
        amenities: ['King bed', 'Rain shower', 'Work desk'],
        images: [
          'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',
        ],
      },
      {
        roomType: 'Family Suite',
        pricePerNight: 220,
        capacity: 4,
        totalUnits: 4,
        amenities: ['Two bedrooms', 'Living area', 'Bathtub'],
        images: [
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
        ],
      },
    ],
  },
  {
    name: 'Cedar Court Islamabad',
    location: {
      city: 'Islamabad',
      country: 'Pakistan',
      address: 'F-6 Super Market Lane',
    },
    description:
      'Quiet rooms under the Margalla foothills. Walk to cafes, then return for a wood-fired dinner in the garden pavilion.',
    amenities: ['Garden', 'Parking', 'Gym', 'Free Wi-Fi', 'Pet friendly'],
    images: [
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1600&q=80',
    ],
    rooms: [
      {
        roomType: 'Garden Queen',
        pricePerNight: 98,
        capacity: 2,
        totalUnits: 10,
        amenities: ['Garden view', 'Queen bed', 'Coffee maker'],
        images: [
          'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
        ],
      },
      {
        roomType: 'Hill Suite',
        pricePerNight: 175,
        capacity: 3,
        totalUnits: 5,
        amenities: ['Mountain view', 'Balcony', 'Soaking tub'],
        images: [
          'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
        ],
      },
    ],
  },
  {
    name: 'The Indus Atelier',
    location: {
      city: 'Lahore',
      country: 'Pakistan',
      address: '22 Mall Road',
    },
    description:
      'A restored colonial townhouse near the old city. High ceilings, tiled courtyards, and a rooftop that looks toward Badshahi Mosque.',
    amenities: ['Rooftop', 'Heritage building', 'Free Wi-Fi', 'Concierge', 'Cafe'],
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=80',
    ],
    rooms: [
      {
        roomType: 'Courtyard Double',
        pricePerNight: 110,
        capacity: 2,
        totalUnits: 6,
        amenities: ['Courtyard view', 'Vintage furnishings'],
        images: [
          'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80',
        ],
      },
      {
        roomType: 'Rooftop Loft',
        pricePerNight: 190,
        capacity: 2,
        totalUnits: 3,
        amenities: ['Private terrace', 'City view', 'Rain shower'],
        images: [
          'https://images.unsplash.com/photo-1505693416388-bb6ce8f84fad?auto=format&fit=crop&w=1200&q=80',
        ],
      },
    ],
  },
];

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set');
  await mongoose.connect(uri);

  const email = (process.env.ADMIN_EMAIL || 'admin@grandhotelpk.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin123!';
  const name = process.env.ADMIN_NAME || 'Grand Hotel Admin';

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({ name, email, password, role: 'admin', phone: '+92 300 0000000' });
    console.log(`Created admin: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  const existing = await Hotel.countDocuments();
  if (existing === 0) {
    for (const item of hotelsSeed) {
      const { rooms, ...hotelData } = item;
      const hotel = await Hotel.create({ ...hotelData, createdBy: admin._id });
      await Room.insertMany(rooms.map((room) => ({ ...room, hotelId: hotel._id })));
      console.log(`Seeded hotel: ${hotel.name}`);
    }
  } else {
    console.log('Hotels already present; skipped sample data');
  }

  await mongoose.disconnect();
  console.log('Seed complete');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
