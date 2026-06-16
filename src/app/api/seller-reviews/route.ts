import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/seller-reviews - Get reviews for a seller (public)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sellerId = searchParams.get('sellerId');

    if (!sellerId) {
      return NextResponse.json(
        { success: false, error: 'Seller ID is required' },
        { status: 400 }
      );
    }

    // Verify seller exists
    const seller = await db.seller.findUnique({ where: { id: sellerId } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    const reviews = await db.sellerReview.findMany({
      where: { sellerId },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate stats
    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
      : 0;

    const distribution = {
      5: reviews.filter(r => r.rating === 5).length,
      4: reviews.filter(r => r.rating === 4).length,
      3: reviews.filter(r => r.rating === 3).length,
      2: reviews.filter(r => r.rating === 2).length,
      1: reviews.filter(r => r.rating === 1).length,
    };

    return NextResponse.json({
      success: true,
      data: {
        reviews,
        stats: {
          averageRating,
          total: totalReviews,
          distribution,
        },
      },
    });
  } catch (error) {
    console.error('Seller reviews list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/seller-reviews - Create a review for a seller (CLIENT only)
export async function POST(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (user.role !== 'CLIENT') {
      return NextResponse.json(
        { success: false, error: 'Only clients can review sellers' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { sellerId, rating, title, comment } = body;

    // Validate required fields
    if (!sellerId) {
      return NextResponse.json(
        { success: false, error: 'Seller ID is required' },
        { status: 400 }
      );
    }

    if (!rating) {
      return NextResponse.json(
        { success: false, error: 'Rating is required' },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      return NextResponse.json(
        { success: false, error: 'Rating must be an integer between 1 and 5' },
        { status: 400 }
      );
    }

    // Verify seller exists
    const seller = await db.seller.findUnique({ where: { id: sellerId } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    // Check if user already reviewed this seller
    const existingReview = await db.sellerReview.findUnique({
      where: { sellerId_userId: { sellerId, userId: user.id } },
    });

    if (existingReview) {
      return NextResponse.json(
        { success: false, error: 'You have already reviewed this seller' },
        { status: 400 }
      );
    }

    // Create the review
    const review = await db.sellerReview.create({
      data: {
        sellerId,
        userId: user.id,
        rating,
        title: title || null,
        comment: comment || null,
      },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    });

    // Update the seller's rating to the average of all reviews
    const allReviews = await db.sellerReview.findMany({
      where: { sellerId },
      select: { rating: true },
    });

    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await db.seller.update({
      where: { id: sellerId },
      data: {
        rating: Math.round(avgRating * 10) / 10,
      },
    });

    return NextResponse.json({
      success: true,
      data: review,
    }, { status: 201 });
  } catch (error) {
    console.error('Seller review create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
