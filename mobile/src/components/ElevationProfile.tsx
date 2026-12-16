import type { Position } from 'geojson';
import { StyleSheet, Text, View } from 'react-native';
import { sampleElevations } from '../lib/geo';
import { colors } from '../lib/theme';

/** A light-weight bar profile of elevation along the route (no chart library needed). */
export function ElevationProfile({ positions, height = 80 }: { positions: Position[]; height?: number }) {
  const samples = sampleElevations(positions, 48);
  if (samples.length < 2) {
    return null;
  }
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  const range = Math.max(max - min, 1);

  return (
    <View>
      <View style={[styles.bars, { height }]}>
        {samples.map((value, i) => (
          <View
            key={i}
            style={[styles.bar, { height: 6 + ((value - min) / range) * (height - 6) }]}
          />
        ))}
      </View>
      <View style={styles.labels}>
        <Text style={styles.label}>{Math.round(min)} m</Text>
        <Text style={styles.label}>{Math.round(max)} m</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 1 },
  bar: { flex: 1, backgroundColor: colors.primary, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  label: { fontSize: 11, color: colors.muted },
});
