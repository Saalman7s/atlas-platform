import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

const DOMAIN_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z]{2,})+$/;

/**
 * POST /api/domains/register
 * Register a domain via IranServer API (if key set) and create DB record.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const domain: string = String(body.domain ?? '').toLowerCase().trim();
    const years: number = Number(body.years ?? 1);

    if (!domain) {
      return NextResponse.json({ error: 'Invalid domain parameter' }, { status: 400 });
    }
    if (!DOMAIN_REGEX.test(domain)) {
      return NextResponse.json({ error: 'فرمت دامنه معتبر نیست' }, { status: 400 });
    }
    if (years < 1 || years > 10) {
      return NextResponse.json({ error: 'Years must be between 1 and 10' }, { status: 400 });
    }

    const existingDomain = await prisma.domain.findUnique({ where: { domain } });
    if (existingDomain) {
      return NextResponse.json({ error: 'این دامنه قبلاً ثبت شده است' }, { status: 409 });
    }

    // Call IranServer API (real or mock)
    const { iranServerClient } = await import('@/lib/apis/iranserver');
    const result = await iranServerClient.registerDomain(domain, years);

    // Only hard-fail when real API key is set and registration explicitly failed
    if (!result.success && process.env.IRANSERVER_API_KEY) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    // Store trackId as iranServerOrderId (convert number→string for schema)
    const trackIdStr = result.trackId != null ? String(result.trackId) : null;

    const newDomain = await prisma.domain.create({
      data: {
        userId: session.user.id,
        domain,
        registrar: process.env.IRANSERVER_API_KEY ? 'IRANSERVER' : 'MANUAL',
        status: 'PENDING',
        iranServerOrderId: trackIdStr,
        autoRenew: false,
        expiresAt: new Date(Date.now() + years * 365 * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({
      success: true,
      domain: newDomain,
      trackId: result.trackId,
      message: 'دامنه با موفقیت ثبت شد',
    });
  } catch (error) {
    console.error('Domain registration error:', error);
    return NextResponse.json({ error: 'خطا در ثبت دامنه' }, { status: 500 });
  }
}
