// src/app/api/sites/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';
import { systemLog } from '@/services/system-log';
import { getSiteDisplayName } from '@/lib/site-utils';

export const runtime = 'nodejs';

const UpdateSiteSchema = z.object({
  userId: z.string().cuid().optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DELETED']).optional(),
  domain: z.string().nullable().optional(),
  sslEnabled: z.boolean().optional(),
  litespeedCache: z.boolean().optional(),
  wpVersion: z.string().optional(),
});

// ─── GET /api/sites/[id] ──────────────────────────────────────────────────────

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

    const site = await prisma.site.findUnique({
      where: { id },
      // ← تبدیل از include به select برای کنترل دقیق فیلدها
      select: {
        id: true,
        userId: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,   // ← اضافه شد
        aaPanelSiteId: true,
        wpVersion: true,
        wpAdminUser: true,
        status: true,
        sslEnabled: true,
        sslExpiresAt: true,
        litespeedCache: true,
        diskUsage: true,
        monthlyVisits: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        server: {
          select: { id: true, name: true, host: true },
        },
        backups: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            type: true,
            size: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    if (!site) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    if (!auth.isAdmin && site.userId !== auth.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ success: true, site });
  } catch (error) {
    console.error('Get site error:', error);
    return NextResponse.json({ error: 'Failed to fetch site' }, { status: 500 });
  }
}

// ─── PATCH /api/sites/[id] ────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const existing = await prisma.site.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,   // ← اضافه شد برای getSiteDisplayName
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    if (!auth.isAdmin && existing.userId !== auth.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
    }

    const parseResult = UpdateSiteSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message ?? 'ورودی نامعتبر' },
        { status: 400 },
      );
    }

    const updateData = parseResult.data;

    if (updateData.userId !== undefined && !auth.isAdmin) {
      return NextResponse.json(
        { error: 'فقط ادمین می‌تواند سایت را به کاربر دیگری اختصاص دهد' },
        { status: 403 },
      );
    }

    if (updateData.userId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: updateData.userId },
        select: { id: true, isActive: true },
      });

      if (!targetUser || !targetUser.isActive) {
        return NextResponse.json(
          { error: 'کاربر مورد نظر یافت نشد یا غیرفعال است' },
          { status: 404 },
        );
      }
    }

    const updatedSite = await prisma.site.update({
      where: { id },
      data: {
        ...(updateData.userId     !== undefined && { userId:        updateData.userId }),
        ...(updateData.status     !== undefined && { status:        updateData.status }),
        ...(updateData.domain     !== undefined && { domain:        updateData.domain }),
        ...(updateData.sslEnabled !== undefined && { sslEnabled:    updateData.sslEnabled }),
        ...(updateData.litespeedCache !== undefined && { litespeedCache: updateData.litespeedCache }),
        ...(updateData.wpVersion  !== undefined && { wpVersion:     updateData.wpVersion }),
      },
      select: {
        id: true,
        userId: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,   // ← اضافه شد
        status: true,
        sslEnabled: true,
        litespeedCache: true,
        wpVersion: true,
        updatedAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // ← استفاده از getSiteDisplayName در لاگ
    await systemLog({
      userId: auth.id,
      action: updateData.userId ? 'SITE_ASSIGNED' : 'SITE_UPDATED',
      entity: 'Site',
      entityId: id,
      details: {
        changes: updateData,
        previousOwner: existing.userId,
        site: getSiteDisplayName(existing),   // ← aatilis.local نه aatilis-local
      },
    });

    return NextResponse.json({
      success: true,
      site: updatedSite,
      message: updateData.userId
        ? 'سایت با موفقیت به کاربر اختصاص داده شد'
        : 'سایت با موفقیت به‌روزرسانی شد',
    });
  } catch (error) {
    console.error('Update site error:', error);
    return NextResponse.json({ error: 'خطا در بروزرسانی سایت' }, { status: 500 });
  }
}

// ─── DELETE /api/sites/[id] ───────────────────────────────────────────────────

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!auth.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await context.params;

    const existing = await prisma.site.findUnique({
      where: { id },
      select: {
        id: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,   // ← اضافه شد
        status: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    await prisma.site.update({
      where: { id },
      data: { status: 'DELETED' },
    });

    // ← استفاده از getSiteDisplayName در لاگ
    await systemLog({
      userId: auth.id,
      action: 'SITE_DELETED',
      entity: 'Site',
      entityId: id,
      details: {
        site: getSiteDisplayName(existing),   // ← aatilis.local نه aatilis-local
      },
    });

    return NextResponse.json({ success: true, message: 'سایت حذف شد' });
  } catch (error) {
    console.error('Delete site error:', error);
    return NextResponse.json({ error: 'خطا در حذف سایت' }, { status: 500 });
  }
}
