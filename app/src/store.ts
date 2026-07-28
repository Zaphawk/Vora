// Single source of truth for the in-progress trip + per-leg shortlists +
// generated itineraries. Zustand keeps this dead simple; no persistence
// in MVP — refresh the app and you start over.

import { create } from 'zustand';
import { mergePlaceCatalog, type PlaceCatalog } from './placeCatalog';
import type { Trip, TripLeg, ModeBlend, GroupType, Itinerary, Place } from './types';

interface VoyaState {
  trip: Trip | null;
  itineraries: Record<string, Itinerary>; // legId -> itinerary
  placesByLeg: Record<string, PlaceCatalog>;

  startTrip: (input: {
    name: string;
    mode: ModeBlend;
    groupType: GroupType;
    groupSize: number;
    legs: { destination: string; country: string; startDate: string; endDate: string }[];
  }) => void;

  toggleShortlist: (legId: string, placeId: string) => void;
  setPlaceDecision: (legId: string, placeId: string, decision: 'want' | 'neutral' | 'skip') => void;
  isShortlisted: (legId: string, placeId: string) => boolean;
  isSkipped: (legId: string, placeId: string) => boolean;
  setPlacesForLeg: (legId: string, places: Place[]) => void;
  setItinerary: (legId: string, itinerary: Itinerary) => void;
  reset: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const useStore = create<VoyaState>((set, get) => ({
  trip: null,
  itineraries: {},
  placesByLeg: {},

  startTrip: ({ name, mode, groupType, groupSize, legs }) => {
    const trip: Trip = {
      id: uid(),
      name,
      mode,
      groupType,
      groupSize,
      legs: legs.map(l => ({ ...l, id: uid(), shortlistIds: [], skippedIds: [] })),
      createdAt: new Date().toISOString(),
    };
    set({ trip, itineraries: {}, placesByLeg: {} });
  },

  toggleShortlist: (legId, placeId) => {
    const trip = get().trip;
    if (!trip) return;
    const legs: TripLeg[] = trip.legs.map(l => {
      if (l.id !== legId) return l;
      const has = l.shortlistIds.includes(placeId);
      return {
        ...l,
        shortlistIds: has ? l.shortlistIds.filter(p => p !== placeId) : [...l.shortlistIds, placeId],
        skippedIds: l.skippedIds.filter(p => p !== placeId),
      };
    });
    set({ trip: { ...trip, legs } });
  },

  setPlaceDecision: (legId, placeId, decision) => {
    const trip = get().trip;
    if (!trip) return;
    const legs: TripLeg[] = trip.legs.map(l => {
      if (l.id !== legId) return l;
      if (decision === 'want') {
        return {
          ...l,
          shortlistIds: l.shortlistIds.includes(placeId) ? l.shortlistIds : [...l.shortlistIds, placeId],
          skippedIds: l.skippedIds.filter(p => p !== placeId),
        };
      }
      if (decision === 'skip') {
        return {
          ...l,
          shortlistIds: l.shortlistIds.filter(p => p !== placeId),
          skippedIds: l.skippedIds.includes(placeId) ? l.skippedIds : [...l.skippedIds, placeId],
        };
      }
      return {
        ...l,
        shortlistIds: l.shortlistIds.filter(p => p !== placeId),
        skippedIds: l.skippedIds.filter(p => p !== placeId),
      };
    });
    set({ trip: { ...trip, legs } });
  },

  isShortlisted: (legId, placeId) => {
    const leg = get().trip?.legs.find(l => l.id === legId);
    return leg ? leg.shortlistIds.includes(placeId) : false;
  },

  isSkipped: (legId, placeId) => {
    const leg = get().trip?.legs.find(l => l.id === legId);
    return leg ? leg.skippedIds.includes(placeId) : false;
  },

  setPlacesForLeg: (legId, places) => {
    set(state => ({
      placesByLeg: {
        ...state.placesByLeg,
        [legId]: mergePlaceCatalog(state.placesByLeg[legId] ?? {}, places),
      },
    }));
  },

  setItinerary: (legId, itinerary) => {
    set(s => ({ itineraries: { ...s.itineraries, [legId]: itinerary } }));
  },

  reset: () => set({ trip: null, itineraries: {}, placesByLeg: {} }),
}));
