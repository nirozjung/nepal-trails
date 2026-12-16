import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DifficultyBadge } from '../../components/DifficultyBadge';
import { ElevationProfile } from '../../components/ElevationProfile';
import { Stat } from '../../components/TrailCard';
import { TrailMap } from '../../components/TrailMap';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import type { TrailCollection, TrailDetail } from '../../lib/types';

export default function TrailDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trail, setTrail] = useState<TrailDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    api
      .getTrail(id)
      .then(setTrail)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load trail'));
  }, [id]);

  // TrailMap takes a collection; wrap the single feature.
  const collection = useMemo<TrailCollection | null>(
    () => (trail ? { type: 'FeatureCollection', features: [trail] } : null),
    [trail],
  );

  if (error) {
    return <Text style={styles.error}>{error}</Text>;
  }
  if (!trail || !collection) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  const p = trail.properties;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: p.name }} />
      <TrailMap trails={collection} showEndpoints style={styles.map} />

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{p.name}</Text>
          <DifficultyBadge difficulty={p.difficulty} />
        </View>
        <Text style={styles.region}>{p.region}</Text>

        <View style={styles.stats}>
          <Stat label="Length" value={`${p.lengthKm} km`} />
          <Stat label="Ascent" value={`${p.elevationGainM} m`} />
          <Stat label="Highest" value={p.maxElevationM != null ? `${p.maxElevationM} m` : '–'} />
        </View>

        <Text style={styles.section}>Elevation</Text>
        <ElevationProfile positions={trail.geometry.coordinates} />

        {p.description ? (
          <>
            <Text style={styles.section}>About this trail</Text>
            <Text style={styles.description}>{p.description}</Text>
          </>
        ) : null}

        {p.createdBy === 'sample-data' && (
          <Text style={styles.note}>
            Sample data: coarse, illustrative route. Not for navigation.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32, width: '100%', maxWidth: 960, alignSelf: 'center' },
  loading: { marginTop: 48 },
  error: { margin: 24, color: colors.danger, textAlign: 'center' },
  map: { height: 280 },
  body: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 22, fontWeight: '800', color: colors.text },
  region: { color: colors.muted, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 28, marginTop: 16 },
  section: { marginTop: 24, marginBottom: 8, fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  description: { fontSize: 15, lineHeight: 22, color: colors.text },
  note: { marginTop: 20, fontSize: 12, color: colors.muted, fontStyle: 'italic' },
});
