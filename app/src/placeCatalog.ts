import type { Place } from './types';

export type PlaceCatalog = Record<string, Place>;

export function mergePlaceCatalog(current: PlaceCatalog, incoming: Place[]): PlaceCatalog {
  return incoming.reduce<PlaceCatalog>(
    (catalog, place) => ({ ...catalog, [place.id]: place }),
    { ...current },
  );
}

export function placesFromCatalog(catalog?: PlaceCatalog): Place[] {
  return catalog ? Object.values(catalog) : [];
}

export function resolvePlaces(catalog: PlaceCatalog | undefined, placeIds: string[]): Place[] {
  if (!catalog) return [];
  return placeIds
    .map(placeId => catalog[placeId])
    .filter((place): place is Place => Boolean(place));
}

export function discoveryFeed({
  demoMode,
  storedPlaces,
  remotePlaces,
  demoPlaces,
}: {
  demoMode: boolean;
  storedPlaces: Place[];
  remotePlaces?: Place[];
  demoPlaces: Place[];
}): Place[] {
  if (demoMode) return demoPlaces;
  return remotePlaces ?? storedPlaces;
}
