import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, name } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Check if user already exists
    let user = await db.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (user) {
      // User exists - check if active
      if (!user.isActive) {
        return NextResponse.json(
          { success: false, error: 'Account is deactivated' },
          { status: 403 }
        );
      }

      // Update name if provided and current name is default-like
      if (name && name.trim() && (!user.name || user.name === user.email.split('@')[0])) {
        user = await db.user.update({
          where: { id: user.id },
          data: { name: name.trim() },
        });
      }

      // Create a quick-login account link if not already present
      const existingAccount = await db.account.findFirst({
        where: {
          provider: 'quick-login',
          userId: user.id,
        },
      });

      if (!existingAccount) {
        await db.account.create({
          data: {
            userId: user.id,
            type: 'passwordless',
            provider: 'quick-login',
            providerAccountId: user.id,
          },
        });
      }
    } else {
      // Create new user (no password - passwordless)
      isNewUser = true;
      const userName = (name && name.trim()) || email.split('@')[0];
      user = await db.user.create({
        data: {
          email,
          name: userName,
          password: null, // Passwordless user
          role: 'CLIENT',
        },
      });

      // Create quick-login account link
      await db.account.create({
        data: {
          userId: user.id,
          type: 'passwordless',
          provider: 'quick-login',
          providerAccountId: user.id,
        },
      });

      // Create wishlist and cart for new user
      try {
        await db.wishlist.create({ data: { userId: user.id } });
      } catch {
        /* may already exist */
      }
      try {
        await db.cart.create({ data: { userId: user.id } });
      } catch {
        /* may already exist */
      }
    }

    // Clean up old sessions and create a new session
    await db.session.deleteMany({ where: { userId: user.id } });

    const sessionToken = crypto.randomUUID();
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.session.create({
      data: {
        sessionToken,
        userId: user.id,
        expires,
      },
    });

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.image,
          isActive: user.isActive,
        },
        token: sessionToken,
        isNewUser,
      },
    });

    // Set cookie as well for fallback
    response.cookies.set('auth-token', sessionToken, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('Quick login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
