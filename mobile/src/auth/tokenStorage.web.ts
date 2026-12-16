// Web: keep the refresh token in memory only. It is gone after a page reload, but Keycloak's
// own session cookie makes signing in again instant, and nothing sensitive sits in
// localStorage where any script on the page could read it.
let refreshToken: string | null = null;

export async function getRefreshToken(): Promise<string | null> {
  return refreshToken;
}

export async function setRefreshToken(token: string): Promise<void> {
  refreshToken = token;
}

export async function clearRefreshToken(): Promise<void> {
  refreshToken = null;
}
