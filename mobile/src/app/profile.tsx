import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { KEYCLOAK_ISSUER } from '../lib/config';
import { colors } from '../lib/theme';
import type { Me } from '../lib/types';

export default function ProfileScreen() {
  const { status, signIn, signOut, getAccessToken } = useAuth();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Once signed in, ask the backend who we are. This proves the whole chain works:
  // Keycloak login -> access token -> Spring Boot validates the JWT -> roles mapped.
  useEffect(() => {
    if (status !== 'signedIn') {
      setMe(null);
      return;
    }
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          return;
        }
        setMe(await api.me(token));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not reach the API');
      }
    })();
  }, [status, getAccessToken]);

  if (status === 'loading') {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  if (status === 'signedOut') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Sign in</Text>
        <Text style={styles.text}>
          Sign in to add trails and, later, save favourites and record hikes. Browsing trails never needs an account.
        </Text>
        <Pressable style={styles.button} onPress={signIn} accessibilityRole="button">
          <Text style={styles.buttonText}>Sign in with Keycloak</Text>
        </Pressable>
        <Text style={styles.hint}>Dev accounts: demo / demo123 · admin / admin123</Text>
        <Text style={styles.hint}>{KEYCLOAK_ISSUER}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{me?.username ?? 'Signed in'}</Text>
      {me ? (
        <>
          {me.email ? <Text style={styles.text}>{me.email}</Text> : null}
          <Text style={styles.text}>Roles: {me.roles.length ? me.roles.join(', ') : 'none'}</Text>
        </>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <ActivityIndicator color={colors.primary} />
      )}
      <Pressable style={[styles.button, styles.secondary]} onPress={signOut} accessibilityRole="button">
        <Text style={[styles.buttonText, { color: colors.primary }]}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 48 },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  text: { fontSize: 15, color: colors.text, lineHeight: 22 },
  hint: { fontSize: 12, color: colors.muted },
  error: { color: colors.danger },
  button: { marginTop: 12, backgroundColor: colors.primary, padding: 14, borderRadius: 12, alignItems: 'center' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
