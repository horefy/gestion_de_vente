import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Try to find by ID first, then by slug
    let category = await db.category.findUnique({
      where: { id },
      include: {
        children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        subCategories: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        products: {
          where: { isActive: true },
          include: {
            seller: { select: { id: true, shopName: true, shopLogo: true } },
            variants: { where: { isActive: true } },
            reviews: { select: { rating: true } },
          },
          take: 20,
        },
      },
    });

    // If not found by ID, try by slug
    if (!category) {
      category = await db.category.findFirst({
        where: { slug: id, isActive: true },
        include: {
          children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          subCategories: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          products: {
            where: { isActive: true },
            include: {
              seller: { select: { id: true, shopName: true, shopLogo: true } },
              variants: { where: { isActive: true } },
              reviews: { select: { rating: true } },
            },
            take: 20,
          },
        },
      });
    }

    if (!category) {
      return NextResponse.json(
        { success: false, error: 'Category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: category,
    });
  } catch (error) {
    console.error('Category detail error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
