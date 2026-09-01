// src/app/api/sites/[id]/custom-domain/route.ts
//
// Custom-domain connection for a WordPress site: register the customer's own
// domain with ArvanCloud's CDN, show them the DNS values to set, and (once
// their DNS verifies) auto-configure origin/DDoS/cache/SSL and bind the
// aaPanel vhost — see lib/domain-connect.ts for the state machine.

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';
import { startDomainConnection, pollDomainConnection, DomainConnectError } from '@/lib/domain-connect';

export const runtime = 'nodejs';

const DOMAIN_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z]{2,})+$/;

const StartSchema = z.object({
  domain: z.string().min(3),
});

// ─── GET — current connection status (also advances the state machine one step) ──

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await context.params;

    const site = await prisma.site.findFirst({
      where: { id, userId: auth.isAdmin ? undefined : auth.id },
    });
    if (!site) {
      return NextResponse.json({ error: 'سایت یافت نشد' }, { status: 404 });
    }

    let domain = await prisma.domain.findFirst({
      where: { siteId: id },
      orderBy: { createdAt: 'desc' },
    });
    if (!domain) {
      return NextResponse.json({ connection: null });
    }

    // Poll ArvanCloud for progress on every status check while the
    // connection is still in flight (cheap: single API call per step).
    if (domain.cdnStatus !== 'LIVE' && domain.cdnStatus !== 'FAILED') {
      domain = await pollDomainConnection(domain);
    }

    return NextResponse.json({ connection: domain });
  } catch (error) {
    console.error('Custom domain status error:', error);
    return NextResponse.json({ error: 'خطا در دریافت وضعیت اتصال دامنه' }, { status: 500 });
  }
}

// ─── POST — start connecting a new custom domain to this site ─────────────

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await context.params;

    const site = await prisma.site.findFirst({
      where: { id, userId: auth.isAdmin ? undefined : auth.id },
    });
    if (!site) {
      return NextResponse.json({ error: 'سایت یافت نشد' }, { status: 404 });
    }

    const body = await request.json();
    const parsed = StartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'دامنه نامعتبر است' }, { status: 400 });
    }
    const domain = parsed.data.domain.toLowerCase().trim();
    if (!DOMAIN_REGEX.test(domain)) {
      return NextResponse.json({ error: 'فرمت دامنه معتبر نیست' }, { status: 400 });
    }

    const existing = await prisma.domain.findUnique({ where: { domain } });
    if (existing && existing.siteId !== id) {
      return NextResponse.json({ error: 'این دامنه قبلاً به سایت دیگری متصل شده است' }, { status: 409 });
    }

    const result = await startDomainConnection(site.userId, domain, id);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof DomainConnectError ? error.message : 'خطا در شروع اتصال دامنه';
    console.error('Custom domain start error:', error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
