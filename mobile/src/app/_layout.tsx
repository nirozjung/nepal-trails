import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../auth/AuthProvider';
import { colors } from '../lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.primary,
            headerStyle: { backgroundColor: colors.background },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Nepal Trails' }} />
          <Stack.Screen name="map" options={{ title: 'Trail map' }} />
          <Stack.Screen name="trail/[id]" options={{ title: 'Trail' }} />
          <Stack.Screen name="profile" options={{ title: 'Account' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
