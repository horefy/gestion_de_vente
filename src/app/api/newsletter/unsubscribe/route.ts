import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST - Unsubscribe from newsletter
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    const subscriber = await db.newsletterSubscriber.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!subscriber) {
      return NextResponse.json(
        { success: false, error: 'Email not found' },
        { status: 404 }
      );
    }

    if (!subscriber.isActive) {
      return NextResponse.json({
        success: true,
        message: 'Already unsubscribed',
      });
    }

    await db.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: { isActive: false },
    });

    return NextResponse.json({
      success: true,
      message: 'Unsubscribed successfully',
    });
  } catch (error) {
    console.error('Newsletter unsubscribe error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
