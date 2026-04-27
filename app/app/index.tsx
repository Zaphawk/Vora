import { View, Text, ImageBackground, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, type, fonts } from '../src/theme';

const HERO = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1200&auto=format&fit=crop';

export default function Welcome() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ImageBackground source={{ uri: HERO }} style={{ flex: 1 }} resizeMode="cover">
        <View style={{ flex: 1, backgroundColor: 'rgba(247,243,236,0.18)' }}>
          <SafeAreaView style={{ flex: 1, paddingHorizontal: spacing.lg }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={[type.display, { marginTop: 72, fontSize: 76, lineHeight: 84 }]}>Voya</Text>
              <Text style={[type.label, {
                marginTop: spacing.lg,
                color: colors.text,
                textAlign: 'center',
                lineHeight: 18,
              }]}>
                DISCOVER PLACES.{'\n'}LEARN FROM PEOPLE.{'\n'}PLAN UNFORGETTABLE{'\n'}JOURNEYS WITH AI.
              </Text>
              <View style={{ flex: 1 }} />
              <View style={{ flexDirection: 'row', gap: 7, marginBottom: spacing.xl }}>
                <Dot active />
                <Dot />
                <Dot />
              </View>
            </View>

            <View style={{ gap: spacing.sm, marginBottom: spacing.xxl }}>
              <AuthButton dark icon="logo-apple" label="Continue with Apple" onPress={() => router.push('/setup')} />
              <AuthButton icon="logo-google" label="Continue with Google" onPress={() => router.push('/setup')} />
              <Pressable onPress={() => router.push('/setup')} style={{ paddingVertical: spacing.md }}>
                <Text style={[type.bodySm, { textAlign: 'center', color: colors.text }]}>Continue with email</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/import')} style={{ paddingVertical: spacing.xs }}>
                <Text style={[type.bodySm, { textAlign: 'center', color: colors.primary, fontWeight: '800' }]}>Import from a video</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </View>
  );
}

function Dot({ active }: { active?: boolean }) {
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: active ? colors.surface : '#D7D0C4' }} />;
}

function AuthButton({ dark, icon, label, onPress }: { dark?: boolean; icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        height: 58,
        borderRadius: 8,
        backgroundColor: dark ? colors.primary : colors.surface,
        borderWidth: dark ? 0 : 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: spacing.sm,
        opacity: pressed ? 0.84 : 1,
      })}
    >
      <Ionicons name={icon} size={20} color={dark ? colors.surface : icon === 'logo-google' ? '#4285F4' : colors.primary} />
      <Text style={{ fontFamily: fonts.body, fontSize: 15, fontWeight: '700', color: dark ? colors.surface : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}
