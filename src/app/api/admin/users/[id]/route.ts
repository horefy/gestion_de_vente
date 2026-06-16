import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// PATCH /api/admin/users/[id] - Update a user (admin only)
// Body: { isActive?: boolean, role?: string, name?: string, email?: string, phone?: string }
// Used to activate/deactivate or change role of a user.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminUser = await getAuthUserFromRequest(request);
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (adminUser.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // Prevent admin from deactivating/deleting themselves
    if (id === adminUser.id) {
      const forbiddenFields = ['isActive', 'role'];
      const triesForbidden = forbiddenFields.some((f) => f in body);
      if (triesForbidden) {
        return NextResponse.json(
          { success: false, error: 'You cannot change your own active status or role' },
          { status: 400 }
        );
      }
    }

    const updateData: {
      isActive?: boolean;
      role?: string;
      name?: string;
      email?: string;
      phone?: string | null;
    } = {};

    if (typeof body.isActive === 'boolean') {
      updateData.isActive = body.isActive;
    }

    if (typeof body.role === 'string') {
      const validRoles = ['CLIENT', 'SELLER', 'ADMIN'];
      if (!validRoles.includes(body.role)) {
        return NextResponse.json(
          { success: false, error: 'Invalid role' },
          { status: 400 }
        );
      }
      updateData.role = body.role;
    }

    if (typeof body.name === 'string') {
      const trimmed = body.name.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Name must be at least 2 characters' },
          { status: 400 }
        );
      }
      updateData.name = trimmed;
    }

    if (typeof body.email === 'string') {
      const trimmed = body.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return NextResponse.json(
          { success: false, error: 'Invalid email format' },
          { status: 400 }
        );
      }
      const existing = await db.user.findUnique({ where: { email: trimmed } });
      if (existing && existing.id !== id) {
        return NextResponse.json(
          { success: false, error: 'Email already in use' },
          { status: 409 }
        );
      }
      updateData.email = trimmed;
    }

    if (body.phone !== undefined) {
      updateData.phone = body.phone || null;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    const updated = await db.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true, reviews: true } },
      },
    });

    // If deactivating, kill all their sessions
    if (updateData.isActive === false) {
      await db.session.deleteMany({ where: { userId: id } });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Admin user PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/users/[id] - Delete a user (admin only)
// Cascades: their sessions, accounts, addresses, reviews, etc. are deleted via DB cascade.
// Prevents self-deletion.
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminUser = await getAuthUserFromRequest(request);
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (adminUser.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Prevent self-deletion
    if (id === adminUser.id) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete your own account' },
        { status: 400 }
      );
    }

    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Delete the user (cascades handle related rows)
    await db.user.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: { message: `User ${target.email} deleted` },
    });
  } catch (error) {
    console.error('Admin user DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
