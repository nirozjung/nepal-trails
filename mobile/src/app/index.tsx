import { Link, Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { TrailCard } from '../components/TrailCard';
import { TrailMap } from '../components/TrailMap';
import { api } from '../lib/api';
import { API_URL } from '../lib/config';
import { colors } from '../lib/theme';
import { DIFFICULTIES, type Difficulty, type TrailCollection, type TrailFeature } from '../lib/types';

/** Width from which the list and the map are shown side by side (desktop browsers, tablets). */
const WIDE_BREAKPOINT = 900;

export default function TrailListScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const [trails, setTrails] = useState<TrailFeature[]>([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const collection = useMemo<TrailCollection>(
    () => ({ type: 'FeatureCollection', features: trails }),
    [trails],
  );

  const load = useCallback(async () => {
    try {
      const data = await api.listTrails({ q: search.trim(), difficulty });
      setTrails(data.features);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load trails');
    }
  }, [search, difficulty]);

  // Reload when filters change (search is debounced).
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      load().finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={[styles.screen, wide && styles.split]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerLinks}>
              {!wide && (
                <Link href="/map" style={styles.headerLink}>
                  Map
                </Link>
              )}
              <Link href="/profile" style={styles.headerLink}>
                Account
              </Link>
            </View>
          ),
        }}
      />

      <View style={wide ? styles.sidebar : styles.screen}>
        <TextInput
          style={styles.search}
          placeholder="Search trails"
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />

        <View style={styles.chips}>
          {DIFFICULTIES.map((d) => (
            <Pressable
              key={d}
              onPress={() => setDifficulty(difficulty === d ? undefined : d)}
              style={[styles.chip, difficulty === d && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: difficulty === d }}
            >
              <Text style={[styles.chipText, difficulty === d && styles.chipTextActive]}>{d}</Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator style={styles.center} color={colors.primary} />
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Text style={styles.hint}>Is the API running at {API_URL}?</Text>
            <Pressable onPress={onRefresh} style={styles.retry}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={trails}
            keyExtractor={(t) => String(t.id)}
            renderItem={({ item }) => <TrailCard trail={item} />}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={<Text style={styles.hint}>No trails match your search.</Text>}
          />
        )}
      </View>

      {wide && (
        <TrailMap
          style={styles.wideMap}
          trails={collection}
          onSelect={(id) => router.push({ pathname: '/trail/[id]', params: { id: String(id) } })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  split: { flexDirection: 'row' },
  sidebar: { width: 420, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.border },
  wideMap: { flex: 1 },
  headerLinks: { flexDirection: 'row', gap: 16, marginRight: 16 },
  headerLink: { color: colors.primary, fontWeight: '600', fontSize: 16 },
  search: {
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  chipTextActive: { color: '#fff' },
  list: { padding: 16, paddingTop: 8 },
  center: { marginTop: 48, alignItems: 'center', paddingHorizontal: 24 },
  error: { color: colors.danger, fontWeight: '600', textAlign: 'center' },
  hint: { color: colors.muted, marginTop: 8, textAlign: 'center' },
  retry: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  retryText: { color: '#fff', fontWeight: '700' },
});
