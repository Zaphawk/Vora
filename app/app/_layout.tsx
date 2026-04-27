import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import 'react-native-reanimated';
import { colors, fonts } from '../src/theme';

export default function RootLayout() {
  const [iconsReady] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });

  if (!iconsReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { fontFamily: fonts.serif, fontSize: 18, color: colors.primary },
          headerTintColor: colors.primary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="import" options={{ title: 'Import' }} />
        <Stack.Screen name="setup" options={{ title: 'Plan a trip' }} />
        <Stack.Screen name="leg/[legId]/discovery" options={{ title: '' }} />
        <Stack.Screen name="leg/[legId]/place/[placeId]" options={{ title: '' }} />
        <Stack.Screen name="leg/[legId]/shortlist" options={{ title: '' }} />
        <Stack.Screen name="leg/[legId]/map" options={{ title: '' }} />
        <Stack.Screen name="leg/[legId]/itinerary" options={{ title: '' }} />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}
