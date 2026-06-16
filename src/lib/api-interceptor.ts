import { getAuthToken, setAuthToken } from '@/lib/auth-storage';
// ============================================
// API INTERCEPTOR - Routes all /api/ calls to Python backend
// ============================================
// This module intercepts browser fetch calls to /api/* URLs
// and automatically adds the XTransformPort parameter so that
// the Caddy gateway forwards them to the Python FastAPI backend
// running on port 8000, instead of the Next.js API routes.
//
// Usage: Import this module once in the app entry point.
// All subsequent fetch('/api/...') calls will be automatically routed.

const PYTHON_API_PORT = 8000;

let interceptorInstalled = false;

export function installApiInterceptor() {
  if (interceptorInstalled) return;
  if (typeof window === 'undefined') return;

  const originalFetch = window.fetch;

  window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    let url: string;

    if (input instanceof Request) {
      url = input.url;
    } else if (input instanceof URL) {
      url = input.toString();
    } else {
      url = input as string;
    }

    // Only intercept /api/ calls that don't already have XTransformPort
    if (url.startsWith('/api/') && !url.includes('XTransformPort')) {
      const separator = url.includes('?') ? '&' : '?';
      const newUrl = `${url}${separator}XTransformPort=${PYTHON_API_PORT}`;

      // Also inject auth token if not already present
      if (init && init.headers) {
        const headers = init.headers as Record<string, string>;
        if (!headers['x-auth-token'] && !headers['X-Auth-Token']) {
          const token = getAuthToken();
          if (token) {
            headers['x-auth-token'] = token;
          }
        }
      } else if (init) {
        const token = getAuthToken();
        if (token) {
          init.headers = { 'x-auth-token': token };
        }
      }

      if (input instanceof Request) {
        return originalFetch(new Request(newUrl, input), init);
      }
      return originalFetch(newUrl, init);
    }

    return originalFetch(input, init);
  };

  interceptorInstalled = true;
  console.log('[API Interceptor] Installed - routing /api/* calls to Python backend on port', PYTHON_API_PORT);
}
