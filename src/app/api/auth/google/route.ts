import { NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { db } from '@/lib/db';

const googleClient = new OAuth2Client();

export async function POST(request: Request) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return NextResponse.json(
        { success: false, error: 'Google authentication is not configured' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { idToken } = body;

    if (!idToken) {
      return NextResponse.json(
        { success: false, error: 'Google ID token is required' },
        { status: 400 }
      );
    }

    // Verify the Google ID token
    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken,
        audience: clientId,
      });
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid Google token' },
        { status: 401 }
      );
    }

    const payload = ticket.getPayload();
    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Invalid Google token payload' },
        { status: 401 }
      );
    }

    const googleEmail = payload.email;
    const googleName = payload.name || googleEmail.split('@')[0];
    const googlePicture = payload.picture || null;
    const googleSub = payload.sub; // Google's unique user ID

    if (!googleEmail) {
      return NextResponse.json(
        { success: false, error: 'Google account has no email associated' },
        { status: 400 }
      );
    }

    // Check if user already exists with this email
    let user = await db.user.findUnique({
      where: { email: googleEmail },
    });

    if (user) {
      // User exists - update their profile image if we got one from Google
      if (googlePicture && !user.image) {
        user = await db.user.update({
          where: { id: user.id },
          data: { image: googlePicture },
        });
      }

      // Ensure the Google account is linked
      const existingAccount = await db.account.findFirst({
        where: {
          provider: 'google',
          providerAccountId: googleSub,
        },
      });

      if (!existingAccount) {
        await db.account.create({
          data: {
            userId: user.id,
            type: 'oauth',
            provider: 'google',
            providerAccountId: googleSub,
          },
        });
      }

      if (!user.isActive) {
        return NextResponse.json(
          { success: false, error: 'Account is deactivated' },
          { status: 403 }
        );
      }
    } else {
      // Create new user (no password - OAuth only)
      user = await db.user.create({
        data: {
          email: googleEmail,
          name: googleName,
          image: googlePicture,
          password: null, // OAuth users have no password
          role: 'CLIENT',
        },
      });

      // Create Google account link
      await db.account.create({
        data: {
          userId: user.id,
          type: 'oauth',
          provider: 'google',
          providerAccountId: googleSub,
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
    console.error('Google auth error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
