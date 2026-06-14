import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// POST - Subscribe to newsletter
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, name, source } = body;

    // Validate email
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      );
    }

    const validSources = ['WEBSITE', 'CHECKOUT', 'SELLER'];
    const sourceValue = validSources.includes(source) ? source : 'WEBSITE';

    // Check if already subscribed
    const existing = await db.newsletterSubscriber.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (existing) {
      if (existing.isActive) {
        return NextResponse.json({
          success: true,
          message: 'Already subscribed',
          data: existing,
        });
      } else {
        // Reactivate inactive subscriber
        const reactivated = await db.newsletterSubscriber.update({
          where: { id: existing.id },
          data: {
            isActive: true,
            name: name?.trim() || existing.name,
            source: sourceValue,
          },
        });
        return NextResponse.json({
          success: true,
          message: 'Re-subscribed successfully',
          data: reactivated,
        });
      }
    }

    // Create new subscriber
    const subscriber = await db.newsletterSubscriber.create({
      data: {
        email: email.trim().toLowerCase(),
        name: name?.trim() || null,
        source: sourceValue,
        isActive: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Subscribed successfully',
        data: subscriber,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Newsletter subscribe error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET - List subscribers (admin/seller only)
export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user || (user.role !== 'ADMIN' && user.role !== 'SELLER')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { email: { contains: search } },
            { name: { contains: search } },
          ],
        }
      : {};

    const [subscribers, total] = await Promise.all([
      db.newsletterSubscriber.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.newsletterSubscriber.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: subscribers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Newsletter list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
