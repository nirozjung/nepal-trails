import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { TrailMap } from '../components/TrailMap';
import { api } from '../lib/api';
import { colors } from '../lib/theme';
import type { TrailCollection } from '../lib/types';

export default function MapScreen() {
  const router = useRouter();
  const [trails, setTrails] = useState<TrailCollection | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listTrails()
      .then(setTrails)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load trails'));
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }
  if (!trails) {
    return <ActivityIndicator style={styles.center} color={colors.primary} />;
  }
  return (
    <TrailMap
      style={styles.map}
      trails={trails}
      onSelect={(id) => router.push({ pathname: '/trail/[id]', params: { id: String(id) } })}
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  error: { color: colors.danger, textAlign: 'center' },
});
