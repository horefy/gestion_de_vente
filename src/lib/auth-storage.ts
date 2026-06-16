// Centralized auth token storage helpers for the client side.
//
// WHY: The auth token used to be stored in localStorage, which is shared
// across all tabs of the same origin. This prevented two different users
// from being logged in at the same time in two different tabs (the second
// login would overwrite the first tab's token).
//
// SOLUTION: We now store the token in sessionStorage, which is scoped to
// a single tab. Each tab is an independent session, so the user can be
// logged in as a seller in one tab and as a client in another.
//
// All client-side code should read the token via getAuthToken() instead of
// touching localStorage/sessionStorage directly, so that the storage
// strategy stays consistent and easy to change in the future.

const AUTH_TOKEN_KEY = 'marketzone_auth_token';
const USER_KEY = 'marketzone_user';

/**
 * Read the current session's auth token.
 * Checks sessionStorage first (tab-isolated), then falls back to localStorage
 * for backward compatibility with sessions created before this change.
 */
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem(AUTH_TOKEN_KEY) ||
    localStorage.getItem(AUTH_TOKEN_KEY)
  );
}

/**
 * Persist the auth token for the current tab.
 * Uses sessionStorage so each browser tab keeps its own login.
 */
export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    // Remove any stale localStorage copy from the old strategy
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } else {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

/**
 * Read the cached user object for the current tab.
 */
export function getCachedUser<T = unknown>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored =
      sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    return stored ? (JSON.parse(stored) as T) : null;
  } catch {
    return null;
  }
}

/**
 * Persist the user object for the current tab.
 */
export function setCachedUser(user: unknown | null): void {
  if (typeof window === 'undefined') return;
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.removeItem(USER_KEY);
  } else {
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

/**
 * Build auth headers for a fetch call.
 * Pass `true` for `includeJson` to also set Content-Type: application/json.
 */
export function buildAuthHeaders(includeJson = false): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  if (token) headers['x-auth-token'] = token;
  return headers;
}
