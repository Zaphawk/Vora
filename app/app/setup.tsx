import { useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable, TextInput } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { useStore } from '../src/store';
import { colors, spacing, type } from '../src/theme';
import type { GroupType, TripMode } from '../src/types';

const MODES: { id: TripMode; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { id: 'unwind', label: 'Unwind', icon: 'chair-rolling' },
  { id: 'explore', label: 'Explore', icon: 'meditation' },
  { id: 'move', label: 'Move', icon: 'shoe-sneaker' },
  { id: 'luxe', label: 'Luxe', icon: 'diamond-stone' },
  { id: 'social', label: 'Social', icon: 'account-group-outline' },
  { id: 'family', label: 'Family', icon: 'human-male-female-child' },
];

const GROUP_TYPES: { id: GroupType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'solo', label: 'Solo', icon: 'person-outline' },
  { id: 'couple', label: 'Couple', icon: 'heart-outline' },
  { id: 'family', label: 'Family', icon: 'people-outline' },
  { id: 'friends', label: 'Friends', icon: 'chatbubbles-outline' },
];

export default function Setup() {
  const router = useRouter();
  const startTrip = useStore(s => s.startTrip);
  const [destination, setDestination] = useState('Lisbon');
  const [country, setCountry] = useState('Portugal');
  const [startDate, setStartDate] = useState('2025-05-18');
  const [endDate, setEndDate] = useState('2025-05-25');
  const [groupSize, setGroupSize] = useState(2);
  const [groupType, setGroupType] = useState<GroupType>('couple');
  const [primary, setPrimary] = useState<TripMode>('explore');
  const [secondary, setSecondary] = useState<TripMode>('unwind');
  const [primaryWeight, setPrimaryWeight] = useState(62);
  const [draftSaved, setDraftSaved] = useState(false);

  const tripName = useMemo(() => destination.trim() || 'New trip', [destination]);
  const canContinue = destination.trim().length > 0 && country.trim().length > 0 && startDate.trim().length > 0 && endDate.trim().length > 0;

  const onStart = () => {
    if (!canContinue) return;
    startTrip({
      name: tripName,
      mode: { primary, secondary, primaryWeight },
      groupType,
      groupSize,
      legs: [{ destination: destination.trim(), country: country.trim(), startDate: startDate.trim(), endDate: endDate.trim() }],
    });
    setTimeout(() => {
      const first = useStore.getState().trip?.legs[0];
      if (first) router.push(`/leg/${first.id}/discovery`);
    }, 0);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg }}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => setDraftSaved(true)} hitSlop={12}>
            <Text style={[type.bodySm, { color: colors.primary, fontWeight: '700' }]}>{draftSaved ? 'Draft Saved' : 'Save Draft'}</Text>
          </Pressable>
        </View>

        <Text style={[type.h1, { fontSize: 30, lineHeight: 36, marginBottom: spacing.xl }]}>Let{"'"}s plan your trip</Text>

        <EditableField label="DESTINATION" icon="location-outline" value={destination} onChangeText={setDestination} placeholder="City" />
        <EditableField label="COUNTRY" icon="flag-outline" value={country} onChangeText={setCountry} placeholder="Country" />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <EditableField label="START" icon="calendar-outline" value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" compact />
          <EditableField label="END" icon="calendar-outline" value={endDate} onChangeText={setEndDate} placeholder="YYYY-MM-DD" compact />
        </View>

        <Text style={[type.label, { marginBottom: spacing.xs }]}>GROUP SIZE</Text>
        <View style={fieldBox}>
          <Ionicons name="person-outline" size={18} color={colors.textMuted} />
          <Text style={[type.body, { flex: 1 }]}>{groupSize} {groupSize === 1 ? 'Adult' : 'Adults'}</Text>
          <Pressable onPress={() => setGroupSize(Math.max(1, groupSize - 1))} style={stepButton}>
            <Ionicons name="remove" size={18} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => setGroupSize(groupSize + 1)} style={stepButton}>
            <Ionicons name="add" size={18} color={colors.text} />
          </Pressable>
        </View>

        <Text style={[type.label, { marginBottom: spacing.xs }]}>GROUP TYPE</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {GROUP_TYPES.map(group => (
            <Pressable
              key={group.id}
              onPress={() => setGroupType(group.id)}
              style={({ pressed }) => ({
                flexBasis: '47.5%',
                flexGrow: 1,
                height: 48,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: groupType === group.id ? colors.primary : colors.border,
                backgroundColor: groupType === group.id ? colors.primary : colors.surface,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.sm,
                opacity: pressed ? 0.82 : 1,
              })}
            >
              <Ionicons name={group.icon} size={17} color={groupType === group.id ? colors.surface : colors.primary} />
              <Text style={[type.bodySm, { color: groupType === group.id ? colors.surface : colors.text, fontWeight: '800' }]}>{group.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[type.label, { marginTop: spacing.md }]}>TRIP MODE</Text>
        <Text style={[type.bodySm, { marginTop: 3, marginBottom: spacing.sm }]}>Blend two editable modes to shape your trip.</Text>
        <ModeGrid selected={primary} onSelect={setPrimary} />

        <Text style={[type.label, { marginTop: spacing.lg, marginBottom: spacing.xs }]}>SECONDARY MODE</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {MODES.filter(mode => mode.id !== primary).map(mode => (
            <Pressable
              key={mode.id}
              onPress={() => setSecondary(mode.id)}
              style={{
                paddingVertical: 9,
                paddingHorizontal: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: secondary === mode.id ? colors.primary : colors.border,
                backgroundColor: secondary === mode.id ? colors.greenSoft : colors.surface,
              }}
            >
              <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>{mode.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[fieldBox, { marginTop: spacing.xs }]}>
          <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>{labelFor(primary)}</Text>
          <Text style={[type.body, { color: colors.textMuted }]}>+</Text>
          <Text style={[type.bodySm, { flex: 1, color: colors.text, fontWeight: '800' }]}>{labelFor(secondary)}</Text>
          <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>{primaryWeight}%</Text>
        </View>

        <View style={{ marginTop: spacing.md, marginBottom: spacing.xxl }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs }}>
            <Text style={[type.bodySm, { fontSize: 11 }]}>More {labelFor(primary)}</Text>
            <Text style={[type.bodySm, { fontSize: 11 }]}>More {labelFor(secondary)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {[40, 50, 62, 70, 80].map(weight => (
              <Pressable
                key={weight}
                onPress={() => setPrimaryWeight(weight)}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: primaryWeight === weight ? colors.primary : colors.border,
                  backgroundColor: primaryWeight === weight ? colors.primary : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[type.bodySm, { color: primaryWeight === weight ? colors.surface : colors.text, fontWeight: '800' }]}>{weight}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Button label="Continue" onPress={onStart} disabled={!canContinue} style={{ height: 58, justifyContent: 'center', borderRadius: 8 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function EditableField({ label, icon, value, onChangeText, placeholder, compact }: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  compact?: boolean;
}) {
  return (
    <View style={{ flex: compact ? 1 : undefined }}>
      <Text style={[type.label, { marginBottom: spacing.xs }]}>{label}</Text>
      <View style={fieldBox}>
        <Ionicons name={icon} size={18} color={colors.textMuted} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          autoCapitalize="words"
          style={[type.body, { flex: 1, paddingVertical: 0, color: colors.text }]}
        />
      </View>
    </View>
  );
}

function ModeGrid({ selected, onSelect }: { selected: TripMode; onSelect: (mode: TripMode) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {MODES.map(mode => (
        <Pressable
          key={mode.id}
          onPress={() => onSelect(mode.id)}
          style={({ pressed }) => ({
            width: '31.5%',
            minHeight: 78,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: selected === mode.id ? colors.primary : colors.border,
            backgroundColor: selected === mode.id ? colors.primary : colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            opacity: pressed ? 0.82 : 1,
          })}
        >
          <MaterialCommunityIcons name={mode.icon} size={25} color={selected === mode.id ? colors.surface : colors.accent} />
          <Text style={[type.bodySm, { color: selected === mode.id ? colors.surface : colors.text, fontWeight: '700' }]}>
            {mode.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function labelFor(mode: TripMode) {
  return MODES.find(item => item.id === mode)?.label ?? mode;
}

const fieldBox = {
  minHeight: 52,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: colors.border,
  backgroundColor: colors.surface,
  paddingHorizontal: spacing.md,
  marginBottom: spacing.md,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: spacing.sm,
};

const stepButton = {
  width: 34,
  height: 34,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
