import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcryptjs';

// PUT /api/user/profile - Update the authenticated user's profile info
// Fields: name, email, phone, image
// Email changes require uniqueness check.
export async function PUT(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, email, phone, image } = body;

    // Build update data only for provided fields
    const updateData: {
      name?: string;
      email?: string;
      phone?: string | null;
      image?: string | null;
    } = {};

    if (typeof name === 'string') {
      const trimmed = name.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Name must be at least 2 characters' },
          { status: 400 }
        );
      }
      if (trimmed.length > 80) {
        return NextResponse.json(
          { success: false, error: 'Name must be at most 80 characters' },
          { status: 400 }
        );
      }
      updateData.name = trimmed;
    }

    if (typeof email === 'string') {
      const trimmed = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return NextResponse.json(
          { success: false, error: 'Invalid email format' },
          { status: 400 }
        );
      }
      // Check email uniqueness (exclude current user)
      const existing = await db.user.findUnique({ where: { email: trimmed } });
      if (existing && existing.id !== user.id) {
        return NextResponse.json(
          { success: false, error: 'This email is already used by another account' },
          { status: 409 }
        );
      }
      updateData.email = trimmed;
    }

    if (phone !== undefined) {
      if (phone !== null && typeof phone !== 'string') {
        return NextResponse.json(
          { success: false, error: 'Invalid phone number' },
          { status: 400 }
        );
      }
      updateData.phone = phone || null;
    }

    if (image !== undefined) {
      if (image !== null && typeof image !== 'string') {
        return NextResponse.json(
          { success: false, error: 'Invalid image value' },
          { status: 400 }
        );
      }
      updateData.image = image || null;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    const updated = await db.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
