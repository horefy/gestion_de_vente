import { NextResponse } from 'next/server';

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID || null;
  return NextResponse.json({
    clientId,
    configured: !!clientId,
  });
}
