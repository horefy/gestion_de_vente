// Helper for authenticated fetch calls
// Sends the stored auth token via x-auth-token header

const AUTH_TOKEN_KEY = 'marketzone_auth_token';

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export interface FetchOptions extends RequestInit {
  auth?: boolean; // Whether to include auth token (default: true)
}

export async function authFetch(url: string, options: FetchOptions = {}): Promise<Response> {
  const { auth = true, headers: customHeaders, ...rest } = options;
  
  const headers: Record<string, string> = {};
  
  // Merge existing headers
  if (customHeaders) {
    if (customHeaders instanceof Headers) {
      customHeaders.forEach((value, key) => { headers[key] = value; });
    } else if (Array.isArray(customHeaders)) {
      customHeaders.forEach(([key, value]) => { headers[key] = value; });
    } else {
      Object.assign(headers, customHeaders);
    }
  }
  
  // Add auth token if requested
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['x-auth-token'] = token;
    }
  }
  
  return fetch(url, {
    ...rest,
    headers,
    credentials: 'include',
  });
}

export async function authFetchJSON<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  const res = await authFetch(url, options);
  return res.json();
}
