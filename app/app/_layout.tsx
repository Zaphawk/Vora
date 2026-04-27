import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { colors, fonts } from '../src/theme';

export default function RootLayout() {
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
        <Stack.Screen name="setup" options={{ title: 'Plan a trip' }} />
        <Stack.Screen name="leg/[legId]/discovery" options={{ title: '' }} />
        <Stack.Screen name="leg/[legId]/itinerary" options={{ title: '' }} />
        <Stack.Screen name="cultural/[destination]" options={{ title: 'Know before you go' }} />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}
