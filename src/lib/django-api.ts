import { getAuthToken, setAuthToken } from '@/lib/auth-storage';
// Django backend fetch helper
// All API calls to the Django backend must use XTransformPort for Caddy gateway routing

const DJANGO_PORT = '3030';

/**
 * Build a Django API URL with XTransformPort parameter.
 * This ensures the Caddy gateway routes the request to the Django backend.
 */
export function djangoUrl(path: string): string {
  const separator = path.includes('?') ? '&' : '?';
  return `/api${path}${separator}XTransformPort=${DJANGO_PORT}`;
}

/**
 * Fetch wrapper for Django backend API calls.
 * Automatically adds auth token from localStorage and XTransformPort parameter.
 */
export async function djangoFetch<T = any>(
  path: string,
  options: RequestInit & { body?: any } = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  const { body, ...rest } = options;

  // Get auth token from localStorage
  const token = typeof window !== 'undefined' ? getAuthToken() : null;

  const config: RequestInit = {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-auth-token': token } : {}),
      ...rest.headers,
    },
    credentials: 'include',
  };

  if (body) {
    config.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  try {
    const res = await fetch(djangoUrl(path), config);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('Django API Error:', error);
    return { success: false, error: 'Network error' };
  }
}
