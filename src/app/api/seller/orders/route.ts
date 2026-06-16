import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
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
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    // ============================================
    // SEARCH / FILTER PARAMS
    // ============================================
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const status = searchParams.get('status') || ''; // order status filter
    const itemStatus = searchParams.get('itemStatus') || ''; // item-level status
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const sort = searchParams.get('sort') || 'createdAt'; // createdAt | totalPrice | quantity
    const order = searchParams.get('order') || 'desc';

    // Get all order items for this seller (we filter in JS since join-based filtering
    // is awkward in Prisma for SQLite when conditions span parent/child tables).
    const orderItems = await db.orderItem.findMany({
      where: { sellerId: seller.id },
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
            payment: { select: { status: true, method: true } },
            items: { select: { id: true, productName: true, quantity: true, totalPrice: true } },
          },
        },
        product: { select: { id: true, name: true, slug: true, images: true } },
        variant: { select: { id: true, name: true, attributes: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Filter in JS
    let filtered = orderItems;

    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter((item) => {
        const u = item.order?.user;
        return (
          item.productName?.toLowerCase().includes(q) ||
          item.order?.orderNumber?.toLowerCase().includes(q) ||
          u?.name?.toLowerCase().includes(q) ||
          u?.email?.toLowerCase().includes(q) ||
          (u?.phone || '').toLowerCase().includes(q) ||
          (item.order?.shippingAddress || '').toLowerCase().includes(q)
        );
      });
    }

    if (status) {
      filtered = filtered.filter((item) => item.order?.status === status);
    }

    if (itemStatus) {
      filtered = filtered.filter((item) => item.status === itemStatus);
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      filtered = filtered.filter((item) => new Date(item.createdAt) >= from);
    }

    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter((item) => new Date(item.createdAt) <= end);
    }

    // Sort
    if (sort === 'totalPrice') {
      filtered = [...filtered].sort((a, b) =>
        order === 'asc' ? a.totalPrice - b.totalPrice : b.totalPrice - a.totalPrice
      );
    } else if (sort === 'quantity') {
      filtered = [...filtered].sort((a, b) =>
        order === 'asc' ? a.quantity - b.quantity : b.quantity - a.quantity
      );
    } else {
      // createdAt (default)
      filtered = [...filtered].sort((a, b) => {
        const aT = new Date(a.createdAt).getTime();
        const bT = new Date(b.createdAt).getTime();
        return order === 'asc' ? aT - bT : bT - aT;
      });
    }

    return NextResponse.json({
      success: true,
      data: filtered,
    });
  } catch (error) {
    console.error('Seller orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
