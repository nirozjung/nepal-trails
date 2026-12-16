import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * In development the API and Keycloak run on your computer (docker compose).
 * Expo's dev server already knows your computer's LAN address, so we reuse it:
 * the phone/emulator reaches http://<your-computer>:8080 without any manual setup.
 * Override with EXPO_PUBLIC_API_URL / EXPO_PUBLIC_KEYCLOAK_URL for staging or production.
 */
function devHost(): string {
  if (Platform.OS === 'web') {
    return window.location.hostname; // browser: same machine/host that served the page
  }
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.20:8081"
  if (hostUri) {
    return hostUri.split(':')[0];
  }
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${devHost()}:8080`;
export const KEYCLOAK_URL = process.env.EXPO_PUBLIC_KEYCLOAK_URL ?? `http://${devHost()}:8180`;
export const KEYCLOAK_REALM = 'nepal-trails';
export const KEYCLOAK_CLIENT_ID = 'nepal-trails-app';
export const KEYCLOAK_ISSUER = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`;
