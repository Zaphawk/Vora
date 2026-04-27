import { View, Text, ImageBackground, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { colors, spacing, type, fonts } from '../src/theme';

const HERO = 'https://picsum.photos/seed/voya-hero/1200/2000';

export default function Welcome() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.primary }}>
      <ImageBackground source={{ uri: HERO }} style={{ flex: 1 }} resizeMode="cover">
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(15, 28, 22, 0.45)',  // dark forest tint
        }}>
          <SafeAreaView style={{ flex: 1, paddingHorizontal: spacing.lg }}>
            {/* Wordmark */}
            <View style={{ marginTop: spacing.xxl, alignItems: 'center' }}>
              <Text style={{
                fontFamily: fonts.serif,
                fontSize: 72,
                lineHeight: 78,
                color: '#FFFFFF',
                letterSpacing: -1,
                ...(Platform.OS === 'web' ? { fontWeight: '500' as any } : {}),
              }}>Voya</Text>
              <Text style={{
                ...type.label,
                color: '#FFFFFFCC',
                marginTop: spacing.md,
                textAlign: 'center',
                letterSpacing: 2.2,
              }}>
                DISCOVER PLACES · PLAN JOURNEYS · WITH AI
              </Text>
            </View>

            <View style={{ flex: 1 }} />

            {/* Tagline + CTAs */}
            <View style={{ marginBottom: spacing.xl }}>
              <Text style={{
                fontFamily: fonts.serif,
                fontSize: 26,
                lineHeight: 34,
                color: '#FFFFFF',
                marginBottom: spacing.lg,
                textAlign: 'center',
              }}>
                Travel, written for you.
              </Text>
              <View style={{ gap: spacing.sm }}>
                <Button label="Plan a trip" onPress={() => router.push('/setup')} />
                <Button
                  label="Just browse Tokyo"
                  variant="ghost"
                  onPress={() => router.push('/setup')}
                  textColor="#FFFFFF"
                  style={{
                    borderColor: '#FFFFFF',
                    backgroundColor: 'rgba(255,255,255,0.08)',
                  }}
                />
              </View>
              <Text style={{
                ...type.bodySm,
                color: '#FFFFFF99',
                textAlign: 'center',
                marginTop: spacing.md,
              }}>
                MVP · Japan · Gemini 3 Flash
              </Text>
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </View>
  );
}
