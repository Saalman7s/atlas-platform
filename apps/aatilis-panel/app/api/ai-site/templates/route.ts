// src/app/api/ai-site/templates/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';
import { isAiSiteBuilderEnabled } from '@/lib/ai-site-flag';

export const runtime = 'nodejs';

/**
 * GET /api/ai-site/templates — پله ۱: کتابخانهٔ قالب (فقط خواندنی، برای UI
 * انتخاب قالب). docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9.
 */
export async function GET(request: NextRequest) {
  if (!isAiSiteBuilderEnabled()) {
    return NextResponse.json({ error: 'AI site builder is disabled' }, { status: 404 });
  }

  const auth = await resolveAuthContext(request);
  if (!auth?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const templates = await prisma.siteTemplate.findMany({
    where: { isActive: true },
    select: {
      id: true,
      slug: true,
      name: true,
      businessTypes: true,
      themeSlug: true,
      requiredPlugins: true,
      previewUrl: true,
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ success: true, templates });
}
