import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });

    // Always return success to prevent email enumeration
    // But only create token if user exists
    if (!user || !user.password) {
      return NextResponse.json({
        success: true,
        message: 'If an account with this email exists, a reset token has been generated.',
      });
    }

    // Delete any existing tokens for this email
    await db.verificationToken.deleteMany({
      where: { identifier: email.trim().toLowerCase() },
    });

    // Generate reset token
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.verificationToken.create({
      data: {
        identifier: email.trim().toLowerCase(),
        token,
        expires,
      },
    });

    // In a real app, this would send an email with the reset link
    // For this implementation, we return the token directly
    return NextResponse.json({
      success: true,
      data: {
        token,
        message: 'Reset token generated. In production, this would be sent via email.',
      },
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
