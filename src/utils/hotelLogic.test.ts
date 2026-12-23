import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateComfortRecommendations,
  calculateInvoiceBreakdown,
  calculateNights,
  hasBookingConflict,
} from './hotelLogic';
import type { Booking, ComfortPreference, Room, RoomRating } from '../types/stayease';

const sampleRooms: Room[] = [
  {
    id: 'r-204',
    roomNumber: '204',
    category: 'Deluxe',
    pricePerNight: 220,
    floor: 2,
    bedType: 'King',
    maxOccupancy: 2,
    view: 'Garden',
    noiseLevel: 'Quiet',
    lighting: 'Warm',
    acProfile: 'Cool',
    facilities: ['Wi-Fi', 'Balcony'],
    description: 'Calm garden room',
    imageUrl: '/room.jpg',
    status: 'Available',
  },
  {
    id: 'r-305',
    roomNumber: '305',
    category: 'Executive',
    pricePerNight: 290,
    floor: 3,
    bedType: 'Double',
    maxOccupancy: 3,
    view: 'City',
    noiseLevel: 'Lively',
    lighting: 'Bright',
    acProfile: 'Warm',
    facilities: ['Wi-Fi', 'Desk'],
    description: 'City view room',
    imageUrl: '/room2.jpg',
    status: 'Available',
  },
  {
    id: 'r-401',
    roomNumber: '401',
    category: 'Suite',
    pricePerNight: 420,
    floor: 4,
    bedType: 'King',
    maxOccupancy: 4,
    view: 'Garden',
    noiseLevel: 'Quiet',
    lighting: 'Warm',
    acProfile: 'Cool',
    facilities: ['Wi-Fi', 'Bathtub'],
    description: 'Unreviewed garden suite',
    imageUrl: '/room3.jpg',
    status: 'Available',
  },
];

const sampleRatings: RoomRating[] = [1, 2, 3].map((i) => ({
  id: `rev-${i}`,
  roomId: 'r-204',
  roomNumber: '204',
  bookingId: `b-${i}`,
  customerId: `c-${i}`,
  customerName: `Guest ${i}`,
  cleanliness: 5,
  bedComfort: 5,
  noiseLevel: 5,
  lighting: 4,
  ac: 4,
  bathroom: 5,
  roomView: 5,
  overall: 4.8,
  comment: 'Spotless and wonderfully quiet.',
  verified: true,
  createdAt: '2026-12-01T10:00:00Z',
}));

const quietGardenPref: ComfortPreference = {
  id: 'p1',
  customerId: 'c1',
  noise: 'Quiet',
  temperature: 'Cool',
  lighting: 'Warm',
  view: 'Garden',
  bedType: 'King',
  preferredFloor: 'Low',
  cleanlinessImportance: 5,
  bedComfortImportance: 5,
  noiseSensitivity: 5,
};

test('calculateNights computes exact night count and guards invalid dates', () => {
  assert.equal(calculateNights('2026-12-20', '2026-12-24'), 4);
  assert.equal(calculateNights('2026-12-24', '2026-12-20'), 0);
  assert.equal(calculateNights('2026-12-20', '2026-12-20'), 0);
});

test('hasBookingConflict prevents overlapping active reservations', () => {
  const bookings: Booking[] = [
    {
      id: 'b1',
      bookingCode: 'SE1001',
      customerId: 'c1',
      customerName: 'Alex',
      customerEmail: 'alex@example.com',
      roomId: 'r-204',
      roomNumber: '204',
      roomCategory: 'Deluxe',
      checkIn: '2026-12-20',
      checkOut: '2026-12-24',
      guests: 2,
      nights: 4,
      totalPrice: 880,
      status: 'Confirmed',
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'b2',
      bookingCode: 'SE1002',
      customerId: 'c2',
      customerName: 'Sam',
      customerEmail: 'sam@example.com',
      roomId: 'r-204',
      roomNumber: '204',
      roomCategory: 'Deluxe',
      checkIn: '2026-12-25',
      checkOut: '2026-12-27',
      guests: 1,
      nights: 2,
      totalPrice: 440,
      status: 'Cancelled',
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];
  assert.ok(hasBookingConflict(bookings, 'r-204', '2026-12-22', '2026-12-26'));
  assert.equal(hasBookingConflict(bookings, 'r-204', '2026-12-24', '2026-12-26'), undefined);
  assert.equal(hasBookingConflict(bookings, 'r-204', '2026-12-25', '2026-12-28'), undefined);
});

test('Comfort Zone ranks matching highly rated rooms highest and treats missing reviews neutrally', () => {
  const recs = calculateComfortRecommendations(sampleRooms, sampleRatings, quietGardenPref);
  assert.equal(recs[0].room.roomNumber, '204');
  assert.ok(recs[0].score >= 85);
  assert.equal(recs[0].hasInsufficientReviews, false);

  const unreviewed = recs.find((r) => r.room.roomNumber === '401');
  assert.ok(unreviewed);
  assert.equal(unreviewed.hasInsufficientReviews, true);
  assert.ok(unreviewed.score > recs.find((r) => r.room.roomNumber === '305')!.score);
});

test('calculateInvoiceBreakdown calculates subtotal, discount, tax, and total accurately', () => {
  const breakdown = calculateInvoiceBreakdown({
    booking: {
      id: 'b1',
      bookingCode: 'SE1001',
      customerId: 'c1',
      customerName: 'Alex',
      customerEmail: 'alex@example.com',
      roomId: 'r-204',
      roomNumber: '204',
      roomCategory: 'Deluxe',
      checkIn: '2026-12-20',
      checkOut: '2026-12-23',
      guests: 2,
      nights: 3,
      totalPrice: 660,
      status: 'Checked Out',
      createdAt: '2026-12-01T00:00:00Z',
    },
    roomPricePerNight: 220,
    foodCharges: 80,
    serviceCharges: 20,
    discount: 60,
    taxRate: 0.12,
  });
  assert.equal(breakdown.roomCharges, 660);
  assert.equal(breakdown.subtotal, 760);
  assert.equal(breakdown.taxAmount, 84);
  assert.equal(breakdown.totalAmount, 784);
});
