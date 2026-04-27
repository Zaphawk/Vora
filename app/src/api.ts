// API client. Server runs on the dev machine; Expo Go (on phone) reaches it
// via the LAN IP, which Expo exposes via Constants.expoConfig.hostUri.
// Override with EXPO_PUBLIC_API_BASE if needed.

import Constants from 'expo-constants';
import type { Place, Itinerary, ModeBlend, GroupType, PlaceCategory } from './types';

function deriveBaseUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_BASE;
  if (override) return override;
  // hostUri looks like "192.168.0.237:8081" — strip port, use 3000.
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:3000`;
}

export const API_BASE = deriveBaseUrl();

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`${API_BASE}${path}`);
  if (!r.ok) throw new Error(`GET ${path} ${r.status}`);
  return r.json();
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`POST ${path} ${r.status}: ${await r.text()}`);
  return r.json();
}

export const api = {
  health: () => getJson<{ ok: boolean; model: string; places: number }>('/health'),
  places: (city?: string) => getJson<Place[]>(city ? `/places?city=${encodeURIComponent(city)}` : '/places'),
  place: (id: string) => getJson<Place>(`/places/${id}`),
  cultural: (destination: string) => getJson<any>(`/cultural/${encodeURIComponent(destination)}`),
  discovery: (input: { city: string; country?: string; mode: ModeBlend; category?: PlaceCategory }) =>
    postJson<{ places: Place[]; cached: boolean }>('/discovery', input),
  itinerary: (input: {
    destination: string;
    startDate: string;
    endDate: string;
    mode: ModeBlend;
    groupType?: GroupType;
    groupSize?: number;
    shortlistIds?: string[];
  }) => postJson<Itinerary>('/itinerary', input),
  startoff: (input: {
    destination: string;
    startDate: string;
    endDate: string;
    mode: ModeBlend;
    groupType?: GroupType;
    groupSize?: number;
  }) => postJson<Itinerary>('/itinerary/startoff', input),
};
