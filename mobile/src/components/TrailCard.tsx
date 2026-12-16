import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';
import type { TrailFeature } from '../lib/types';
import { DifficultyBadge } from './DifficultyBadge';

export function TrailCard({ trail }: { trail: TrailFeature }) {
  const p = trail.properties;
  return (
    <Link href={{ pathname: '/trail/[id]', params: { id: String(trail.id) } }} asChild>
      <Pressable style={styles.card} accessibilityRole="button" accessibilityLabel={p.name}>
        <View style={styles.header}>
          <Text style={styles.name}>{p.name}</Text>
          <DifficultyBadge difficulty={p.difficulty} />
        </View>
        <Text style={styles.region}>{p.region}</Text>
        <View style={styles.stats}>
          <Stat label="Length" value={`${p.lengthKm} km`} />
          <Stat label="Ascent" value={`${p.elevationGainM} m`} />
          <Stat label="Max" value={p.maxElevationM != null ? `${p.maxElevationM} m` : '–'} />
        </View>
      </Pressable>
    </Link>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  name: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
  region: { marginTop: 2, color: colors.muted, fontSize: 13 },
  stats: { flexDirection: 'row', marginTop: 12, gap: 24 },
  stat: {},
  statValue: { fontSize: 15, fontWeight: '600', color: colors.text },
  statLabel: { fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
});
