// Shared types for CraveSafar. The UI only talks to these shapes,
// whether data comes from demo localStorage or from Supabase.

export type VenueCategory = 'cafe' | 'restaurant' | 'dessert';

export interface Venue {
  id: string; // slug in demo mode, uuid in Supabase mode
  slug: string;
  name: string;
  category: VenueCategory;
  area: string;
  address: string;
  timings: string | null; // null = "Timings to confirm with owner"
  highlights: string; // menu / what it's known for
  rating: number | null; // only where verified — never invented
  ratingCount: number | null;
  status: 'launch_target' | 'partner' | 'paused';
  trail: string | null; // e.g. "NH-44 Food Trail"
  minBill: number; // stamp only when bill > minBill (owner-customisable)
  reward5: string; // reward title at 5 stamps
  reward10: string; // reward title at 10 stamps
  // Position on the stylised dotted map, in % of map width/height.
  pinX: number;
  pinY: number;
}

export interface Stamp {
  id: string;
  venueId: string;
  mobile: string; // customer mobile the stamp belongs to
  billAmount: number;
  day: string; // YYYY-MM-DD — one stamp per customer per venue per day
  createdAt: string;
}

export interface Redemption {
  id: string;
  venueId: string;
  mobile: string;
  level: 5 | 10;
  rewardTitle: string;
  redeemedAt: string;
}

export type Tab = 'map' | 'stamps' | 'rewards' | 'profile';
export type CategoryFilter = 'all' | 'cafe' | 'restaurant' | 'offers';
