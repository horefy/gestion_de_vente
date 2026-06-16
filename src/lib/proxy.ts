/**
 * Proxy helper to forward API requests to the Python FastAPI backend.
 * This replaces the direct Prisma/DB access with Python backend calls.
 */

const PYTHON_BACKEND_URL = 'http://localhost:8000';

interface ProxyOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  path: string;
}

/**
 * Forward an API request to the Python backend.
 * Strips the /api prefix from the path.
 */
export async function proxyToPython(request: Request, options: ProxyOptions) {
  const { method = 'GET', body, headers = {}, path } = options;
  
  // Build the Python backend URL (Python API routes are prefixed with /api)
  const url = `${PYTHON_BACKEND_URL}/api${path}`;
  
  // Forward headers from the original request
  const forwardHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };
  
  // Forward auth tokens
  const authToken = request.headers.get('x-auth-token');
  if (authToken) {
    forwardHeaders['x-auth-token'] = authToken;
  }
  
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    forwardHeaders['authorization'] = authHeader;
  }
  
  // Forward cookies
  const cookie = request.headers.get('cookie');
  if (cookie) {
    forwardHeaders['cookie'] = cookie;
  }
  
  try {
    const fetchOptions: RequestInit = {
      method,
      headers: forwardHeaders,
    };
    
    if (body && method !== 'GET') {
      fetchOptions.body = JSON.stringify(body);
    }
    
    const response = await fetch(url, fetchOptions);
    const data = await response.json();
    
    // Create response and forward any Set-Cookie headers
    const responseInit: ResponseInit = {
      status: response.status,
      headers: {},
    };
    
    // Forward Set-Cookie headers
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) {
      (responseInit.headers as Record<string, string>)['set-cookie'] = setCookie;
    }
    
    return new Response(JSON.stringify(data), {
      ...responseInit,
      headers: {
        'Content-Type': 'application/json',
        ...(responseInit.headers as Record<string, string>),
      },
    });
  } catch (error) {
    console.error('Python backend proxy error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Backend service unavailable' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Extract request body as JSON
 */
export async function getRequestBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
