import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

// POST /api/upload - Upload a file (image) to the local filesystem
// Accepts multipart/form-data with a "file" field
// Optional: ?type=avatar|product|shop (defaults to product)
// Returns: { success: true, data: { url, filename, size } }
export async function POST(request: Request) {
  try {
    // Auth check - any logged-in user can upload
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Determine upload subfolder from query (?type=avatar|product|shop)
    const { searchParams } = new URL(request.url);
    const type = (searchParams.get('type') || 'product').toLowerCase();
    const allowedTypes = ['product', 'avatar', 'shop', 'banner'];
    const subFolder = allowedTypes.includes(type) ? type : 'product';

    // Validate file type - only images allowed
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/bmp',
      'image/svg+xml',
    ];
    if (!allowedMimeTypes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid file type: ${file.type}. Allowed: JPG, PNG, WebP, GIF, BMP, SVG`,
        },
        { status: 400 }
      );
    }

    // Validate file size - max 5MB
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Max: 5MB`,
        },
        { status: 400 }
      );
    }

    // Generate a unique filename: <uuid>-<originalname>.<ext>
    const ext = path.extname(file.name || `image.${file.type.split('/')[1]}`).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.svg'].includes(ext) ? ext : '.jpg';
    const filename = `${randomUUID()}${safeExt}`;

    // Resolve target directory under public/uploads/<subFolder>
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', subFolder);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(filePath, buffer);

    // Public URL path (relative to the site root)
    const url = `/uploads/${subFolder}/${filename}`;

    return NextResponse.json({
      success: true,
      data: {
        url,
        filename,
        originalName: file.name,
        size: file.size,
        mimeType: file.type,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Upload failed: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}
