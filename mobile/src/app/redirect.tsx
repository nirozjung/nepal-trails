import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '../lib/theme';

/**
 * Landing route for the Keycloak redirect on web (/redirect). The sign-in popup closes itself
 * (see maybeCompleteAuthSession in AuthProvider); this just avoids an "unmatched route" flash.
 */
export default function RedirectScreen() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
