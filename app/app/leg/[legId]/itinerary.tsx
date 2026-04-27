import { useEffect, useState } from 'react';
import { ScrollView, View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Pill } from '../../../src/components/Button';
import { useStore } from '../../../src/store';
import { api } from '../../../src/api';
import type { ItineraryDay } from '../../../src/types';
import { MODE_LABELS } from '../../../src/types';
import { colors, spacing, type, radii, fonts } from '../../../src/theme';

const SLOT_LABELS: Record<string, string> = {
  morning: 'MORNING',
  midday: 'MIDDAY',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
  night: 'NIGHT',
};

export default function ItineraryScreen() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const itineraries = useStore(s => s.itineraries);
  const setItinerary = useStore(s => s.setItinerary);

  const leg = trip?.legs.find(l => l.id === legId);
  const itinerary = legId ? itineraries[legId] : undefined;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState(1);

  const generate = async () => {
    if (!trip || !leg) return;
    setLoading(true);
    setError(null);
    try {
      const input = {
        destination: leg.destination,
        startDate: leg.startDate,
        endDate: leg.endDate,
        mode: trip.mode,
        groupType: trip.groupType,
        groupSize: trip.groupSize,
        shortlistIds: leg.shortlistIds,
      };
      const res = leg.shortlistIds.length > 0 ? await api.itinerary(input) : await api.startoff(input);
      setItinerary(legId!, res);
      setActiveDay(1);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (leg && !itinerary && !loading) generate();
  }, [legId]);

  if (!trip || !leg) {
    return (
      <View style={{ padding: spacing.lg }}>
        <Text style={type.body}>Trip not found.</Text>
        <Button label="Start over" onPress={() => router.replace('/')} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  const day = itinerary?.days.find(d => d.dayNumber === activeDay) ?? itinerary?.days[0];
  const totalDays = itinerary?.days.length ?? 0;
  const modeLabel = `${MODE_LABELS[trip.mode.primary].title}${trip.mode.secondary ? ' + ' + MODE_LABELS[trip.mode.secondary].title : ''}`;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
      {/* Header */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <Text style={[type.label, { color: colors.accent }]}>
          {leg.shortlistIds.length > 0
            ? `FROM YOUR ${leg.shortlistIds.length} SHORTLISTED`
            : 'A STARTING POINT — REACT, EDIT, KEEP'}
        </Text>
        <Text style={[type.h1, { marginTop: spacing.xs, fontSize: 38, lineHeight: 42 }]}>{leg.destination}</Text>
        <Text style={[type.bodySm, { marginTop: 2 }]}>
          {leg.startDate} → {leg.endDate} · {modeLabel}
        </Text>

        {trip.legs.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {trip.legs.map((l, i) => (
                <Pill
                  key={l.id}
                  label={l.destination || `Leg ${i + 1}`}
                  active={l.id === legId}
                  onPress={() => router.replace(`/leg/${l.id}/itinerary`)}
                />
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      {loading && (
        <View style={{ alignItems: 'center', marginTop: spacing.xxl }}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[type.bodySm, { marginTop: spacing.md, fontStyle: 'italic', textAlign: 'center', paddingHorizontal: spacing.xl }]}>
            Writing your {leg.destination} itinerary…{'\n'}
            <Text style={{ color: colors.textFaint, fontSize: 12 }}>~10–15s</Text>
          </Text>
        </View>
      )}

      {error && (
        <View style={{ padding: spacing.lg }}>
          <Text style={[type.body, { color: colors.voteSkip }]}>Couldn't generate: {error}</Text>
          <Button label="Try again" onPress={generate} style={{ marginTop: spacing.md }} />
        </View>
      )}

      {itinerary && day && (
        <>
          {/* Day pager */}
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {itinerary.days.map(d => (
                  <Pill
                    key={d.dayNumber}
                    label={`Day ${d.dayNumber}`}
                    active={d.dayNumber === activeDay}
                    onPress={() => setActiveDay(d.dayNumber)}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md }}>
            <DayCard day={day} totalDays={totalDays} />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, marginTop: spacing.md }}>
            <Pressable onPress={generate} style={{ flex: 1, paddingVertical: spacing.sm }}>
              <Text style={[type.bodySm, { color: colors.primary, textAlign: 'center', fontWeight: '600' }]}>
                ↻ Regenerate
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push(`/leg/${legId}/discovery`)} style={{ flex: 1, paddingVertical: spacing.sm }}>
              <Text style={[type.bodySm, { color: colors.primary, textAlign: 'center', fontWeight: '600' }]}>
                ← Edit shortlist
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function DayCard({ day, totalDays }: { day: ItineraryDay; totalDays: number }) {
  return (
    <View style={{
      backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg,
      borderWidth: 1, borderColor: colors.border,
    }}>
      <Text style={[type.label, { color: colors.accent }]}>
        DAY {day.dayNumber} OF {totalDays} · {day.date}
      </Text>
      <Text style={{
        fontFamily: fonts.serif, fontSize: 28, lineHeight: 34, color: colors.text,
        marginTop: spacing.xs,
      }}>
        {day.theme}
      </Text>
      <Text style={[type.body, { marginTop: spacing.sm, fontStyle: 'italic', color: colors.textMuted, fontSize: 16, lineHeight: 24 }]}>
        {day.opening}
      </Text>

      <View style={{ marginTop: spacing.lg, gap: spacing.lg }}>
        {day.activities.map((a, i) => (
          <View key={i}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs }}>
              <View style={{
                width: 8, height: 8, borderRadius: 4,
                backgroundColor: colors.accent, marginRight: spacing.sm,
              }} />
              <Text style={[type.label, { color: colors.accent }]}>
                {SLOT_LABELS[a.slot] || a.slot.toUpperCase()}
              </Text>
            </View>
            <Text style={{ fontFamily: fonts.serif, fontSize: 20, lineHeight: 26, color: colors.text, marginLeft: 16 }}>
              {a.title}
            </Text>
            <Text style={[type.body, { marginTop: spacing.xs, marginLeft: 16, fontSize: 15, lineHeight: 22 }]}>
              {a.narrative}
            </Text>
            {a.practicalNote && (
              <Text style={[type.bodySm, { marginTop: spacing.xs, marginLeft: 16, color: colors.textMuted, fontStyle: 'italic' }]}>
                ↳ {a.practicalNote}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
