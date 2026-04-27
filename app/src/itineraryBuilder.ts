import type { Itinerary, ItineraryActivity, Place } from './types';
import { DEMO_PLACES } from './demoData';

const SLOTS: ItineraryActivity['slot'][] = ['morning', 'midday', 'afternoon', 'evening'];

export function buildSelectedItinerary({
  destination,
  startDate,
  selectedIds,
  places = DEMO_PLACES,
}: {
  destination: string;
  startDate: string;
  selectedIds: string[];
  places?: Place[];
}): Itinerary {
  const selected = selectedIds
    .map(id => places.find(place => place.id === id))
    .filter((place): place is Place => Boolean(place));

  if (selected.length === 0) {
    return { generatedAt: new Date().toISOString(), days: [] };
  }

  const days = chunk(selected, 4).map((dayPlaces, index) => ({
    dayNumber: index + 1,
    date: labelDate(startDate, index),
    destination,
    theme: themeFor(dayPlaces),
    opening: openingFor(dayPlaces),
    activities: dayPlaces.map((place, placeIndex) => activityFor(place, placeIndex)),
  }));

  return { generatedAt: new Date().toISOString(), days };
}

function activityFor(place: Place, index: number): ItineraryActivity {
  const duration = place.approxDurationMin ? durationLabel(place.approxDurationMin) : '1h';
  const type = categoryLabel(place.category);
  return {
    slot: SLOTS[index] ?? 'evening',
    placeId: place.id,
    title: place.name,
    narrative: `${type} · ${duration}`,
    practicalNote: place.bestTime ? `Best around ${place.bestTime.toLowerCase()}.` : undefined,
  };
}

function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}

function labelDate(startDate: string, offset: number) {
  const date = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return `Day ${offset + 1}`;
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function themeFor(places: Place[]) {
  const neighbourhoods = unique(places.map(place => place.neighbourhood).filter(Boolean) as string[]);
  if (neighbourhoods.length >= 2) return `${neighbourhoods.slice(0, 2).join(', ')} and saved favorites`;
  if (neighbourhoods.length === 1) return `${neighbourhoods[0]} at your pace`;
  return 'A day from your saved places';
}

function openingFor(places: Place[]) {
  const names = places.map(place => place.name).join(', ');
  return `Built only from your saved picks: ${names}.`;
}

function unique(items: string[]) {
  return [...new Set(items)];
}

function categoryLabel(category: Place['category']) {
  return ({
    culture: 'Cultural Site',
    food: 'Food Stop',
    nature: 'Nature',
    nightlife: 'Nightlife',
    shopping: 'Shopping',
    daytrip: 'Day Trip',
    hotel: 'Hotel',
  })[category];
}

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  if (minutes % 60 === 0) return `${minutes / 60}h`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes - hours * 60}m`;
}
