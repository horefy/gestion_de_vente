import { db } from '@/lib/db';
import { cookies } from 'next/headers';

export async function getAuthUser(): Promise<any | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { sessionToken: token },
    include: { user: true },
  });

  if (!session || session.expires < new Date()) {
    return null;
  }

  return session.user;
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
