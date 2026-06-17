import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { notifyAdmins } from '@/lib/notifications';

// GET /api/promotions - List promotions
// - Authenticated seller: returns their own promotions
// - Admin: returns all promotions
// - Public (no auth): returns active promotions only
export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const scope = url.searchParams.get('scope');
    const isActive = url.searchParams.get('isActive');

    const skip = (page - 1) * limit;

    if (!user) {
      // Public: only active promotions that are currently running
      const now = new Date();
      const where: any = {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
      };
      if (scope) where.scope = scope;

      const [promotions, total] = await Promise.all([
        db.promotion.findMany({
          where,
          include: {
            seller: { select: { id: true, shopName: true, shopSlug: true } },
            category: { select: { id: true, name: true, slug: true } },
            products: { select: { id: true, name: true, slug: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.promotion.count({ where }),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          promotions,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    }

    // Admin: sees all promotions
    if (user.role === 'ADMIN') {
      const where: any = {};
      if (scope) where.scope = scope;
      if (isActive !== null && isActive !== undefined) where.isActive = isActive === 'true';

      const [promotions, total] = await Promise.all([
        db.promotion.findMany({
          where,
          include: {
            seller: { select: { id: true, shopName: true, shopSlug: true } },
            category: { select: { id: true, name: true, slug: true } },
            products: { select: { id: true, name: true, slug: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.promotion.count({ where }),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          promotions,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    }

    // Seller: sees only their own promotions
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller) {
        return NextResponse.json(
          { success: false, error: 'Seller profile not found' },
          { status: 404 }
        );
      }

      const where: any = { sellerId: seller.id };
      if (scope) where.scope = scope;
      if (isActive !== null && isActive !== undefined) where.isActive = isActive === 'true';

      const [promotions, total] = await Promise.all([
        db.promotion.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            products: { select: { id: true, name: true, slug: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        db.promotion.count({ where }),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          promotions,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    }

    // Regular client: same as public
    const now = new Date();
    const where: any = {
      isActive: true,
      startDate: { lte: now },
      endDate: { gte: now },
    };
    if (scope) where.scope = scope;

    const [promotions, total] = await Promise.all([
      db.promotion.findMany({
        where,
        include: {
          seller: { select: { id: true, shopName: true, shopSlug: true } },
          category: { select: { id: true, name: true, slug: true } },
          products: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.promotion.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        promotions,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Promotions list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/promotions - Create a promotion
// Requires seller or admin auth
export async function POST(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Seller or Admin role required' },
        { status: 403 }
      );
    }

    let sellerId: string | null = null;

    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || !seller.isApproved) {
        return NextResponse.json(
          { success: false, error: 'Seller profile not found or not approved' },
          { status: 403 }
        );
      }
      sellerId = seller.id;
    }

    const body = await request.json();
    const {
      name,
      description,
      type,
      value,
      minPurchase,
      maxDiscount,
      startDate,
      endDate,
      scope,
      categoryId,
      productIds,
      isActive,
      isFlashDeal,
    } = body;

    // Validate required fields
    if (!name || !type || value === undefined || !startDate || !endDate || !scope) {
      return NextResponse.json(
        { success: false, error: 'Name, type, value, startDate, endDate, and scope are required' },
        { status: 400 }
      );
    }

    // Validate type
    const validTypes = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, error: `Type must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate scope
    const validScopes = ['GLOBAL', 'CATEGORY', 'PRODUCT', 'SELLER'];
    if (!validScopes.includes(scope)) {
      return NextResponse.json(
        { success: false, error: `Scope must be one of: ${validScopes.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json(
        { success: false, error: 'Invalid start or end date' },
        { status: 400 }
      );
    }
    if (end <= start) {
      return NextResponse.json(
        { success: false, error: 'End date must be after start date' },
        { status: 400 }
      );
    }

    // Validate value
    if (type === 'PERCENTAGE' && (value < 0 || value > 100)) {
      return NextResponse.json(
        { success: false, error: 'Percentage value must be between 0 and 100' },
        { status: 400 }
      );
    }
    if (value < 0) {
      return NextResponse.json(
        { success: false, error: 'Value must be non-negative' },
        { status: 400 }
      );
    }

    // Validate scope-specific requirements
    if (scope === 'CATEGORY' && !categoryId) {
      return NextResponse.json(
        { success: false, error: 'categoryId is required when scope is CATEGORY' },
        { status: 400 }
      );
    }
    if (scope === 'PRODUCT' && (!productIds || productIds.length === 0)) {
      return NextResponse.json(
        { success: false, error: 'productIds is required when scope is PRODUCT' },
        { status: 400 }
      );
    }

    // Validate categoryId exists if provided
    if (categoryId) {
      const category = await db.category.findUnique({ where: { id: categoryId } });
      if (!category) {
        return NextResponse.json(
          { success: false, error: 'Category not found' },
          { status: 404 }
        );
      }
    }

    // Validate productIds exist if provided
    if (productIds && productIds.length > 0) {
      const products = await db.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true },
      });
      if (products.length !== productIds.length) {
        return NextResponse.json(
          { success: false, error: 'One or more products not found' },
          { status: 404 }
        );
      }
    }

    // Build create data
    const createData: any = {
      name,
      description: description || null,
      type,
      value: parseFloat(value),
      minPurchase: minPurchase ? parseFloat(minPurchase) : 0,
      maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
      startDate: start,
      endDate: end,
      scope,
      isActive: isActive !== undefined ? isActive : true,
      isFlashDeal: isFlashDeal === true,
      sellerId: sellerId,
      categoryId: categoryId || null,
    };

    // Connect products if provided
    if (productIds && productIds.length > 0) {
      createData.products = {
        connect: productIds.map((id: string) => ({ id })),
      };
    }

    const promotion = await db.promotion.create({
      data: createData,
      include: {
        seller: { select: { id: true, shopName: true, shopSlug: true } },
        category: { select: { id: true, name: true, slug: true } },
        products: { select: { id: true, name: true, slug: true } },
      },
    });

    // Notify admins about new promotion
    await notifyAdmins({
      title: 'Nouvelle promotion créée',
      message: `La promotion "${name}" a été créée par un vendeur.`,
      type: 'PROMO',
      link: `/admin/promotions`,
    });

    return NextResponse.json({
      success: true,
      data: promotion,
    }, { status: 201 });
  } catch (error) {
    console.error('Promotion create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
