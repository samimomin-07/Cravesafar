import type { Venue } from '../types';

// The 13 real Kurnool launch targets (verified Dec 2026).
// They are labelled "launch target / onboarding in progress" in the UI —
// NOT claimed partners until each owner gives permission.
// Ratings are shown only where verified: Foresta 4.9, Idee Fixe 4.8, OTG 4.6.
// The same seed data lives in supabase/schema.sql for the real backend.
export const SEED_VENUES: Venue[] = [
  {
    id: 'foresta', slug: 'foresta', name: 'Foresta', category: 'cafe',
    area: 'Bangarpet Road', address: 'Ground Floor, Medum Prabhas Plaza, Bangarpet Rd, opp. Sri Rama Theatre, Kurnool 518004',
    timings: null, highlights: 'Multicuisine restaurant & cafe · North Indian · cafe-style seating',
    rating: 4.9, ratingCount: 15, status: 'launch_target', trail: null,
    minBill: 500, reward5: '10% off your bill', reward10: 'Free dessert', pinX: 46, pinY: 34,
  },
  {
    id: 'forza-cafe', slug: 'forza-cafe', name: 'Forza Cafe', category: 'cafe',
    area: 'SV Complex', address: 'SV Complex, Kurnool 518004',
    timings: '11 AM – 11 PM', highlights: 'Coffee shop · pizza, burgers, pasta, desserts',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: 'Free water bottle', reward10: 'Free ice cream', pinX: 58, pinY: 26,
  },
  {
    id: 'mamas-cafe', slug: 'mamas-cafe', name: "Mama's Cafe", category: 'cafe',
    area: 'Bellary Chowrasta', address: 'Hotel Radhakrishna, Bellary Chowrasta Rd, opp. Bajaj Showroom, beside 4th Town Police Station, Kurnool 518003',
    timings: '4 AM – 11:30 PM', highlights: 'Cafe & coffee shop · early-morning chai runs',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: 'Free chai/coffee upgrade', reward10: 'Free ice cream', pinX: 30, pinY: 44,
  },
  {
    id: 'chai-adda', slug: 'chai-adda', name: 'Chai Adda', category: 'cafe',
    area: 'Pump House Road', address: 'Shop No. 4, Haniman Complex, Illugu Nagar, Pump House Rd, near Auto Stand, Kurnool 518003',
    timings: '6 AM – 10 PM', highlights: 'Chai adda · the neighbourhood hangout',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: 'Free chai', reward10: 'Free snacks', pinX: 52, pinY: 48,
  },
  {
    id: 'saba-cafe', slug: 'saba-cafe', name: 'Saba Cafe', category: 'cafe',
    area: 'Risaldar Masjid Road', address: 'Risaldar Masjid Rd, opp. Mourya Hotel, Kurnool 518004',
    timings: '9:30 AM – 10 PM', highlights: 'Cafe & coffee shop',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: '10% off your bill', reward10: 'Free ice cream', pinX: 66, pinY: 40,
  },
  {
    id: 'rajavilas', slug: 'rajavilas', name: 'Rajavilas Restaurant', category: 'restaurant',
    area: 'Raj Vihar Road', address: 'Raj Vihar Road, near Zilla Parishad Rajavihar Complex, Kurnool 518004',
    timings: null, highlights: 'Telugu & Andhra cuisine · long-established local favourite',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: '10% off your bill', reward10: 'Free dessert', pinX: 40, pinY: 58,
  },
  {
    id: 'ajwa', slug: 'ajwa', name: 'Ajwa Restaurant', category: 'restaurant',
    area: 'Railway Station Road', address: 'Railway Station Rd, Pumphouse Circle, Ashok Nagar, Kurnool 518005',
    timings: null, highlights: 'Andhra fare & biryani',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: 'Free water bottle', reward10: 'Free ice cream', pinX: 62, pinY: 60,
  },
  {
    id: 'madhu-family', slug: 'madhu-family', name: 'Madhu Family Restaurant', category: 'restaurant',
    area: 'Bellary Road', address: 'Opp. Vidyut Bhavan, Bellary Rd, Kurnool 518003',
    timings: null, highlights: 'Family dining · generous portions',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: '10% off your bill', reward10: 'Free dessert', pinX: 24, pinY: 64,
  },
  {
    id: 'polar-bear', slug: 'polar-bear', name: 'Polar Bear', category: 'dessert',
    area: 'Nandyal Checkpost', address: 'SP Sadan Complex, Nandyal Checkpost, Engineers Colony-2, Krishna Nagar, Kurnool 518002',
    timings: '11 AM – 12 AM', highlights: 'The Ice Cream Sundae Zone · sundaes, shakes, desserts',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: 'Free scoop upgrade', reward10: 'Free sundae', pinX: 74, pinY: 72,
  },
  {
    id: 'g-creamery-pizzeria', slug: 'g-creamery-pizzeria', name: 'G Creamery & Pizzeria', category: 'restaurant',
    area: 'Venkataramana Colony', address: 'H.N Plaza, Main Road, near AP Tourism Building, Venkataramana Colony, Ashok Nagar, Kurnool',
    timings: '11 AM – 11 PM', highlights: 'Pizza, burgers, desserts, momos · "Slices, scoops & slow moments"',
    rating: null, ratingCount: null, status: 'launch_target', trail: null,
    minBill: 500, reward5: '10% off your bill', reward10: 'Free ice cream', pinX: 78, pinY: 52,
  },
  {
    id: 'idee-fixe', slug: 'idee-fixe', name: 'Idee Fixe Kaffee Haus', category: 'cafe',
    area: 'NH-44, Dinnedevarapadu', address: 'NH 44, Hyderabad–Bengaluru Highway, beside On The Go Food Vibes, Dinnedevarapadu, Kurnool 518003',
    timings: '8 AM – 11 PM', highlights: 'Specialty coffee · pour-over · brownies',
    rating: 4.8, ratingCount: 530, status: 'launch_target', trail: 'NH-44 Food Trail',
    minBill: 500, reward5: 'Free coffee upgrade', reward10: 'Free brownie', pinX: 34, pinY: 84,
  },
  {
    id: 'otg', slug: 'otg', name: 'OTG — On The Go Food Vibes', category: 'restaurant',
    area: 'NH-44, Dinnedevarapadu', address: 'NH 44, Hyderabad–Bengaluru Highway, Dinnedevarapadu, Kurnool 518003',
    timings: '7 AM – 11 PM', highlights: 'Biryani, Mughlai, North Indian & South Indian breakfast',
    rating: 4.6, ratingCount: 5422, status: 'launch_target', trail: 'NH-44 Food Trail',
    minBill: 500, reward5: '10% off your bill', reward10: 'Free dessert', pinX: 48, pinY: 90,
  },
  {
    id: 'pista-house', slug: 'pista-house', name: 'Pista House Kurnool', category: 'restaurant',
    area: 'NH-44, Dinnedevarapadu', address: 'NH 44, Hyderabad–Bengaluru Highway, Dinnedevarapadu, Kurnool 518002',
    timings: '6 AM – 12:30 AM', highlights: 'Hyderabadi biryani, kebabs, haleem, bakery & zafrani chai cafe',
    rating: null, ratingCount: null, status: 'launch_target', trail: 'NH-44 Food Trail',
    minBill: 500, reward5: 'Free zafrani chai', reward10: '10% off your bill', pinX: 62, pinY: 84,
  },
];
