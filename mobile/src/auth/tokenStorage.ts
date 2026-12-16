import * as SecureStore from 'expo-secure-store';

// Native: the refresh token lives in the iOS Keychain / Android Keystore.
const KEY = 'nepaltrails.refreshToken';

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY).catch(() => null);
}

export async function setRefreshToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearRefreshToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
}
