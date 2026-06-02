import { db } from '@/lib/db';
import { cookies } from 'next/headers';

export async function getAuthUser(): Promise<any | null> {
  // 1. Try cookie-based auth first
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (token) {
      const session = await db.session.findUnique({
        where: { sessionToken: token },
        include: { user: true },
      });
      if (session && session.expires > new Date()) {
        return session.user;
      }
    }
  } catch {
    // cookies() might fail in some contexts
  }

  return null;
}

export async function getAuthUserFromRequest(request: Request): Promise<any | null> {
  // 1. Try Authorization header (Bearer token)
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const session = await db.session.findUnique({
      where: { sessionToken: token },
      include: { user: true },
    });
    if (session && session.expires > new Date()) {
      return session.user;
    }
  }

  // 2. Try custom x-auth-token header
  const customToken = request.headers.get('x-auth-token');
  if (customToken) {
    const session = await db.session.findUnique({
      where: { sessionToken: customToken },
      include: { user: true },
    });
    if (session && session.expires > new Date()) {
      return session.user;
    }
  }

  // 3. Try cookie-based auth
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (token) {
      const session = await db.session.findUnique({
        where: { sessionToken: token },
        include: { user: true },
      });
      if (session && session.expires > new Date()) {
        return session.user;
      }
    }
  } catch {
    // cookies() might fail in some contexts
  }

  return null;
}

export async function getAuthUserIdFromRequest(request: Request): Promise<string | null> {
  const user = await getAuthUserFromRequest(request);
  return user?.id || null;
}

export async function getAuthUserId(): Promise<string | null> {
  const user = await getAuthUser();
  return user?.id || null;
}

export function requireAuth(user: any) {
  if (!user) {
    return { error: 'Unauthorized', status: 401 };
  }
  return null;
}

export function requireRole(user: any, role: string) {
  if (!user) {
    return { error: 'Unauthorized', status: 401 };
  }
  if (user.role !== role && user.role !== 'ADMIN') {
    return { error: 'Forbidden', status: 403 };
  }
  return null;
}
