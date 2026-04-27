import { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable, FlatList, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Pill } from '../../../src/components/Button';
import { useStore } from '../../../src/store';
import { api } from '../../../src/api';
import type { Place, PlaceCategory } from '../../../src/types';
import { MODE_LABELS } from '../../../src/types';
import { colors, spacing, type, radii, fonts } from '../../../src/theme';

const CATEGORIES: Array<PlaceCategory | 'all'> = ['all', 'food', 'culture', 'nightlife', 'shopping'];

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  food: 'Food',
  culture: 'Culture',
  nature: 'Nature',
  nightlife: 'Nightlife',
  shopping: 'Shopping',
  daytrip: 'Day trips',
  hotel: 'Hotels',
};

export default function Discovery() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const toggleShortlist = useStore(s => s.toggleShortlist);
  const isShortlisted = useStore(s => s.isShortlisted);

  const leg = trip?.legs.find(l => l.id === legId);

  const [places, setPlaces] = useState<Place[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<PlaceCategory | 'all'>('all');

  useEffect(() => {
    if (!leg || !trip) return;
    setLoading(true);
    setError(null);
    api.discovery({ city: leg.destination, country: leg.country, mode: trip.mode })
      .then(r => setPlaces(r.places))
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, [leg?.destination, trip?.mode.primary, trip?.mode.secondary]);

  const filtered = useMemo(() => {
    if (!places) return [];
    return category === 'all' ? places : places.filter(p => p.category === category);
  }, [places, category]);

  if (!trip || !leg) {
    return (
      <View style={{ flex: 1, padding: spacing.lg }}>
        <Text style={type.body}>Trip not found.</Text>
        <Button label="Start over" onPress={() => router.replace('/')} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  const shortlistCount = leg.shortlistIds.length;
  const legIndex = trip.legs.findIndex(l => l.id === legId);
  const modeLabel = `${MODE_LABELS[trip.mode.primary].title}${trip.mode.secondary ? ' + ' + MODE_LABELS[trip.mode.secondary].title : ''}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        ListHeaderComponent={
          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
            <Text style={[type.label, { color: colors.accent }]}>
              LEG {legIndex + 1} OF {trip.legs.length} · {modeLabel.toUpperCase()}
            </Text>
            <Text style={[type.h1, { marginTop: spacing.xs, fontSize: 38, lineHeight: 42 }]}>{leg.destination}</Text>
            <Text style={[type.bodySm, { marginTop: 2 }]}>{leg.startDate}  →  {leg.endDate}</Text>

            {trip.legs.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {trip.legs.map((l, i) => (
                    <Pill
                      key={l.id}
                      label={l.destination || `Leg ${i + 1}`}
                      active={l.id === legId}
                      onPress={() => router.replace(`/leg/${l.id}/discovery`)}
                    />
                  ))}
                </View>
              </ScrollView>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {CATEGORIES.map(c => (
                  <Pill key={c} label={CATEGORY_LABELS[c]} active={category === c} onPress={() => setCategory(c)} />
                ))}
              </View>
            </ScrollView>

            {loading && (
              <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
                <ActivityIndicator color={colors.primary} />
                <Text style={[type.bodySm, { marginTop: spacing.sm, fontStyle: 'italic', textAlign: 'center' }]}>
                  Curating {leg.destination} for {modeLabel}…{'\n'}
                  <Text style={{ color: colors.textFaint, fontSize: 12 }}>this may take ~10s on first load</Text>
                </Text>
              </View>
            )}

            {error && (
              <View style={{ marginTop: spacing.lg, padding: spacing.md, backgroundColor: '#FAE7E1', borderRadius: radii.sm }}>
                <Text style={[type.body, { color: colors.voteSkip }]}>Couldn't load: {error}</Text>
              </View>
            )}
          </View>
        }
        data={filtered}
        keyExtractor={p => p.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 140 }}
        renderItem={({ item }) => (
          <PlaceCard
            place={item}
            shortlisted={isShortlisted(legId!, item.id)}
            onToggle={() => toggleShortlist(legId!, item.id)}
          />
        )}
      />

      <View style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: colors.bg, padding: spacing.md,
        borderTopWidth: 1, borderTopColor: colors.divider,
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
      }}>
        <View style={{ flex: 1 }}>
          <Text style={[type.label, { color: colors.primaryDim }]}>{shortlistCount} SHORTLISTED</Text>
          <Text style={[type.bodySm, { color: colors.textMuted }]}>
            {shortlistCount === 0 ? 'Or skip — we\'ll plan from editorial' : 'Ready to build itinerary'}
          </Text>
        </View>
        <Button label="Build itinerary  →" onPress={() => router.push(`/leg/${legId}/itinerary`)} />
      </View>
    </View>
  );
}

function PlaceCard({ place, shortlisted, onToggle }: { place: Place; shortlisted: boolean; onToggle: () => void }) {
  return (
    <View style={{
      backgroundColor: colors.surface, borderRadius: radii.lg, marginBottom: spacing.md,
      borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
    }}>
      {/* Hero image with toggle overlay */}
      {place.imageUrl && (
        <View style={{ position: 'relative' }}>
          <Image
            source={{ uri: place.imageUrl }}
            style={{ width: '100%', height: 220, backgroundColor: colors.surfaceAlt }}
            contentFit="cover"
            transition={250}
          />
          <Pressable onPress={onToggle} hitSlop={10} style={{
            position: 'absolute', top: spacing.md, right: spacing.md,
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: shortlisted ? colors.primary : 'rgba(255,255,255,0.92)',
            alignItems: 'center', justifyContent: 'center',
            shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
          }}>
            <Text style={{
              color: shortlisted ? colors.surface : colors.primary,
              fontSize: 22, lineHeight: 24, fontWeight: '600',
            }}>
              {shortlisted ? '✓' : '+'}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={{ padding: spacing.md }}>
        <Text style={[type.label, { color: colors.accent }]}>
          {place.category.toUpperCase()}{place.neighbourhood ? `  ·  ${place.neighbourhood.toUpperCase()}` : ''}
        </Text>
        <Text style={[type.h2, { marginTop: spacing.xs, fontSize: 22, lineHeight: 28 }]}>{place.name}</Text>

        <Text style={[type.body, { marginTop: spacing.sm }]}>{place.editorialBlurb}</Text>

        {place.caveat && (
          <View style={{
            marginTop: spacing.md, padding: spacing.sm, paddingLeft: spacing.md,
            borderLeftWidth: 2, borderLeftColor: colors.accent,
            backgroundColor: '#FBF6EE', borderRadius: 4,
          }}>
            <Text style={[type.bodySm, { fontStyle: 'italic', color: colors.text }]}>
              {place.caveat}
            </Text>
          </View>
        )}

        {(place.bestTime || place.attribution) && (
          <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap' }}>
            {place.bestTime && <Meta label="BEST" value={place.bestTime} />}
            {place.attribution && <Meta label="NOTED" value={place.attribution} />}
          </View>
        )}

        {place.realTalk.length > 0 && (
          <View style={{ marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.divider }}>
            <Text style={[type.label, { marginBottom: spacing.sm, color: colors.primaryDim }]}>REAL TALK</Text>
            {place.realTalk.slice(0, 3).map((tip, i) => (
              <View key={i} style={{ flexDirection: 'row', marginBottom: spacing.xs }}>
                <Text style={{ ...type.bodySm, color: colors.accent, fontWeight: '700', width: 90 }}>
                  {labelFor(tip.field)}
                </Text>
                <Text style={[type.bodySm, { flex: 1, color: colors.text }]}>{tip.content}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={[type.label, { color: colors.textFaint, fontSize: 9 }]}>{label}</Text>
      <Text style={[type.bodySm, { color: colors.text, fontWeight: '500' }]}>{value}</Text>
    </View>
  );
}

function labelFor(f: string) {
  return ({
    best_time: 'Best time',
    what_locals_do: 'Locals',
    what_to_order: 'Order',
    skip_if: 'Skip if',
    one_tip: 'One tip',
  } as Record<string, string>)[f] ?? f;
}
