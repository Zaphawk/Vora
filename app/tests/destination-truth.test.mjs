import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSelectedItinerary } from '../src/itineraryBuilder.ts';
import {
  discoveryFeed,
  mergePlaceCatalog,
  resolvePlaces,
} from '../src/placeCatalog.ts';

const tokyoPlaces = [
  {
    id: 'tokyo-yanaka',
    name: 'Yanaka Ginza',
    city: 'Tokyo',
    country: 'Japan',
    neighbourhood: 'Yanaka',
    category: 'culture',
    modes: ['explore'],
    editorialBlurb: 'A compact shopping street for a slower Tokyo morning.',
    bestTime: 'Morning',
    approxDurationMin: 75,
    realTalk: [],
  },
  {
    id: 'tokyo-kagurazaka',
    name: 'Kagurazaka',
    city: 'Tokyo',
    country: 'Japan',
    neighbourhood: 'Shinjuku',
    category: 'food',
    modes: ['explore'],
    editorialBlurb: 'Side streets, small restaurants, and an evening walking route.',
    bestTime: 'Evening',
    approxDurationMin: 90,
    realTalk: [],
  },
];

const lisbonDemo = [{
  id: 'miradouro-graca',
  name: 'Miradouro da Graca',
  city: 'Lisbon',
  country: 'Portugal',
  neighbourhood: 'Graca',
  category: 'culture',
  modes: ['explore'],
  editorialBlurb: 'Demo-only Lisbon place.',
  realTalk: [],
}];

test('a real Tokyo trip never receives Lisbon demo places', () => {
  const catalog = mergePlaceCatalog({}, tokyoPlaces);
  const liveFeed = discoveryFeed({
    demoMode: false,
    storedPlaces: [],
    remotePlaces: tokyoPlaces,
    demoPlaces: lisbonDemo,
  });
  const offlineFeed = discoveryFeed({
    demoMode: false,
    storedPlaces: Object.values(catalog),
    demoPlaces: lisbonDemo,
  });

  assert.deepEqual(liveFeed.map(place => place.city), ['Tokyo', 'Tokyo']);
  assert.deepEqual(offlineFeed.map(place => place.city), ['Tokyo', 'Tokyo']);
  assert.equal([...liveFeed, ...offlineFeed].some(place => place.city === 'Lisbon'), false);
});

test('generated Tokyo records survive selection into the itinerary', () => {
  const catalog = mergePlaceCatalog({}, tokyoPlaces);
  const selected = resolvePlaces(catalog, ['tokyo-kagurazaka', 'tokyo-yanaka']);
  const itinerary = buildSelectedItinerary({
    destination: 'Tokyo',
    startDate: '2026-10-12',
    selectedIds: selected.map(place => place.id),
    places: Object.values(catalog),
  });

  assert.equal(selected.length, 2);
  assert.deepEqual(
    itinerary.days.flatMap(day => day.activities.map(activity => activity.placeId)),
    ['tokyo-kagurazaka', 'tokyo-yanaka'],
  );
  assert.equal(itinerary.days.every(day => day.destination === 'Tokyo'), true);
  assert.equal(JSON.stringify(itinerary).includes('Lisbon'), false);
});

test('Lisbon fixtures remain available only in explicit demo mode', () => {
  const feed = discoveryFeed({
    demoMode: true,
    storedPlaces: tokyoPlaces,
    remotePlaces: tokyoPlaces,
    demoPlaces: lisbonDemo,
  });

  assert.deepEqual(feed.map(place => place.city), ['Lisbon']);
});
