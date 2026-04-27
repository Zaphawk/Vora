import { useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { colors, fonts, spacing, type } from '../src/theme';

type DetectedStop = {
  id: string;
  name: string;
  area: string;
  category: string;
  confidence: number;
  timestamp: string;
  selected: boolean;
};

const DETECTED_STOPS: DetectedStop[] = [
  { id: 'miradouro-graca', name: 'Miradouro da Graca', area: 'Graca', category: 'Viewpoint', confidence: 96, timestamp: '0:08', selected: true },
  { id: 'manteigaria', name: 'Manteigaria', area: 'Baixa', category: 'Bakery', confidence: 91, timestamp: '0:17', selected: true },
  { id: 'alfama', name: 'Alfama lanes', area: 'Alfama', category: 'Walk', confidence: 87, timestamp: '0:29', selected: true },
  { id: 'time-out-market', name: 'Time Out Market', area: 'Cais do Sodre', category: 'Food hall', confidence: 74, timestamp: '0:41', selected: false },
];

const SOURCE_NOTES = [
  'Narrator mentions "go early before the tram groups arrive"',
  'Caption tags Lisbon, Portugal and a May travel window',
  'Audio suggests pastry stop before the viewpoint walk',
];

export default function ImportConfirmationScreen() {
  const router = useRouter();
  const startTrip = useStore(s => s.startTrip);
  const setPlaceDecision = useStore(s => s.setPlaceDecision);
  const [activeTab, setActiveTab] = useState<'stops' | 'notes'>('stops');
  const [stops, setStops] = useState(DETECTED_STOPS);
  const [confirmed, setConfirmed] = useState(false);

  const selectedStops = useMemo(() => stops.filter(stop => stop.selected), [stops]);
  const averageConfidence = useMemo(() => {
    const total = selectedStops.reduce((sum, stop) => sum + stop.confidence, 0);
    return Math.round(total / Math.max(1, selectedStops.length));
  }, [selectedStops]);

  const toggleStop = (id: string) => {
    setStops(current => current.map(stop => stop.id === id ? { ...stop, selected: !stop.selected } : stop));
  };

  const updateStop = (id: string, field: keyof Pick<DetectedStop, 'name' | 'area' | 'category'>, value: string) => {
    setConfirmed(false);
    setStops(current => current.map(stop => stop.id === id ? { ...stop, [field]: value } : stop));
  };

  const confirmImport = () => {
    setConfirmed(true);
    if (selectedStops.length === 0) {
      router.push('/setup');
      return;
    }

    startTrip({
      name: 'Lisbon',
      mode: { primary: 'explore', secondary: 'unwind', primaryWeight: 62 },
      groupType: 'couple',
      groupSize: 2,
      legs: [{ destination: 'Lisbon', country: 'Portugal', startDate: '2025-05-18', endDate: '2025-05-25' }],
    });

    setTimeout(() => {
      const leg = useStore.getState().trip?.legs[0];
      if (!leg) {
        router.push('/setup');
        return;
      }

      selectedStops.forEach(stop => setPlaceDecision(leg.id, stop.id, 'want'));
      router.push(`/leg/${leg.id}/discovery`);
    }, 0);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[type.body, { fontWeight: '800' }]}>Video import</Text>
          <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <Text style={type.label}>Ready to confirm</Text>
          <Text style={[type.h1, { marginTop: spacing.xs }]}>We found a Lisbon day from your reel.</Text>
          <Text style={[type.bodySm, { marginTop: spacing.sm }]}>
            Edit any fuzzy names, keep the stops you want, then add them to your trip plan.
          </Text>
        </View>

        <View style={{
          marginTop: spacing.lg,
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: colors.primary,
          minHeight: 238,
        }}>
          <View style={{ flex: 1, padding: spacing.lg, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View>
                <Text style={[type.label, { color: '#FFFFFFC7' }]}>Travel reel</Text>
                <Text style={{ fontFamily: fonts.serif, fontSize: 28, lineHeight: 32, color: colors.surface, marginTop: spacing.xs }}>
                  Lisbon saved from video
                </Text>
              </View>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: 'rgba(255,255,255,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons name="play" size={23} color={colors.surface} />
              </View>
            </View>

            <View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
                <PreviewFrame label="0:08" active />
                <PreviewFrame label="0:17" />
                <PreviewFrame label="0:29" />
              </View>
              <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.24)' }}>
                <View style={{ width: '62%', height: 3, borderRadius: 2, backgroundColor: colors.surface }} />
              </View>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <Metric icon="location-outline" value={`${selectedStops.length} stops`} label="selected" />
          <Metric icon="analytics-outline" value={`${averageConfidence}%`} label="confidence" />
          <Metric icon="time-outline" value="1 day" label="trip span" />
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
          <Segment label="Detected stops" active={activeTab === 'stops'} onPress={() => setActiveTab('stops')} />
          <Segment label="Source notes" active={activeTab === 'notes'} onPress={() => setActiveTab('notes')} />
        </View>

        {activeTab === 'stops' ? (
          <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
            {stops.map(stop => (
              <StopRow
                key={stop.id}
                stop={stop}
                onToggle={() => toggleStop(stop.id)}
                onChange={(field, value) => updateStop(stop.id, field, value)}
              />
            ))}
          </View>
        ) : (
          <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
            {SOURCE_NOTES.map((note, index) => (
              <View key={note} style={{
                minHeight: 62,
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
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: index === 1 ? colors.greenSoft : colors.amberSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Ionicons name={index === 1 ? 'text-outline' : 'mic-outline'} size={15} color={colors.primary} />
                </View>
                <Text style={[type.bodySm, { flex: 1, color: colors.text }]}>{note}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{
          marginTop: spacing.lg,
          borderRadius: 12,
          backgroundColor: colors.amberSoft,
          padding: spacing.md,
          flexDirection: 'row',
          gap: spacing.sm,
        }}>
          <Ionicons name="sparkles-outline" size={21} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={[type.bodySm, { color: colors.text, fontWeight: '800' }]}>Suggested brief</Text>
            <Text style={[type.bodySm, { marginTop: 2 }]}>
              Gentle first day: viewpoint, pastry, tiled lanes, then an optional food hall dinner.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={confirmImport}
          style={({ pressed }) => ({
            marginTop: spacing.lg,
            height: 56,
            borderRadius: 8,
            backgroundColor: selectedStops.length > 0 ? confirmed ? colors.voteWant : colors.primary : colors.borderStrong,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
            opacity: pressed ? 0.84 : 1,
          })}
        >
          <Ionicons name={confirmed ? 'checkmark-circle-outline' : selectedStops.length > 0 ? 'add-circle-outline' : 'options-outline'} size={20} color={colors.surface} />
          <Text style={[type.button, { color: colors.surface }]}>
            {confirmed ? 'Imported into trip' : selectedStops.length > 0 ? `Confirm ${selectedStops.length} stops` : 'Continue to setup'}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
          <Pressable
            onPress={() => router.push('/setup')}
            style={({ pressed }) => ({
              flex: 1,
              height: 46,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: spacing.xs,
              opacity: pressed ? 0.82 : 1,
            })}
          >
            <Ionicons name="settings-outline" size={17} color={colors.primary} />
            <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>Review setup</Text>
          </Pressable>
          <Pressable
            onPress={confirmImport}
            style={({ pressed }) => ({
              flex: 1,
              height: 46,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: spacing.xs,
              opacity: pressed ? 0.82 : 1,
            })}
          >
            <Ionicons name="compass-outline" size={17} color={colors.primary} />
            <Text style={[type.bodySm, { color: colors.primary, fontWeight: '800' }]}>
              {selectedStops.length > 0 ? 'Open discovery' : 'Finish setup'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PreviewFrame({ label, active }: { label: string; active?: boolean }) {
  return (
    <View style={{
      flex: 1,
      height: 54,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: active ? colors.surface : 'rgba(255,255,255,0.18)',
      backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.1)',
      justifyContent: 'flex-end',
      padding: 7,
    }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.surface, fontWeight: '800' }}>{label}</Text>
    </View>
  );
}

function Metric({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  return (
    <View style={{
      flex: 1,
      minHeight: 76,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: spacing.sm,
      justifyContent: 'space-between',
    }}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <View>
        <Text style={{ fontFamily: fonts.body, fontSize: 16, color: colors.text, fontWeight: '800' }}>{value}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 10, color: colors.textMuted }}>{label}</Text>
      </View>
    </View>
  );
}

function Segment({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        height: 34,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.primary : 'transparent',
      }}
    >
      <Text style={[type.bodySm, { color: active ? colors.surface : colors.textMuted, fontWeight: '800' }]}>{label}</Text>
    </Pressable>
  );
}

function StopRow({
  stop,
  onToggle,
  onChange,
}: {
  stop: DetectedStop;
  onToggle: () => void;
  onChange: (field: keyof Pick<DetectedStop, 'name' | 'area' | 'category'>, value: string) => void;
}) {
  return (
    <View
      style={{
        minHeight: 76,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: stop.selected ? colors.primary : colors.border,
        backgroundColor: colors.surface,
        padding: spacing.md,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
      }}
    >
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        style={({ pressed }) => ({
          width: 38,
          height: 38,
          borderRadius: 9,
          backgroundColor: stop.selected ? colors.greenSoft : colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Ionicons name={stop.selected ? 'checkmark' : 'add'} size={21} color={stop.selected ? colors.voteWant : colors.textMuted} />
      </Pressable>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <EditableField
          value={stop.name}
          onChangeText={value => onChange('name', value)}
          selected={stop.selected}
          weight="strong"
        />
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <EditableField
            value={stop.category}
            onChangeText={value => onChange('category', value)}
            selected={stop.selected}
          />
          <EditableField
            value={stop.area}
            onChangeText={value => onChange('area', value)}
            selected={stop.selected}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Ionicons name="time-outline" size={13} color={colors.textMuted} />
          <Text style={[type.bodySm, { color: colors.textMuted }]}>{stop.timestamp}</Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.primary, fontWeight: '800' }}>{stop.confidence}%</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 10, color: stop.selected ? colors.voteWant : colors.textMuted, fontWeight: '800' }}>
          {stop.selected ? 'IN' : 'OUT'}
        </Text>
      </View>
    </View>
  );
}

function EditableField({
  value,
  onChangeText,
  selected,
  weight = 'normal',
}: {
  value: string;
  onChangeText: (value: string) => void;
  selected: boolean;
  weight?: 'normal' | 'strong';
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholderTextColor={colors.textFaint}
      style={{
        flex: 1,
        minHeight: weight === 'strong' ? 34 : 30,
        borderRadius: 7,
        borderWidth: 1,
        borderColor: selected ? colors.border : colors.divider,
        backgroundColor: selected ? colors.surface : colors.bg,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        fontFamily: fonts.body,
        fontSize: weight === 'strong' ? 14 : 12,
        lineHeight: weight === 'strong' ? 18 : 16,
        color: selected ? colors.text : colors.textMuted,
        fontWeight: weight === 'strong' ? '800' : '700',
      }}
    />
  );
}
