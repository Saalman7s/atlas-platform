import { NextRequest, NextResponse } from 'next/server';
import { iranServerClient } from '@/lib/apis/iranserver';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/auth-options';

export const runtime = 'nodejs';

/**
 * GET /api/domains/whois?domain=example.ir
 * Get WHOIS information for a domain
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

    // Get WHOIS information
    const whoisInfo = await iranServerClient.getWHOIS(domain);

    return NextResponse.json(whoisInfo);
  } catch (error) {
    console.error('WHOIS lookup error:', error);
    return NextResponse.json(
      { error: 'Failed to get WHOIS information' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/domains/whois
 * Get WHOIS information (POST variant)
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

    if (!domain) {
      return NextResponse.json(
        { error: 'Domain parameter is required' },
        { status: 400 },
      );
    }

    // Get WHOIS information
    const whoisInfo = await iranServerClient.getWHOIS(domain);

    return NextResponse.json(whoisInfo);
  } catch (error) {
    console.error('WHOIS lookup error:', error);
    return NextResponse.json(
      { error: 'Failed to get WHOIS information' },
      { status: 500 },
    );
  }
}
