import { StyleSheet, Text, View } from 'react-native';
import { difficultyColor } from '../lib/theme';
import type { Difficulty } from '../lib/types';

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <View style={[styles.badge, { backgroundColor: difficultyColor[difficulty] }]}>
      <Text style={styles.text}>{difficulty}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
});
