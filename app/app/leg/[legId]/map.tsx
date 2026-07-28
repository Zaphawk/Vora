import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEMO_PLACES, DEMO_SELECTED_IDS } from '../../../src/demoData';
import { buildSelectedItinerary } from '../../../src/itineraryBuilder';
import { placesFromCatalog, resolvePlaces } from '../../../src/placeCatalog';
import { useStore } from '../../../src/store';
import type { Place, PlaceCategory } from '../../../src/types';
import { colors, fonts, spacing, type } from '../../../src/theme';

type Layer = 'flow' | 'crowds' | 'transit';

type MapPlace = {
  id: string;
  name: string;
  area: string;
  category: string;
  x: `${number}%`;
  y: `${number}%`;
  score: number;
  walk: string;
  insight: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const MAP_POSITIONS: { x: `${number}%`; y: `${number}%` }[] = [
  { x: '58%', y: '22%' },
  { x: '64%', y: '42%' },
  { x: '40%', y: '55%' },
  { x: '28%', y: '72%' },
  { x: '72%', y: '67%' },
  { x: '28%', y: '30%' },
];

const LAYERS: { id: Layer; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'flow', label: 'Flow', icon: 'git-branch-outline' },
  { id: 'crowds', label: 'Crowds', icon: 'people-outline' },
  { id: 'transit', label: 'Transit', icon: 'train-outline' },
];

const LAYER_DETAILS: Record<Layer, string> = {
  flow: 'Showing the order of the places saved for this trip.',
  crowds: 'Crowd guidance uses each saved place’s available timing notes.',
  transit: 'Transit guidance keeps the selected stops together as one route preview.',
};

export default function MapInsightsScreen() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const setItinerary = useStore(s => s.setItinerary);
  const storedLeg = trip?.legs.find(leg => leg.id === legId);
  const placeCatalog = useStore(s => legId ? s.placesByLeg[legId] : undefined);
  const demoMode = !trip;
  const destination = storedLeg?.destination ?? (demoMode ? 'Lisbon' : 'Trip');
  const catalogPlaces = useMemo(
    () => demoMode ? DEMO_PLACES : placesFromCatalog(placeCatalog),
    [demoMode, placeCatalog],
  );
  const selectedRecords = useMemo(() => {
    const ids = storedLeg?.shortlistIds ?? (demoMode ? DEMO_SELECTED_IDS.slice(0, 4) : []);
    return resolvePlaces(
      Object.fromEntries(catalogPlaces.map(place => [place.id, place])),
      ids,
    );
  }, [catalogPlaces, demoMode, storedLeg?.shortlistIds]);
  const mapPlaces = useMemo(() => buildMapPlaces(selectedRecords), [selectedRecords]);
  const [activeLayer, setActiveLayer] = useState<Layer>('flow');
  const [selectedId, setSelectedId] = useState('');
  const [routeStatus, setRouteStatus] = useState('Previewing the saved places for this trip.');

  useEffect(() => {
    if (!mapPlaces.some(place => place.id === selectedId)) {
      setSelectedId(mapPlaces[0]?.id ?? '');
    }
  }, [mapPlaces, selectedId]);

  const selectedPlace = useMemo(
    () => mapPlaces.find(place => place.id === selectedId) ?? mapPlaces[0],
    [mapPlaces, selectedId],
  );
  const selectedRecord = useMemo(
    () => selectedRecords.find(place => place.id === selectedPlace?.id),
    [selectedPlace?.id, selectedRecords],
  );
  const selectedIds = useMemo(() => mapPlaces.map(place => place.id), [mapPlaces]);
  const routeSummary = useMemo(() => mapPlaces.map(place => place.area).join(' -> '), [mapPlaces]);
  const routeDuration = useMemo(() => {
    const minutes = selectedRecords.reduce((total, place) => total + (place.approxDurationMin ?? 0), 0);
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (hours === 0) return remaining ? `${remaining}m planned` : 'Timing open';
    return remaining ? `${hours}h ${remaining}m planned` : `${hours}h planned`;
  }, [selectedRecords]);
  const insights = useMemo(() => buildInsights(destination, selectedRecords), [destination, selectedRecords]);

  const previewRoute = () => {
    setActiveLayer('flow');
    setSelectedId(mapPlaces[0]?.id ?? '');
    setRouteStatus(mapPlaces.length ? `Route preview centered on ${mapPlaces[0].name}.` : 'Save places to preview a route.');
  };

  const selectLayer = (layer: Layer) => {
    setActiveLayer(layer);
    setRouteStatus(`${LAYERS.find(item => item.id === layer)?.label ?? 'Map'} layer active.`);
  };

  const selectPin = (id: string) => {
    setSelectedId(id);
    const place = mapPlaces.find(item => item.id === id);
    if (place) setRouteStatus(`${place.name} selected from the route pins.`);
  };

  const useRoute = () => {
    if (legId) {
      setItinerary(legId, buildSelectedItinerary({
        destination,
        startDate: storedLeg?.startDate ?? new Date().toISOString().slice(0, 10),
        selectedIds,
        places: catalogPlaces,
      }));
    }
    setRouteStatus('Route saved to itinerary.');
    router.push(`/leg/${legId}/itinerary`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[type.body, { fontWeight: '800' }]}>{destination} map</Text>
          <Pressable
            onPress={previewRoute}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="navigate-outline" size={18} color={colors.text} />
          </Pressable>
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <Text style={type.label}>Map insights</Text>
          <Text style={[type.h1, { marginTop: spacing.xs }]}>See the day before you commit to it.</Text>
          <Text style={[type.bodySm, { marginTop: spacing.sm }]}>
            Voya clusters your shortlist into practical routes, crowd windows, and easy pivots.
          </Text>
        </View>

        <View style={{
          marginTop: spacing.lg,
          backgroundColor: colors.surface,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 3,
          flexDirection: 'row',
        }}>
          {LAYERS.map(layer => (
            <Pressable
              key={layer.id}
              onPress={() => selectLayer(layer.id)}
              style={{
                flex: 1,
                height: 36,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 5,
                backgroundColor: activeLayer === layer.id ? colors.primary : 'transparent',
              }}
            >
              <Ionicons name={layer.icon} size={15} color={activeLayer === layer.id ? colors.surface : colors.textMuted} />
              <Text style={[type.bodySm, { color: activeLayer === layer.id ? colors.surface : colors.textMuted, fontWeight: '800' }]}>
                {layer.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={[type.bodySm, { marginTop: spacing.sm, color: colors.text }]}>
          {LAYER_DETAILS[activeLayer]}
        </Text>

        <View style={{
          marginTop: spacing.md,
          height: 360,
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: colors.surfaceAlt,
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <MapCanvas activeLayer={activeLayer} selectedId={selectedId} places={mapPlaces} onSelect={selectPin} />
        </View>

        {selectedPlace ? (
          <View style={{
            marginTop: spacing.md,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.md,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                backgroundColor: colors.greenSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons name={selectedPlace.icon} size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 19, color: colors.text, fontWeight: '900' }}>
                  {selectedPlace.name}
                </Text>
                <Text style={[type.bodySm, { marginTop: 2 }]}>{selectedPlace.category} · {selectedPlace.area} · {selectedPlace.walk}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: fonts.body, fontSize: 18, color: colors.primary, fontWeight: '900' }}>{selectedPlace.score}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.textMuted }}>fit</Text>
              </View>
            </View>
            <Text style={[type.bodySm, { color: colors.text, marginTop: spacing.md }]}>{selectedPlace.insight}</Text>
            <Text style={[type.bodySm, { marginTop: spacing.sm }]}>
              Saved ID: {selectedPlace.id} · {categoryLabel(selectedRecord?.category)}
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: spacing.md, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: spacing.lg }}>
            <Text style={[type.h3, { textAlign: 'center' }]}>No saved places to map</Text>
            <Text style={[type.bodySm, { marginTop: spacing.sm, textAlign: 'center' }]}>
              Save {destination} places in discovery, then return to preview them here.
            </Text>
          </View>
        )}

        <View style={{ marginTop: spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm }}>
            <Text style={[type.bodySm, { color: colors.text, fontWeight: '900' }]}>Route intelligence</Text>
            <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>{mapPlaces.length} stops · {routeDuration}</Text>
          </View>
          <View style={{ gap: spacing.sm }}>
            {insights.map(insight => (
              <View key={insight.title} style={{
                minHeight: 66,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                padding: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
              }}>
                <View style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.amberSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Ionicons name={insight.icon as keyof typeof Ionicons.glyphMap} size={17} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.text, fontWeight: '900' }}>{insight.title}</Text>
                  <Text style={[type.bodySm, { marginTop: 2 }]}>{insight.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={previewRoute}
          style={({ pressed }) => ({
            marginTop: spacing.lg,
            borderRadius: 12,
            backgroundColor: colors.primary,
            padding: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            opacity: pressed ? 0.86 : 1,
          })}
        >
          <MaterialCommunityIcons name="map-marker-path" size={26} color={colors.surface} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.surface, fontWeight: '900' }}>Suggested route</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: '#FFFFFFC9', marginTop: 2 }}>
              {routeSummary || 'Save places first'}. Tap to refocus the route.
            </Text>
          </View>
        </Pressable>

        <View style={{
          marginTop: spacing.sm,
          minHeight: 42,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}>
          <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
          <Text style={[type.bodySm, { flex: 1, color: colors.text }]}>{routeStatus}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
          <Pressable
            onPress={() => router.push(`/leg/${legId}/shortlist`)}
            style={({ pressed }) => ({
              flex: 1,
              height: 54,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={[type.button, { color: colors.primary }]}>Vote view</Text>
          </Pressable>
          <Pressable
            disabled={selectedIds.length === 0}
            onPress={useRoute}
            style={({ pressed }) => ({
              flex: 1.2,
              height: 54,
              borderRadius: 8,
              backgroundColor: selectedIds.length ? colors.primary : colors.borderStrong,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: spacing.sm,
              opacity: pressed ? 0.84 : 1,
            })}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.surface} />
            <Text style={[type.button, { color: colors.surface }]}>Use route</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function buildMapPlaces(places: Place[]): MapPlace[] {
  return places.slice(0, MAP_POSITIONS.length).map((place, index) => ({
    id: place.id,
    name: place.name,
    area: place.neighbourhood ?? place.city,
    category: categoryLabel(place.category),
    x: MAP_POSITIONS[index].x,
    y: MAP_POSITIONS[index].y,
    score: Math.max(76, 94 - index * 4),
    walk: index === 0 ? 'Suggested start' : `Saved stop ${index + 1}`,
    insight: place.caveat ?? place.editorialBlurb,
    icon: categoryIcon(place.category),
  }));
}

function buildInsights(destination: string, places: Place[]) {
  const timedPlaces = places.filter(place => place.bestTime);
  const areas = [...new Set(places.map(place => place.neighbourhood).filter(Boolean))];
  return [
    {
      icon: 'bookmark-outline',
      title: `${places.length} saved for ${destination}`,
      detail: places.length ? 'Only places saved in this trip are shown on the route.' : 'Save places in discovery to create this route.',
    },
    {
      icon: 'time-outline',
      title: 'Timing notes',
      detail: timedPlaces.length
        ? `${timedPlaces.length} saved ${timedPlaces.length === 1 ? 'place has' : 'places have'} a preferred time.`
        : 'No preferred-time notes are available yet.',
    },
    {
      icon: 'map-outline',
      title: 'Saved areas',
      detail: areas.length ? areas.join(' · ') : 'Area details will appear with saved places.',
    },
  ];
}

function MapCanvas({
  activeLayer,
  selectedId,
  places,
  onSelect,
}: {
  activeLayer: Layer;
  selectedId: string;
  places: MapPlace[];
  onSelect: (id: string) => void;
}) {
  return (
    <View style={{ flex: 1, padding: spacing.md }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 88, height: 72, backgroundColor: '#E7DDCB', transform: [{ rotate: '-8deg' }] }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 18, height: 96, backgroundColor: '#D8E5DF' }} />
      <View style={{ position: 'absolute', left: -24, right: -12, top: 196, height: 28, backgroundColor: '#F8F4EA', transform: [{ rotate: '15deg' }] }} />
      <View style={{ position: 'absolute', left: 36, right: 34, top: 122, height: 22, backgroundColor: '#F8F4EA', transform: [{ rotate: '-28deg' }] }} />
      <View style={{ position: 'absolute', left: 94, right: -20, top: 258, height: 22, backgroundColor: '#F8F4EA', transform: [{ rotate: '-16deg' }] }} />
      <View style={{ position: 'absolute', left: 44, top: 44, width: 142, height: 142, borderRadius: 71, backgroundColor: activeLayer === 'crowds' ? 'rgba(160,69,69,0.15)' : 'rgba(63,122,79,0.12)' }} />
      <View style={{ position: 'absolute', right: 20, top: 102, width: 118, height: 118, borderRadius: 59, backgroundColor: activeLayer === 'transit' ? 'rgba(18,63,45,0.15)' : 'rgba(193,122,79,0.12)' }} />

      <View style={{
        position: 'absolute',
        left: '26%',
        top: '23%',
        width: '40%',
        height: 3,
        backgroundColor: colors.primary,
        opacity: activeLayer === 'flow' ? 0.85 : 0.34,
        transform: [{ rotate: '32deg' }],
      }} />
      <View style={{
        position: 'absolute',
        left: '33%',
        top: '51%',
        width: '36%',
        height: 3,
        backgroundColor: colors.primary,
        opacity: activeLayer === 'flow' ? 0.85 : 0.34,
        transform: [{ rotate: '151deg' }],
      }} />

      {places.map((place, index) => (
        <MapPin
          key={place.id}
          place={place}
          index={index + 1}
          active={place.id === selectedId}
          onPress={() => onSelect(place.id)}
        />
      ))}

      <View style={{
        position: 'absolute',
        left: spacing.md,
        right: spacing.md,
        bottom: spacing.md,
        borderRadius: 10,
        backgroundColor: 'rgba(255,253,248,0.92)',
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}>
        <Ionicons name={activeLayer === 'crowds' ? 'people-outline' : activeLayer === 'transit' ? 'train-outline' : 'git-branch-outline'} size={18} color={colors.primary} />
        <Text style={[type.bodySm, { flex: 1, color: colors.text }]}>
          {activeLayer === 'crowds'
            ? 'Red zones mark busier windows around dinner and viewpoints.'
            : activeLayer === 'transit'
              ? 'Transit layer favors tram links after the walking arc.'
              : 'Flow layer shows the lowest-friction route order.'}
        </Text>
      </View>
    </View>
  );
}

function categoryLabel(category?: PlaceCategory) {
  return ({
    culture: 'Culture',
    food: 'Food',
    nature: 'Nature',
    nightlife: 'Nightlife',
    shopping: 'Shopping',
    daytrip: 'Day trip',
    hotel: 'Hotel',
  })[category ?? 'culture'];
}

function categoryIcon(category: PlaceCategory): keyof typeof Ionicons.glyphMap {
  const icons: Record<PlaceCategory, keyof typeof Ionicons.glyphMap> = {
    culture: 'business-outline',
    food: 'restaurant-outline',
    nature: 'leaf-outline',
    nightlife: 'moon-outline',
    shopping: 'bag-outline',
    daytrip: 'train-outline',
    hotel: 'bed-outline',
  };
  return icons[category];
}

function MapPin({ place, index, active, onPress }: { place: MapPlace; index: number; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        position: 'absolute',
        left: place.x,
        top: place.y,
        width: active ? 44 : 36,
        height: active ? 44 : 36,
        marginLeft: active ? -22 : -18,
        marginTop: active ? -22 : -18,
        borderRadius: active ? 22 : 18,
        backgroundColor: active ? colors.primary : colors.surface,
        borderWidth: 2,
        borderColor: active ? colors.surface : colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.78 : 1,
      })}
    >
      <Text style={{ fontFamily: fonts.body, fontSize: active ? 14 : 12, color: active ? colors.surface : colors.primary, fontWeight: '900' }}>
        {index}
      </Text>
    </Pressable>
  );
}
