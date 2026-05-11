import { NextRequest, NextResponse } from 'next/server';
import { iranServerClient } from '@/lib/apis/iranserver';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';

export const runtime = 'nodejs';

/**
 * POST /api/domains/check
 * Check domain availability
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const { domain } = await request.json();

    // Validate domain
    if (!domain || typeof domain !== 'string') {
      return NextResponse.json(
        { error: 'Invalid domain parameter' },
        { status: 400 },
      );
    }

    // Check availability
    const result = await iranServerClient.checkAvailability(domain);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Domain check error:', error);
    return NextResponse.json(
      { error: 'Failed to check domain availability' },
      { status: 500 },
    );
  }
}

/**
 * GET /api/domains/check?domain=example.ir
 * Alternative GET endpoint
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');

    if (!domain) {
      return NextResponse.json(
        { error: 'Domain parameter is required' },
        { status: 400 },
      );
    }

    // Check availability
    const result = await iranServerClient.checkAvailability(domain);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Domain check error:', error);
    return NextResponse.json(
      { error: 'Failed to check domain availability' },
      { status: 500 },
    );
  }
}
