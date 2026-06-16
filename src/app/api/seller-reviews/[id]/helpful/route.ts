import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// PUT /api/seller-reviews/[id]/helpful - Vote helpful on a seller review
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Find the review
    const review = await db.sellerReview.findUnique({
      where: { id },
    });

    if (!review) {
      return NextResponse.json(
        { success: false, error: 'Seller review not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { vote } = body;

    if (!vote || !['yes', 'no'].includes(vote)) {
      return NextResponse.json(
        { success: false, error: 'Vote must be either "yes" or "no"' },
        { status: 400 }
      );
    }

    // Increment the appropriate counter
    const updatedReview = await db.sellerReview.update({
      where: { id },
      data: vote === 'yes'
        ? { helpfulYes: { increment: 1 } }
        : { helpfulNo: { increment: 1 } },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedReview,
    });
  } catch (error) {
    console.error('Seller review helpful vote error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
