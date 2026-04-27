// Mirrors voya-mvp/shared/types.ts. Kept duplicated so the Expo project
// is self-contained (Metro bundler doesn't easily reach outside its root).

export type TripMode = 'unwind' | 'explore' | 'move' | 'luxe' | 'social' | 'family';
export type GroupType = 'solo' | 'couple' | 'family' | 'friends';
export type PlaceCategory =
  | 'food' | 'culture' | 'nature' | 'nightlife' | 'shopping' | 'daytrip' | 'hotel';

export interface ModeBlend {
  primary: TripMode;
  secondary?: TripMode;
  primaryWeight: number; // 0–100
}

export interface TripLeg {
  id: string;
  destination: string;
  country: string;
  startDate: string;
  endDate: string;
  shortlistIds: string[];
  skippedIds: string[];
}

export interface Trip {
  id: string;
  name: string;
  mode: ModeBlend;
  groupType: GroupType;
  groupSize: number;
  legs: TripLeg[];
  createdAt: string;
}

export type RealTalkField = 'best_time' | 'what_locals_do' | 'what_to_order' | 'skip_if' | 'one_tip';

export interface RealTalkTip {
  field: RealTalkField;
  content: string;
  attribution?: string;
}

export interface Place {
  id: string;
  name: string;
  city: string;
  country: string;
  neighbourhood?: string;
  category: PlaceCategory;
  modes: TripMode[];
  editorialBlurb: string;
  caveat?: string;
  attribution?: string;
  bestTime?: string;
  approxDurationMin?: number;
  lat?: number;
  lng?: number;
  realTalk: RealTalkTip[];
  imageUrl?: string;
}

export interface ItineraryActivity {
  slot: 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';
  placeId?: string;
  title: string;
  narrative: string;
  practicalNote?: string;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string;
  destination: string;
  theme: string;
  opening: string;
  activities: ItineraryActivity[];
}

export interface Itinerary {
  generatedAt: string;
  days: ItineraryDay[];
}

export const MODE_LABELS: Record<TripMode, { title: string; sub: string; icon: string }> = {
  unwind: { title: 'Unwind', sub: 'Slow, warm, unhurried', icon: '🍃' },
  explore: { title: 'Explore', sub: 'Curious, insider, local', icon: '✦' },
  move: { title: 'Move', sub: 'Active, full days', icon: '➤' },
  luxe: { title: 'Luxe', sub: 'Refined, considered', icon: '◆' },
  social: { title: 'Social', sub: 'Group, lively, late', icon: '◯' },
  family: { title: 'Family', sub: 'Practical, kid-aware', icon: '⌂' },
};

export const GROUP_LABELS: Record<GroupType, { title: string; icon: string }> = {
  solo: { title: 'Solo', icon: '●' },
  couple: { title: 'Couple', icon: '●●' },
  family: { title: 'Family', icon: '◆' },
  friends: { title: 'Friends', icon: '◯◯' },
};
