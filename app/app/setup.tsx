import { useMemo, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Pill } from '../src/components/Button';
import { useStore } from '../src/store';
import { MODE_LABELS, GROUP_LABELS, TripMode, GroupType } from '../src/types';
import { colors, spacing, type, radii, fonts } from '../src/theme';

const MODES: TripMode[] = ['unwind', 'explore', 'move', 'luxe', 'social', 'family'];
const GROUPS: GroupType[] = ['solo', 'couple', 'family', 'friends'];
const JAPAN_CITIES = ['Tokyo', 'Kyoto', 'Osaka'];

interface LegDraft { destination: string; startDate: string; endDate: string; }

function isoToday(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export default function Setup() {
  const router = useRouter();
  const startTrip = useStore(s => s.startTrip);

  const [legs, setLegs] = useState<LegDraft[]>([
    { destination: 'Tokyo', startDate: isoToday(14), endDate: isoToday(17) },
  ]);
  const [groupType, setGroupType] = useState<GroupType>('couple');
  const [groupSize, setGroupSize] = useState(2);
  const [primary, setPrimary] = useState<TripMode>('explore');
  const [secondary, setSecondary] = useState<TripMode | undefined>('unwind');
  const [primaryWeight, setPrimaryWeight] = useState(70);

  const tripName = useMemo(() => {
    const cities = legs.map(l => l.destination).filter(Boolean).join(' · ');
    return cities || 'Japan trip';
  }, [legs]);

  const canProceed = legs.every(l => l.destination && l.startDate && l.endDate);

  const updateLeg = (i: number, patch: Partial<LegDraft>) =>
    setLegs(ls => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLeg = () => {
    const last = legs[legs.length - 1];
    setLegs(ls => [...ls, { destination: '', startDate: last?.endDate || isoToday(0), endDate: '' }]);
  };
  const removeLeg = (i: number) => setLegs(ls => ls.filter((_, idx) => idx !== i));

  const onStart = () => {
    startTrip({
      name: tripName,
      mode: { primary, secondary, primaryWeight },
      groupType,
      groupSize,
      legs: legs.map(l => ({ ...l, country: 'Japan' })),
    });
    setTimeout(() => {
      const first = useStore.getState().trip?.legs[0];
      if (first) router.push(`/leg/${first.id}/discovery`);
    }, 0);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
      <Text style={[type.h1, { fontSize: 34, lineHeight: 40, marginBottom: spacing.xs }]}>
        Let's plan your trip
      </Text>
      <Text style={[type.bodySm, { marginBottom: spacing.xl, fontSize: 14, lineHeight: 20 }]}>
        One destination or several. We'll plan each leg in your trip's voice.
      </Text>

      {/* Legs */}
      <SectionLabel>DESTINATIONS</SectionLabel>
      {legs.map((leg, i) => (
        <View key={i} style={{
          backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md,
          marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
            <Text style={[type.label, { color: colors.primaryDim }]}>LEG {i + 1}</Text>
            {legs.length > 1 && (
              <Pressable onPress={() => removeLeg(i)} hitSlop={10}>
                <Text style={[type.bodySm, { color: colors.voteSkip }]}>Remove</Text>
              </Pressable>
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm }}>
            {JAPAN_CITIES.map(c => (
              <Pill key={c} label={c} active={leg.destination === c} onPress={() => updateLeg(i, { destination: c })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <DateInput value={leg.startDate} onChange={v => updateLeg(i, { startDate: v })} placeholder="Start" />
            <DateInput value={leg.endDate} onChange={v => updateLeg(i, { endDate: v })} placeholder="End" />
          </View>
        </View>
      ))}
      <Pressable onPress={addLeg} style={{ paddingVertical: 10, marginBottom: spacing.lg }}>
        <Text style={[type.body, { color: colors.primary, fontWeight: '600' }]}>+ Add another destination</Text>
      </Pressable>

      {/* Group — icon grid */}
      <SectionLabel>TRAVELLING AS</SectionLabel>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
        {GROUPS.map(g => (
          <IconCard
            key={g}
            icon={GROUP_LABELS[g].icon}
            label={GROUP_LABELS[g].title}
            active={groupType === g}
            onPress={() => setGroupType(g)}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg }}>
        <Text style={type.bodySm}>Group size</Text>
        <Pressable onPress={() => setGroupSize(Math.max(1, groupSize - 1))} style={stepperStyle}><Text style={type.body}>−</Text></Pressable>
        <Text style={[type.body, { minWidth: 24, textAlign: 'center', fontWeight: '600' }]}>{groupSize}</Text>
        <Pressable onPress={() => setGroupSize(groupSize + 1)} style={stepperStyle}><Text style={type.body}>+</Text></Pressable>
      </View>

      {/* Trip mode — 2x3 icon grid */}
      <SectionLabel>TRIP MODE</SectionLabel>
      <Text style={[type.bodySm, { marginBottom: spacing.sm, fontSize: 13 }]}>
        Primary tone — every itinerary day will lean this way.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
        {MODES.map(m => (
          <IconCard
            key={m}
            icon={MODE_LABELS[m].icon}
            label={MODE_LABELS[m].title}
            sub={MODE_LABELS[m].sub}
            active={primary === m}
            onPress={() => setPrimary(m)}
            wide
          />
        ))}
      </View>

      <Text style={[type.bodySm, { marginBottom: spacing.sm, fontSize: 13 }]}>Add a secondary mode (optional)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md }}>
        <Pill label="None" active={!secondary} onPress={() => setSecondary(undefined)} />
        {MODES.filter(m => m !== primary).map(m => (
          <Pill key={m} label={`${MODE_LABELS[m].icon}  ${MODE_LABELS[m].title}`} active={secondary === m} onPress={() => setSecondary(m)} />
        ))}
      </View>

      {secondary && (
        <View style={{ marginBottom: spacing.md }}>
          <Text style={[type.bodySm, { marginBottom: spacing.xs }]}>
            Lean: <Text style={{ color: colors.primary, fontWeight: '600' }}>{primaryWeight}% {MODE_LABELS[primary].title}</Text>
            {' / '}{100 - primaryWeight}% {MODE_LABELS[secondary].title}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[40, 50, 60, 70, 80].map(w => (
              <Pill key={w} label={`${w}%`} active={primaryWeight === w} onPress={() => setPrimaryWeight(w)} />
            ))}
          </View>
        </View>
      )}

      <Button label="Start discovering  →" onPress={onStart} disabled={!canProceed} style={{ marginTop: spacing.lg }} />
    </ScrollView>
  );
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={[type.label, { marginBottom: spacing.sm, color: colors.accent }]}>{children}</Text>;
}

function IconCard({ icon, label, sub, active, onPress, wide }: {
  icon: string; label: string; sub?: string; active?: boolean; onPress: () => void; wide?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexBasis: wide ? '31%' : '23%',
        flexGrow: 1,
        backgroundColor: active ? colors.primary : colors.surface,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
        padding: spacing.md,
        alignItems: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ fontSize: 22, color: active ? colors.surface : colors.primary, marginBottom: 6 }}>{icon}</Text>
      <Text style={{
        fontFamily: fonts.serif, fontSize: 15, lineHeight: 18,
        color: active ? colors.surface : colors.text, textAlign: 'center',
      }}>{label}</Text>
      {sub && (
        <Text style={{
          fontFamily: fonts.body, fontSize: 11, lineHeight: 14,
          color: active ? '#FFFFFFAA' : colors.textMuted,
          marginTop: 2, textAlign: 'center',
        }}>{sub}</Text>
      )}
    </Pressable>
  );
}

const stepperStyle = {
  width: 36, height: 36, borderRadius: 18,
  borderWidth: 1, borderColor: colors.borderStrong,
  alignItems: 'center' as const, justifyContent: 'center' as const,
};

function DateInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[type.label, { marginBottom: 4, color: colors.textFaint, fontSize: 9 }]}>{placeholder}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.textFaint}
        style={{
          borderWidth: 1, borderColor: colors.border, borderRadius: radii.sm,
          paddingHorizontal: 10, paddingVertical: 10, fontFamily: 'System',
          color: colors.text, backgroundColor: colors.bg,
        }}
        autoCapitalize="none"
      />
    </View>
  );
}
