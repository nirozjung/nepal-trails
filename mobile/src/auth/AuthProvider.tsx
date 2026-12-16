import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { KEYCLOAK_CLIENT_ID, KEYCLOAK_ISSUER } from '../lib/config';
import { clearRefreshToken, getRefreshToken, setRefreshToken } from './tokenStorage';

// Completes the browser session when Keycloak redirects back to the app.
WebBrowser.maybeCompleteAuthSession();

const redirectUri = AuthSession.makeRedirectUri({ scheme: 'nepaltrails', path: 'redirect' });

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** A valid access token (refreshed if needed), or null when signed out. */
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const discovery = AuthSession.useAutoDiscovery(KEYCLOAK_ISSUER);
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: KEYCLOAK_CLIENT_ID,
      redirectUri,
      scopes: ['openid', 'profile', 'email'],
      usePKCE: true,
    },
    discovery,
  );

  const [status, setStatus] = useState<AuthStatus>('loading');
  const tokens = useRef<AuthSession.TokenResponse | null>(null);
  const refreshing = useRef<Promise<AuthSession.TokenResponse | null> | null>(null);

  // Only the (small) refresh token is persisted; access tokens are re-issued from it.
  const adopt = useCallback(async (t: AuthSession.TokenResponse) => {
    tokens.current = t;
    if (t.refreshToken) {
      await setRefreshToken(t.refreshToken);
    }
    setStatus('signedIn');
  }, []);

  const clear = useCallback(async () => {
    tokens.current = null;
    await clearRefreshToken();
    setStatus('signedOut');
  }, []);

  const refresh = useCallback(
    async (refreshToken: string): Promise<AuthSession.TokenResponse | null> => {
      if (!discovery) {
        return null;
      }
      if (!refreshing.current) {
        refreshing.current = AuthSession.refreshAsync(
          { clientId: KEYCLOAK_CLIENT_ID, refreshToken },
          discovery,
        )
          .then(async (t) => {
            await adopt(t);
            return t;
          })
          .catch(async () => {
            await clear(); // refresh token expired or revoked
            return null;
          })
          .finally(() => {
            refreshing.current = null;
          });
      }
      return refreshing.current;
    },
    [discovery, adopt, clear],
  );

  // On start: if we have a stored refresh token, turn it into a session.
  useEffect(() => {
    if (!discovery || status !== 'loading') {
      return;
    }
    (async () => {
      const stored = await getRefreshToken();
      if (stored) {
        await refresh(stored);
      } else {
        setStatus('signedOut');
      }
    })();
  }, [discovery, status, refresh]);

  // After the Keycloak login page redirects back with a code, exchange it for tokens.
  useEffect(() => {
    if (response?.type !== 'success' || !request || !discovery) {
      return;
    }
    AuthSession.exchangeCodeAsync(
      {
        clientId: KEYCLOAK_CLIENT_ID,
        code: response.params.code,
        redirectUri,
        extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
      },
      discovery,
    )
      .then(adopt)
      .catch(() => setStatus('signedOut'));
  }, [response, request, discovery, adopt]);

  const signIn = useCallback(async () => {
    await promptAsync();
  }, [promptAsync]);

  const signOut = useCallback(async () => {
    const refreshToken = tokens.current?.refreshToken;
    if (discovery && refreshToken) {
      await AuthSession.revokeAsync(
        {
          clientId: KEYCLOAK_CLIENT_ID,
          token: refreshToken,
          tokenTypeHint: AuthSession.TokenTypeHint.RefreshToken,
        },
        discovery,
      ).catch(() => undefined);
    }
    // End the Keycloak browser session too, otherwise the next sign-in skips the login form.
    if (discovery?.endSessionEndpoint) {
      const url =
        `${discovery.endSessionEndpoint}?client_id=${encodeURIComponent(KEYCLOAK_CLIENT_ID)}` +
        `&post_logout_redirect_uri=${encodeURIComponent(redirectUri)}`;
      await WebBrowser.openAuthSessionAsync(url, redirectUri).catch(() => undefined);
    }
    await clear();
  }, [discovery, clear]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const current = tokens.current;
    if (!current) {
      return null;
    }
    if (!current.shouldRefresh()) {
      return current.accessToken;
    }
    if (!current.refreshToken) {
      return current.accessToken;
    }
    const next = await refresh(current.refreshToken);
    return next?.accessToken ?? null;
  }, [refresh]);

  const value = useMemo(
    () => ({ status, signIn, signOut, getAccessToken }),
    [status, signIn, signOut, getAccessToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
