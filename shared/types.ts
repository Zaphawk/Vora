// Voya — shared types between app and server.
// Multi-leg trips are first-class: a trip is one or more destinations.

export type TripMode = 'unwind' | 'explore' | 'move' | 'luxe' | 'social' | 'family';
export type GroupType = 'solo' | 'couple' | 'family' | 'friends';
export type PlaceCategory =
  | 'food'
  | 'culture'
  | 'nature'
  | 'nightlife'
  | 'shopping'
  | 'daytrip'
  | 'hotel';

export interface ModeBlend {
  primary: TripMode;
  secondary?: TripMode;
  // 0–100, % weight on primary. 100 = pure primary, 50 = even blend.
  primaryWeight: number;
}

export interface TripLeg {
  id: string;
  destination: string;       // "Tokyo"
  country: string;           // "Japan"
  startDate: string;         // ISO date
  endDate: string;           // ISO date
  shortlistIds: string[];    // place ids saved to this leg
}

export interface Trip {
  id: string;
  name: string;              // user-named, or auto "Japan, May 2026"
  mode: ModeBlend;
  groupType: GroupType;
  groupSize: number;
  legs: TripLeg[];
  createdAt: string;
}

export type RealTalkField =
  | 'best_time'
  | 'what_locals_do'
  | 'what_to_order'
  | 'skip_if'
  | 'one_tip';

export interface RealTalkTip {
  field: RealTalkField;
  content: string;
  attribution?: string;      // "Tokyo local, 2025" — for seeded tips
}

export interface Place {
  id: string;
  name: string;
  city: string;              // "Tokyo"
  country: string;           // "Japan"
  neighbourhood?: string;    // "Yanaka"
  category: PlaceCategory;
  modes: TripMode[];         // modes this place fits well
  editorialBlurb: string;    // 2–3 sentences in Voya voice
  caveat?: string;           // honest caveat
  attribution?: string;      // "Michelin Bib Gourmand, 2024" — only if real
  bestTime?: string;         // "Morning", "Lunch only", "Sunset"
  approxDurationMin?: number;
  lat?: number;
  lng?: number;
  realTalk: RealTalkTip[];
  imageUrl?: string;
  // Open hours: simple weekly schedule. null = closed that day.
  hours?: { [day: string]: string | null }; // mon..sun
}

export interface CulturalGuide {
  destination: string;
  etiquette: string;
  dressCode: string;
  tipping: string;
  transport: string;
  practicalTips: string;
  modeNotes?: { [mode in TripMode]?: string };
}

export interface ItineraryActivity {
  slot: 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';
  placeId?: string;          // if it maps to a known place
  title: string;             // "Breakfast at Endo Sushi"
  narrative: string;         // editorial paragraph
  practicalNote?: string;    // "Cash only. Closed Sundays."
}

export interface ItineraryDay {
  dayNumber: number;         // 1, 2, ...
  date: string;              // ISO
  destination: string;       // "Kyoto"
  theme: string;             // "A slow day in Yanaka"
  opening: string;           // single-sentence opening line
  activities: ItineraryActivity[];
}

export interface Itinerary {
  tripId: string;
  legId: string;
  generatedAt: string;
  days: ItineraryDay[];
}
