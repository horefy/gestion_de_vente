import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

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

    const address = await db.address.findUnique({ where: { id } });
    if (!address || address.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Address not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { label, firstName, lastName, phone, street, city, state, zipCode, country, isDefault } = body;

    // If setting as default, unset other defaults
    if (isDefault) {
      await db.address.updateMany({
        where: { userId: user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const updatedAddress = await db.address.update({
      where: { id },
      data: {
        label: label !== undefined ? label : address.label,
        firstName: firstName || address.firstName,
        lastName: lastName || address.lastName,
        phone: phone !== undefined ? phone : address.phone,
        street: street || address.street,
        city: city || address.city,
        state: state !== undefined ? state : address.state,
        zipCode: zipCode || address.zipCode,
        country: country || address.country,
        isDefault: isDefault !== undefined ? isDefault : address.isDefault,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedAddress,
    });
  } catch (error) {
    console.error('Address update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const address = await db.address.findUnique({ where: { id } });
    if (!address || address.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Address not found' },
        { status: 404 }
      );
    }

    await db.address.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: { message: 'Address deleted successfully' },
    });
  } catch (error) {
    console.error('Address delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
