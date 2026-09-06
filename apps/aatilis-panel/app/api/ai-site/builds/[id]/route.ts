// src/app/api/ai-site/builds/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';
import { isAiSiteBuilderEnabled } from '@/lib/ai-site-flag';

export const runtime = 'nodejs';

/** GET /api/ai-site/builds/[id] — برای polling وضعیت از UI (نمایش appliedSteps زنده). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAiSiteBuilderEnabled()) {
    return NextResponse.json({ error: 'AI site builder is disabled' }, { status: 404 });
  }
  const auth = await resolveAuthContext(request);
  if (!auth?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const build = await prisma.siteBuild.findUnique({
    where: { id },
    include: { site: { select: { userId: true } }, template: { select: { slug: true, name: true } } },
  });
  if (!build || (!auth.isAdmin && build.site.userId !== auth.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, build });
}
