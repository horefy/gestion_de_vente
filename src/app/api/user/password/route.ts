import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcryptjs';

// PUT /api/user/password - Change the authenticated user's password
// Body: { currentPassword, newPassword }
// - Verifies currentPassword against stored hash
// - Validates newPassword strength (min 6 chars)
// - Deletes all other sessions of this user (forces re-login on other tabs/devices)
export async function PUT(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return NextResponse.json(
        { success: false, error: 'Current password is required' },
        { status: 400 }
      );
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters' },
        { status: 400 }
      );
    }

    if (newPassword.length > 100) {
      return NextResponse.json(
        { success: false, error: 'New password is too long' },
        { status: 400 }
      );
    }

    // Fetch the full user (with password hash)
    const fullUser = await db.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Account must have a password (Google-only accounts don't)
    if (!fullUser.password) {
      return NextResponse.json(
        {
          success: false,
          error: 'This account has no password set. Use the forgot password flow to create one.',
        },
        { status: 400 }
      );
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, fullUser.password);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Current password is incorrect' },
        { status: 401 }
      );
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await db.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    // Delete all sessions EXCEPT the current one (so the user stays logged in
    // on this tab but is logged out everywhere else).
    const requestToken =
      request.headers.get('x-auth-token') ||
      request.headers.get('authorization')?.replace('Bearer ', '');
    await db.session.deleteMany({
      where: {
        userId: user.id,
        NOT: requestToken ? { sessionToken: requestToken } : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      data: { message: 'Password updated successfully' },
    });
  } catch (error) {
    console.error('Password change error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
