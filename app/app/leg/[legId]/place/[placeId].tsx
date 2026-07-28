import { useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEMO_PLACES } from '../../../../src/demoData';
import { useStore } from '../../../../src/store';
import { colors, spacing, type } from '../../../../src/theme';

const FIELD_NOTES = [
  { icon: 'sunny-outline' as const, title: 'Best time to go', detail: 'Go early for softer light, fewer groups, and less heat.' },
  { icon: 'people-outline' as const, title: 'What locals do', detail: 'Keep it slow: one coffee, one view, then wander downhill.' },
  { icon: 'restaurant-outline' as const, title: 'Nearby order', detail: 'Pair this stop with pastry or a light lunch nearby.' },
  { icon: 'close-circle-outline' as const, title: 'Skip if', detail: 'You need a low-walking, door-to-door day.' },
];

export default function PlaceDetailScreen() {
  const { legId, placeId } = useLocalSearchParams<{ legId: string; placeId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const placeCatalog = useStore(s => legId ? s.placesByLeg[legId] : undefined);
  const setPlaceDecision = useStore(s => s.setPlaceDecision);
  const isShortlisted = useStore(s => s.isShortlisted);
  const isSkipped = useStore(s => s.isSkipped);
  const [demoDecision, setDemoDecision] = useState<'want' | 'skip' | 'neutral'>('neutral');
  const [questionOpen, setQuestionOpen] = useState(false);

  const leg = trip?.legs.find(item => item.id === legId);
  const demoMode = !trip;
  const place = useMemo(
    () => demoMode
      ? DEMO_PLACES.find(item => item.id === placeId) ?? DEMO_PLACES[0]
      : leg ? placeCatalog?.[placeId] : undefined,
    [demoMode, leg, placeCatalog, placeId],
  );
  const saved = place ? (leg ? isShortlisted(leg.id, place.id) : demoDecision === 'want') : false;
  const skipped = place ? (leg ? isSkipped(leg.id, place.id) : demoDecision === 'skip') : false;

  if (!place) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: spacing.lg }}>
        <CircleButton icon="chevron-back" onPress={() => router.back()} />
        <Text style={[type.h1, { marginTop: spacing.xl }]}>Place unavailable</Text>
        <Text style={[type.bodySm, { marginTop: spacing.sm }]}>
          This place is not in the saved {leg?.destination ?? 'trip'} catalog. Return to discovery to refresh it.
        </Text>
      </SafeAreaView>
    );
  }

  const decide = (decision: 'want' | 'skip' | 'neutral') => {
    if (leg) {
      setPlaceDecision(leg.id, place.id, decision);
      return;
    }
    setDemoDecision(decision);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={{ height: 330, backgroundColor: colors.surfaceAlt }}>
          <Image source={{ uri: place.imageUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          <View style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, top: spacing.sm, flexDirection: 'row', justifyContent: 'space-between' }}>
            <CircleButton icon="chevron-back" onPress={() => router.back()} />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <CircleButton icon="share-outline" onPress={() => setQuestionOpen(true)} />
              <CircleButton icon={saved ? 'bookmark' : 'bookmark-outline'} onPress={() => decide(saved ? 'neutral' : 'want')} />
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg }}>
          <Text style={type.label}>{place.category} · {place.neighbourhood}</Text>
          <Text style={[type.h1, { marginTop: spacing.xs, fontSize: 32, lineHeight: 38 }]}>{place.name}</Text>
          <Text style={[type.bodySm, { marginTop: spacing.xs }]}>4.8 (1.2k) · Open 24 hours · {place.bestTime}</Text>
          <Text style={[type.body, { marginTop: spacing.md }]}>{place.editorialBlurb}</Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            <DecisionButton label={skipped ? 'Skipped' : 'Skip'} icon="close" active={skipped} tone="skip" onPress={() => decide(skipped ? 'neutral' : 'skip')} />
            <DecisionButton label={saved ? 'Saved' : 'Save'} icon={saved ? 'bookmark' : 'bookmark-outline'} active={saved} onPress={() => decide(saved ? 'neutral' : 'want')} />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <PrimaryRoute label="View on map" icon="map-outline" onPress={() => router.push(`/leg/${legId}/map`)} subtle />
            <PrimaryRoute label="Use in itinerary" icon="sparkles-outline" onPress={() => {
              decide('want');
              router.push(`/leg/${legId}/itinerary`);
            }} />
          </View>

          <Text style={[type.label, { marginTop: spacing.xl, marginBottom: spacing.sm }]}>REAL TALK</Text>
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}>
            {FIELD_NOTES.map(note => (
              <View key={note.title} style={{ minHeight: 68, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider, flexDirection: 'row', gap: spacing.sm }}>
                <Ionicons name={note.icon} size={19} color={note.icon === 'close-circle-outline' ? colors.voteSkip : colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[type.bodySm, { color: colors.text, fontWeight: '900' }]}>{note.title}</Text>
                  <Text style={[type.bodySm, { marginTop: 2 }]}>{note.detail}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={{ marginTop: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[type.bodySm, { color: colors.text, fontWeight: '900' }]}>Place Q&A</Text>
              <Pressable onPress={() => setQuestionOpen(open => !open)}>
                <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>{questionOpen ? 'Hide' : 'Ask'}</Text>
              </Pressable>
            </View>
            <Text style={[type.bodySm, { marginTop: spacing.sm, color: colors.text }]}>Is it worth visiting on a cloudy day?</Text>
            <Text style={[type.bodySm, { marginTop: spacing.xs }]}>AI consensus: yes. The colors are softer, crowds are thinner, and the neighborhood still works as a route anchor.</Text>
            {questionOpen && (
              <View style={{ marginTop: spacing.md, borderRadius: 10, backgroundColor: colors.amberSoft, padding: spacing.md }}>
                <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>Question saved</Text>
                <Text style={[type.bodySm, { marginTop: 2 }]}>This prototype stores the question state locally. Next step would connect community answers.</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CircleButton({ icon, onPress }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,253,248,0.92)',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Ionicons name={icon} size={21} color={colors.text} />
    </Pressable>
  );
}

function DecisionButton({ label, icon, active, tone, onPress }: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  tone?: 'skip';
  onPress: () => void;
}) {
  const activeColor = tone === 'skip' ? colors.accent : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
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
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Ionicons name={icon} size={18} color={active ? colors.surface : colors.textMuted} />
      <Text style={[type.bodySm, { color: active ? colors.surface : colors.text, fontWeight: '800' }]}>{label}</Text>
    </Pressable>
  );
}

function PrimaryRoute({ label, icon, onPress, subtle }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void; subtle?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        height: 52,
        borderRadius: 9,
        borderWidth: subtle ? 1 : 0,
        borderColor: colors.primary,
        backgroundColor: subtle ? colors.surface : colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Ionicons name={icon} size={18} color={subtle ? colors.primary : colors.surface} />
      <Text style={[type.button, { color: subtle ? colors.primary : colors.surface, fontSize: 13 }]}>{label}</Text>
    </Pressable>
  );
}
