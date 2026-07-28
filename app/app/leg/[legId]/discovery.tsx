import { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable, FlatList, ScrollView, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../../src/store';
import { api } from '../../../src/api';
import { DEMO_PLACES, DEMO_SELECTED_IDS, DEMO_SKIPPED_IDS } from '../../../src/demoData';
import { discoveryFeed, placesFromCatalog } from '../../../src/placeCatalog';
import type { Place, PlaceCategory, TripLeg } from '../../../src/types';
import { colors, spacing, type, fonts } from '../../../src/theme';

const CATEGORIES: (PlaceCategory | 'all')[] = ['all', 'food', 'culture', 'nature', 'nightlife', 'shopping', 'daytrip', 'hotel'];
const LABELS: Record<string, string> = { all: 'All', food: 'Food', culture: 'Culture', nature: 'Nature', nightlife: 'Nightlife', shopping: 'Shopping', daytrip: 'Day Trips', hotel: 'Hotels' };

export default function Discovery() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const setPlaceDecision = useStore(s => s.setPlaceDecision);
  const isShortlisted = useStore(s => s.isShortlisted);
  const isSkipped = useStore(s => s.isSkipped);
  const setPlacesForLeg = useStore(s => s.setPlacesForLeg);
  const placeCatalog = useStore(s => legId ? s.placesByLeg[legId] : undefined);
  const [demoSelectedIds, setDemoSelectedIds] = useState<string[]>(DEMO_SELECTED_IDS);
  const [demoSkippedIds, setDemoSkippedIds] = useState<string[]>(DEMO_SKIPPED_IDS);
  const realLeg = trip?.legs.find(l => l.id === legId);
  const demoMode = !trip;
  const demoLeg: TripLeg = useMemo(() => ({
    id: legId ?? 'demo',
    destination: 'Lisbon',
    country: 'Portugal',
    startDate: '2025-05-18',
    endDate: '2025-05-25',
    shortlistIds: demoSelectedIds,
    skippedIds: demoSkippedIds,
  }), [demoSelectedIds, demoSkippedIds, legId]);
  const leg = realLeg ?? demoLeg;
  const selectedIds = realLeg ? realLeg.shortlistIds : demoMode ? demoSelectedIds : [];
  const skippedIds = realLeg ? realLeg.skippedIds : demoMode ? demoSkippedIds : [];
  const storedPlaces = useMemo(() => placesFromCatalog(placeCatalog), [placeCatalog]);
  const places = useMemo(() => discoveryFeed({
    demoMode,
    storedPlaces,
    demoPlaces: DEMO_PLACES,
  }), [demoMode, storedPlaces]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [category, setCategory] = useState<PlaceCategory | 'all'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [nudgesOn, setNudgesOn] = useState(false);

  useEffect(() => {
    if (!trip || !realLeg) return;
    const mode = trip.mode;
    setLoadError(false);
    setLoading(true);
    api.discovery({ city: realLeg.destination, country: realLeg.country, mode })
      .then(r => setPlacesForLeg(realLeg.id, r.places))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, [realLeg, setPlacesForLeg, trip]);

  const filtered = useMemo(() => {
    const byCategory = category === 'all' ? places : places.filter(p => p.category === category);
    const normalized = query.trim().toLowerCase();
    if (!normalized) return byCategory;
    return byCategory.filter(place => [
      place.name,
      place.neighbourhood,
      place.category,
      place.editorialBlurb,
    ].filter(Boolean).join(' ').toLowerCase().includes(normalized));
  }, [places, category, query]);

  const decide = (placeId: string, decision: 'want' | 'skip') => {
    if (trip) {
      setPlaceDecision(leg.id, placeId, decision);
      return;
    }
    setDemoSelectedIds(ids => decision === 'want'
      ? ids.includes(placeId) ? ids : [...ids, placeId]
      : ids.filter(id => id !== placeId));
    setDemoSkippedIds(ids => decision === 'skip'
      ? ids.includes(placeId) ? ids : [...ids, placeId]
      : ids.filter(id => id !== placeId));
  };

  const selectedCount = selectedIds.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        ListHeaderComponent={
          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[type.h1, { fontSize: 30, lineHeight: 36 }]}>{leg.destination}</Text>
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <Pressable onPress={() => setSearchOpen(open => !open)} hitSlop={10}>
                  <Ionicons name="search-outline" size={23} color={searchOpen ? colors.primary : colors.text} />
                </Pressable>
                <Pressable onPress={() => setNudgesOn(on => !on)} hitSlop={10}>
                  <Ionicons name={nudgesOn ? 'notifications' : 'notifications-outline'} size={23} color={nudgesOn ? colors.primary : colors.text} />
                </Pressable>
              </View>
            </View>

            {searchOpen && (
              <View style={{
                marginTop: spacing.md,
                minHeight: 46,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                paddingHorizontal: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
              }}>
                <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search saved ideas, areas, food..."
                  placeholderTextColor={colors.textFaint}
                  style={[type.bodySm, { flex: 1, color: colors.text, paddingVertical: 0 }]}
                />
                {query.length > 0 && (
                  <Pressable onPress={() => setQuery('')} hitSlop={10}>
                    <Ionicons name="close-circle-outline" size={18} color={colors.textMuted} />
                  </Pressable>
                )}
              </View>
            )}

            {nudgesOn && (
              <View style={{ marginTop: spacing.sm, borderRadius: 9, backgroundColor: colors.greenSoft, padding: spacing.sm, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                <Ionicons name="checkmark-circle-outline" size={17} color={colors.primary} />
                <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>Trip nudges on: Voya will flag conflicts and gaps.</Text>
              </View>
            )}

            <View style={{
              marginTop: spacing.md,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              padding: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="bookmark" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>
                  {selectedCount} saved for itinerary
                </Text>
                <Text style={[type.bodySm, { marginTop: 2 }]}>Build uses saved places only. Skipped places stay out.</Text>
              </View>
              <Text style={[type.bodySm, { color: colors.accent, fontWeight: '800' }]}>{skippedIds.length} skipped</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
              <View style={{ flexDirection: 'row', gap: 7 }}>
                {CATEGORIES.map(c => (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 13,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: category === c ? colors.primary : colors.border,
                      backgroundColor: category === c ? colors.primary : colors.surface,
                    }}
                  >
                    <Text style={[type.bodySm, { color: category === c ? colors.surface : colors.text, fontWeight: '700' }]}>{LABELS[c]}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            {loading && (
              <View style={{ paddingTop: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <ActivityIndicator color={colors.primary} />
                <Text style={type.bodySm}>Refreshing local picks...</Text>
              </View>
            )}
            {loadError && places.length === 0 && (
              <View style={{ marginTop: spacing.md, borderRadius: 9, backgroundColor: colors.amberSoft, padding: spacing.sm }}>
                <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>
                  Could not load {leg.destination} picks. No demo places were substituted.
                </Text>
              </View>
            )}
          </View>
        }
        data={filtered}
        keyExtractor={p => p.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 164 }}
        renderItem={({ item }) => (
          <PlaceCard
            place={item}
            shortlisted={trip ? isShortlisted(leg.id, item.id) : demoSelectedIds.includes(item.id)}
            skipped={trip ? isSkipped(leg.id, item.id) : demoSkippedIds.includes(item.id)}
            onWant={() => decide(item.id, 'want')}
            onSkip={() => decide(item.id, 'skip')}
            onOpen={() => router.push(`/leg/${legId}/place/${item.id}`)}
          />
        )}
      />

      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        minHeight: 142,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        paddingHorizontal: spacing.md,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
      }}>
        <Pressable
          onPress={() => router.push(`/leg/${legId}/itinerary`)}
          style={({ pressed }) => ({
            height: 50,
            borderRadius: 8,
            backgroundColor: selectedCount > 0 ? colors.primary : colors.borderStrong,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
            opacity: pressed ? 0.84 : 1,
          })}
        >
          <Ionicons name="sparkles-outline" size={18} color={colors.surface} />
          <Text style={[type.button, { color: colors.surface }]}>
            {selectedCount > 0 ? `Build itinerary from ${selectedCount} saved` : 'Save places to build itinerary'}
          </Text>
        </Pressable>
        <Text style={[type.bodySm, { marginTop: 6, textAlign: 'center', color: colors.textMuted }]}>
          The itinerary builder reads saved IDs, not the full feed.
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: spacing.sm }}>
          <Tab icon="compass" label="Discover" active />
          <Pressable onPress={() => router.push(`/leg/${legId}/shortlist`)}>
            <Tab icon="heart-outline" label="Shortlist" />
          </Pressable>
          <Pressable onPress={() => router.push(`/leg/${legId}/map`)}>
            <Tab icon="map-outline" label="Map" />
          </Pressable>
          <Pressable onPress={() => router.push(`/leg/${legId}/itinerary`)}>
            <Tab icon="calendar-outline" label="Trips" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function PlaceCard({ place, shortlisted, skipped, onWant, onSkip, onOpen }: {
  place: Place;
  shortlisted: boolean;
  skipped: boolean;
  onWant: () => void;
  onSkip: () => void;
  onOpen: () => void;
}) {
  return (
    <View style={{ marginBottom: spacing.lg, opacity: skipped ? 0.64 : 1 }}>
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => ({
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: colors.surfaceAlt,
          opacity: pressed ? 0.9 : 1,
        })}
      >
        <Image source={{ uri: place.imageUrl }} style={{ width: '100%', height: 255 }} contentFit="cover" transition={200} />
        <View style={{ position: 'absolute', left: spacing.md, top: spacing.md, backgroundColor: colors.amberSoft, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Text style={[type.label, { color: colors.text, fontSize: 10 }]}>LOCAL PICK</Text>
        </View>
        <Pressable onPress={onWant} style={{
          position: 'absolute',
          right: spacing.md,
          top: spacing.md,
          width: 38,
          height: 38,
          borderRadius: 9,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Ionicons name={shortlisted ? 'bookmark' : 'bookmark-outline'} size={22} color={colors.primary} />
        </Pressable>
        <View style={{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md }}>
          <Text style={[type.label, { color: colors.surface }]}>{place.name.toUpperCase()}</Text>
          <Text style={{ fontFamily: fonts.serif, fontSize: 24, lineHeight: 28, color: colors.surface }}>
            {place.editorialBlurb}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: spacing.sm }}>
            <Text style={[type.bodySm, { color: '#FFFFFFDD' }]}>{place.category === 'food' ? 'Food Stop' : LABELS[place.category] ?? 'Place'} · {place.neighbourhood}</Text>
            <Text style={[type.bodySm, { color: colors.surface, fontWeight: '900' }]}>Open details</Text>
          </View>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        <Pressable onPress={onSkip} style={{ flex: 1 }}>
          <Action label={skipped ? 'Skipped' : 'Skip'} icon="close" active={skipped} tone="skip" />
        </Pressable>
        <Pressable onPress={onWant} style={{ flex: 1 }}>
          <Action label={shortlisted ? 'Saved' : 'Save'} icon={shortlisted ? 'bookmark' : 'bookmark-outline'} active={shortlisted} />
        </Pressable>
      </View>
    </View>
  );
}

function Action({ label, icon, active, tone }: { label: string; icon: keyof typeof Ionicons.glyphMap; active?: boolean; tone?: 'skip' }) {
  const activeColor = tone === 'skip' ? colors.accent : colors.primary;
  return (
    <View style={{
      flex: 1,
      height: 48,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: active ? activeColor : colors.border,
      backgroundColor: active ? activeColor : colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    }}>
      <Ionicons name={icon} size={18} color={active ? colors.surface : colors.textMuted} />
      <Text style={[type.bodySm, { color: active ? colors.surface : colors.text, fontWeight: '700' }]}>{label}</Text>
    </View>
  );
}

function Tab({ icon, label, active }: { icon: keyof typeof Ionicons.glyphMap; label: string; active?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 3, minWidth: 62 }}>
      <Ionicons name={icon} size={22} color={active ? colors.primary : colors.textMuted} />
      <Text style={[type.bodySm, { fontSize: 11, color: active ? colors.primary : colors.textMuted }]}>{label}</Text>
    </View>
  );
}
