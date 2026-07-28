import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, ActivityIndicator, Pressable, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '../../../src/components/Button';
import { DEMO_PLACES, DEMO_SELECTED_IDS } from '../../../src/demoData';
import { buildSelectedItinerary } from '../../../src/itineraryBuilder';
import { placesFromCatalog, resolvePlaces } from '../../../src/placeCatalog';
import { useStore } from '../../../src/store';
import type { Itinerary, ItineraryActivity, Place, TripLeg } from '../../../src/types';
import { colors, spacing, type, fonts } from '../../../src/theme';

type TabKey = 'itinerary' | 'calendar' | 'details';

const TIMES = ['8:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM'];

export default function ItineraryScreen() {
  const { legId } = useLocalSearchParams<{ legId: string }>();
  const router = useRouter();
  const trip = useStore(s => s.trip);
  const itineraries = useStore(s => s.itineraries);
  const setItinerary = useStore(s => s.setItinerary);
  const setPlaceDecision = useStore(s => s.setPlaceDecision);
  const placeCatalog = useStore(s => legId ? s.placesByLeg[legId] : undefined);
  const demoMode = !trip;
  const demoLeg: TripLeg = useMemo(() => ({
    id: legId ?? 'demo',
    destination: 'Lisbon',
    country: 'Portugal',
    startDate: '2025-05-18',
    endDate: '2025-05-25',
    shortlistIds: DEMO_SELECTED_IDS,
    skippedIds: [],
  }), [legId]);
  const realLeg = trip?.legs.find(l => l.id === legId);
  const leg = realLeg ?? (demoMode ? demoLeg : { ...demoLeg, destination: 'Trip', country: '', shortlistIds: [] });
  const selectedIds = useMemo(
    () => realLeg ? realLeg.shortlistIds : demoMode ? DEMO_SELECTED_IDS : [],
    [demoMode, realLeg],
  );
  const catalogPlaces = useMemo(
    () => demoMode ? DEMO_PLACES : placesFromCatalog(placeCatalog),
    [demoMode, placeCatalog],
  );
  const storedPlan = legId ? itineraries[legId] : undefined;
  const selectedPlan = useMemo(() => buildSelectedItinerary({
    destination: leg.destination,
    startDate: leg.startDate,
    selectedIds,
    places: catalogPlaces,
  }), [catalogPlaces, leg.destination, leg.startDate, selectedIds]);
  const [workingPlan, setWorkingPlan] = useState<Itinerary>(storedPlan?.days.length ? storedPlan : selectedPlan);
  const [loading, setLoading] = useState(false);
  const [activeDay, setActiveDay] = useState(1);
  const [activeTab, setActiveTab] = useState<TabKey>('itinerary');
  const [saved, setSaved] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [addedSuggestionIds, setAddedSuggestionIds] = useState<string[]>([]);

  useEffect(() => {
    const next = storedPlan?.days.length ? storedPlan : selectedPlan;
    setWorkingPlan(next);
    if (legId) setItinerary(legId, next);
  }, [legId, selectedPlan, setItinerary, storedPlan]);

  useEffect(() => {
    if (!workingPlan.days.some(day => day.dayNumber === activeDay)) {
      setActiveDay(workingPlan.days[0]?.dayNumber ?? 1);
    }
  }, [activeDay, workingPlan.days]);

  const savePlan = (plan: Itinerary) => {
    setWorkingPlan(plan);
    if (legId) setItinerary(legId, plan);
    setSaved(false);
  };

  const regenerate = () => {
    if (!legId) return;
    setLoading(true);
    setTimeout(() => {
      savePlan(selectedPlan);
      setLoading(false);
    }, 350);
  };

  const persist = () => {
    if (legId) setItinerary(legId, workingPlan);
    setSaved(true);
    setShowMenu(false);
  };

  const updateActivity = (dayNumber: number, index: number, patch: Partial<ItineraryActivity>) => {
    savePlan({
      ...workingPlan,
      days: workingPlan.days.map(day => day.dayNumber === dayNumber
        ? { ...day, activities: day.activities.map((activity, i) => i === index ? { ...activity, ...patch } : activity) }
        : day),
    });
  };

  const moveActivity = (dayNumber: number, index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    savePlan({
      ...workingPlan,
      days: workingPlan.days.map(day => {
        if (day.dayNumber !== dayNumber || targetIndex < 0 || targetIndex >= day.activities.length) return day;
        const activities = [...day.activities];
        const [activity] = activities.splice(index, 1);
        activities.splice(targetIndex, 0, activity);
        return { ...day, activities };
      }),
    });
  };

  const addOpenStop = () => {
    savePlan(addActivityToDay(workingPlan, activeDay, {
      slot: 'afternoon',
      title: 'Open stop',
      narrative: 'Tap to edit · 1h',
    }));
  };

  const addSuggestion = (placeId: string) => {
    const place = catalogPlaces.find(item => item.id === placeId);
    if (!place) return;
    if (trip) setPlaceDecision(leg.id, placeId, 'want');
    setAddedSuggestionIds(ids => ids.includes(placeId) ? ids : [...ids, placeId]);
    savePlan(addActivityToDay(workingPlan, activeDay, {
      slot: 'afternoon',
      placeId: place.id,
      title: place.name,
      narrative: `${labelFor(place.category)} · ${place.approxDurationMin ? durationLabel(place.approxDurationMin) : '1h'}`,
      practicalNote: 'Added from suggestions.',
    }));
  };

  const day = workingPlan.days.find(d => d.dayNumber === activeDay) ?? workingPlan.days[0];
  const selectedPlaces = resolvePlaces(
    Object.fromEntries(catalogPlaces.map(place => [place.id, place])),
    [...new Set([...selectedIds, ...addedSuggestionIds])],
  );
  const suggestions = catalogPlaces
    .filter(place => !selectedIds.includes(place.id))
    .slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm }}>
          <Pressable onPress={() => router.push(`/leg/${legId}/discovery`)} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[type.body, { fontWeight: '800' }]}>{leg.destination} Itinerary</Text>
          <Pressable onPress={() => setShowMenu(open => !open)} hitSlop={12}>
            <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
          </Pressable>
        </View>

        {showMenu && (
          <View style={{ marginTop: spacing.sm, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}>
            <MenuAction label="Save current plan" icon="checkmark-circle-outline" onPress={persist} />
            <MenuAction label="Regenerate from saved" icon="sparkles-outline" onPress={regenerate} />
            <MenuAction label="Share preview" icon="share-outline" onPress={() => setSaved(true)} />
          </View>
        )}

        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 3, marginTop: spacing.lg }}>
          {[
            { key: 'itinerary' as const, label: 'Itinerary' },
            { key: 'calendar' as const, label: 'Calendar' },
            { key: 'details' as const, label: 'Details' },
          ].map(tab => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={{
                flex: 1,
                height: 34,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: activeTab === tab.key ? colors.primary : 'transparent',
              }}
            >
              <Text style={[type.bodySm, { fontWeight: '700', color: activeTab === tab.key ? colors.surface : colors.textMuted }]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>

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
            <Ionicons name={saved ? 'checkmark-done-circle' : 'create-outline'} size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>{saved ? 'Saved edits' : 'Editable selected-only build'}</Text>
            <Text style={[type.bodySm, { marginTop: 2 }]}>
              Uses saved places only. You can edit titles, notes, order, tabs, stops, and suggestions.
            </Text>
          </View>
        </View>

        {loading && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md }}>
            <ActivityIndicator color={colors.primary} />
            <Text style={type.bodySm}>Rebuilding from saved places...</Text>
          </View>
        )}

        {workingPlan.days.length === 0 ? (
          <EmptyState onBack={() => router.push(`/leg/${legId}/discovery`)} />
        ) : activeTab === 'calendar' ? (
          <CalendarView plan={workingPlan} activeDay={activeDay} onSelectDay={dayNumber => {
            setActiveDay(dayNumber);
            setActiveTab('itinerary');
          }} />
        ) : activeTab === 'details' ? (
          <DetailsView
            selectedPlaces={selectedPlaces}
            stopsCount={workingPlan.days.reduce((total, item) => total + item.activities.length, 0)}
            daysCount={workingPlan.days.length}
            onReset={regenerate}
          />
        ) : (
          day && (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg }}>
                <View style={{ backgroundColor: colors.amberSoft, borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: 10, flex: 1 }}>
                  <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>Day {day.dayNumber} · {day.theme}</Text>
                </View>
                <Ionicons name="sunny-outline" size={22} color={colors.textMuted} style={{ marginLeft: spacing.sm }} />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  {workingPlan.days.map(option => (
                    <Pressable
                      key={option.dayNumber}
                      onPress={() => setActiveDay(option.dayNumber)}
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 14,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: option.dayNumber === day.dayNumber ? colors.primary : colors.border,
                        backgroundColor: option.dayNumber === day.dayNumber ? colors.primary : colors.surface,
                      }}
                    >
                      <Text style={[type.bodySm, { color: option.dayNumber === day.dayNumber ? colors.surface : colors.text, fontWeight: '800' }]}>
                        Day {option.dayNumber}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <TextInput
                value={day.opening}
                onChangeText={opening => savePlan({ ...workingPlan, days: workingPlan.days.map(item => item.dayNumber === day.dayNumber ? { ...item, opening } : item) })}
                multiline
                style={[type.bodySm, { marginTop: spacing.md, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.sm }]}
              />

              <View style={{ marginTop: spacing.lg }}>
                {day.activities.map((activity, index) => (
                  <EditableStop
                    key={`${activity.placeId}-${index}`}
                    time={TIMES[index] || 'Open'}
                    activity={activity}
                    place={catalogPlaces.find(place => place.id === activity.placeId)}
                    index={index}
                    canMoveUp={index > 0}
                    canMoveDown={index < day.activities.length - 1}
                    onChange={patch => updateActivity(day.dayNumber, index, patch)}
                    onMoveUp={() => moveActivity(day.dayNumber, index, -1)}
                    onMoveDown={() => moveActivity(day.dayNumber, index, 1)}
                  />
                ))}
                <Pressable
                  onPress={addOpenStop}
                  style={({ pressed }) => ({
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: colors.borderStrong,
                    borderRadius: 10,
                    padding: spacing.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    backgroundColor: colors.surface,
                    opacity: pressed ? 0.82 : 1,
                  })}
                >
                  <Ionicons name="add" size={24} color={colors.text} />
                  <View>
                    <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>Add stop</Text>
                    <Text style={type.bodySm}>Creates an editable open slot in this day</Text>
                  </View>
                </Pressable>
              </View>

              <SuggestionRow
                suggestions={suggestions}
                showWhy={showWhy}
                addedIds={addedSuggestionIds}
                onToggleWhy={() => setShowWhy(value => !value)}
                onAdd={addSuggestion}
              />

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, gap: spacing.lg }}>
                <Metric label="Stops used" value={`${workingPlan.days.reduce((total, item) => total + item.activities.length, 0)}`} />
                <Metric label="Feed ignored" value="Yes" />
                <View style={{ flex: 1 }} />
                <Button label={saved ? 'Saved' : 'Save Day'} onPress={persist} style={{ borderRadius: 8, paddingHorizontal: spacing.lg }} />
                <Pressable onPress={() => setShowMenu(open => !open)} style={{ width: 42, height: 48, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="chevron-down" size={18} color={colors.surface} />
                </Pressable>
              </View>
            </>
          )
        )}
      </ScrollView>
    </View>
  );
}

function EmptyState({ onBack }: { onBack: () => void }) {
  return (
    <View style={{
      marginTop: spacing.xl,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: spacing.lg,
      alignItems: 'center',
    }}>
      <Ionicons name="bookmark-outline" size={32} color={colors.primary} />
      <Text style={[type.h3, { marginTop: spacing.md, textAlign: 'center' }]}>No saved places yet</Text>
      <Text style={[type.bodySm, { marginTop: spacing.sm, textAlign: 'center' }]}>
        Build itinerary will not pull from the full feed. Save the places you want first.
      </Text>
      <Button label="Go save places" onPress={onBack} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
    </View>
  );
}

function EditableStop({ time, activity, place, index, canMoveUp, canMoveDown, onChange, onMoveUp, onMoveDown }: {
  time: string;
  activity: ItineraryActivity;
  place?: Place;
  index: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (patch: Partial<ItineraryActivity>) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={[type.bodySm, { fontSize: 11, marginBottom: spacing.xs }]}>{time}</Text>
      <View style={{ minHeight: 82, backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', padding: 7, gap: spacing.sm }}>
        <View style={{ gap: 4 }}>
          <Pressable onPress={onMoveUp} disabled={!canMoveUp} style={{ opacity: canMoveUp ? 1 : 0.25 }}>
            <Ionicons name="chevron-up" size={18} color={colors.textFaint} />
          </Pressable>
          <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'center' }}>{index + 1}</Text>
          <Pressable onPress={onMoveDown} disabled={!canMoveDown} style={{ opacity: canMoveDown ? 1 : 0.25 }}>
            <Ionicons name="chevron-down" size={18} color={colors.textFaint} />
          </Pressable>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <TextInput
            value={activity.title}
            onChangeText={title => onChange({ title })}
            style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 16, color: colors.text, fontWeight: '800', paddingVertical: 0 }}
          />
          <TextInput
            value={activity.narrative}
            onChangeText={narrative => onChange({ narrative })}
            multiline
            style={{ fontFamily: fonts.body, fontSize: 11, lineHeight: 15, color: colors.textMuted, paddingVertical: 0 }}
          />
        </View>
        {place?.imageUrl && <Image source={{ uri: place.imageUrl }} style={{ width: 62, height: 50, borderRadius: 7 }} contentFit="cover" />}
      </View>
    </View>
  );
}

function SuggestionRow({ suggestions, showWhy, addedIds, onToggleWhy, onAdd }: {
  suggestions: Place[];
  showWhy: boolean;
  addedIds: string[];
  onToggleWhy: () => void;
  onAdd: (placeId: string) => void;
}) {
  return (
    <View style={{ marginTop: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm }}>
        <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>Voya suggestions</Text>
        <Pressable onPress={onToggleWhy}>
          <Text style={[type.bodySm, { color: colors.primary, textDecorationLine: 'underline' }]}>{showWhy ? 'Hide why' : 'Why these?'}</Text>
        </Pressable>
      </View>
      {showWhy && (
        <View style={{ marginBottom: spacing.sm, borderRadius: 8, backgroundColor: colors.amberSoft, padding: spacing.sm }}>
          <Text style={[type.bodySm, { color: colors.text }]}>Suggestions fill common gaps, but they are not added until you tap Save to add.</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {suggestions.map(place => {
          const added = addedIds.includes(place.id);
          return (
            <Pressable
              key={place.id}
              onPress={() => onAdd(place.id)}
              style={({ pressed }) => ({
                flex: 1,
                borderRadius: 9,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: added ? colors.primary : colors.border,
                overflow: 'hidden',
                opacity: pressed ? 0.82 : 1,
              })}
            >
              {place.imageUrl && <Image source={{ uri: place.imageUrl }} style={{ width: '100%', height: 76 }} contentFit="cover" />}
              <View style={{ padding: 8 }}>
                <Text style={{ fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: colors.text, fontWeight: '800' }}>{place.name}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 10, lineHeight: 13, color: colors.textMuted }}>{labelFor(place.category)}</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                  <Text style={{ fontSize: 10, color: added ? colors.primary : colors.textMuted }}>{added ? 'Added' : 'Save to add'}</Text>
                  <Ionicons name={added ? 'checkmark' : 'add'} size={16} color={colors.text} />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function CalendarView({ plan, activeDay, onSelectDay }: { plan: Itinerary; activeDay: number; onSelectDay: (day: number) => void }) {
  return (
    <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
      {plan.days.map(day => (
        <Pressable
          key={day.dayNumber}
          onPress={() => onSelectDay(day.dayNumber)}
          style={({ pressed }) => ({
            borderRadius: 10,
            borderWidth: 1,
            borderColor: activeDay === day.dayNumber ? colors.primary : colors.border,
            backgroundColor: colors.surface,
            padding: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            opacity: pressed ? 0.82 : 1,
          })}
        >
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: activeDay === day.dayNumber ? colors.primary : colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[type.bodySm, { color: activeDay === day.dayNumber ? colors.surface : colors.primary, fontWeight: '900' }]}>{day.date}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.bodySm, { color: colors.text, fontWeight: '900' }]}>Day {day.dayNumber}</Text>
            <Text style={[type.bodySm, { marginTop: 2 }]}>{day.activities.length} stops · {day.theme}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

function DetailsView({ selectedPlaces, stopsCount, daysCount, onReset }: {
  selectedPlaces: Place[];
  stopsCount: number;
  daysCount: number;
  onReset: () => void;
}) {
  return (
    <View style={{ marginTop: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <MetricBox label="Days" value={`${daysCount}`} />
        <MetricBox label="Editable stops" value={`${stopsCount}`} />
        <MetricBox label="Source" value="Saved" />
      </View>
      <Text style={[type.bodySm, { color: colors.text, fontWeight: '800', marginTop: spacing.lg, marginBottom: spacing.sm }]}>Saved inputs</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {selectedPlaces.map(place => place && (
          <View key={place.id} style={{ borderRadius: 14, backgroundColor: colors.greenSoft, paddingHorizontal: 10, paddingVertical: 7 }}>
            <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>{place.name}</Text>
          </View>
        ))}
      </View>
      <Button label="Reset from saved places" onPress={onReset} variant="ghost" style={{ marginTop: spacing.lg }} />
    </View>
  );
}

function MenuAction({ label, icon, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ minHeight: 44, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
      <Ionicons name={icon} size={17} color={colors.primary} />
      <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>{label}</Text>
    </Pressable>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.text, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: spacing.md }}>
      <Text style={[type.bodySm, { color: colors.textMuted }]}>{label}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 18, color: colors.text, fontWeight: '900', marginTop: spacing.xs }}>{value}</Text>
    </View>
  );
}

function addActivityToDay(plan: Itinerary, dayNumber: number, activity: ItineraryActivity): Itinerary {
  return {
    ...plan,
    days: plan.days.map(day => day.dayNumber === dayNumber
      ? { ...day, activities: [...day.activities, activity] }
      : day),
  };
}

function labelFor(category: Place['category']) {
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
