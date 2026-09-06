// src/app/api/ai-site/builds/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';
import { isAiSiteBuilderEnabled } from '@/lib/ai-site-flag';
import { getWpCliRunner, getSitePath } from '@/lib/wp-cli';
import {
  applyTemplate,
  buildSite,
  stagedZipAssetSource,
  arkaSpec,
  arkaCorporateManifest,
  ARKA_PAGE_TEMPLATES,
  ARKA_SITE_TEMPLATES,
} from '@aatilis/ai-site';

export const runtime = 'nodejs';

const CreateBuildSchema = z.object({
  siteId: z.string().min(1),
  templateId: z.string().min(1),
});

/**
 * پله ۲ — applier زنده (docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9).
 *
 * فاز ۳ (brief کسب‌وکار → SiteSpec با AI) هنوز ساخته نشده؛ تا آن‌موقع تنها
 * قالب موجود (`arka-corporate`) با `SiteSpec` ثابتِ خودش (`arkaSpec`) اجرا
 * می‌شود — همان چیزی که آزمون طلایی فاز ۱ رویش سبز است. نگاشت
 * templateSlug -> {spec, pageTemplates, siteTemplates} وقتی قالب دوم اضافه
 * شد باید عمومی شود؛ فعلاً برای یک قالب hardcode عمدی است.
 */
function loadTemplateAssets(templateSlug: string) {
  if (templateSlug !== arkaCorporateManifest.slug) return null;
  return { manifest: arkaCorporateManifest, spec: arkaSpec, pageTemplates: ARKA_PAGE_TEMPLATES, siteTemplates: ARKA_SITE_TEMPLATES };
}

export async function GET(request: NextRequest) {
  if (!isAiSiteBuilderEnabled()) {
    return NextResponse.json({ error: 'AI site builder is disabled' }, { status: 404 });
  }
  const auth = await resolveAuthContext(request);
  if (!auth?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const siteId = request.nextUrl.searchParams.get('siteId');
  if (!siteId) {
    return NextResponse.json({ error: 'siteId is required' }, { status: 400 });
  }

  const site = await prisma.site.findUnique({ where: { id: siteId }, select: { userId: true } });
  if (!site || (!auth.isAdmin && site.userId !== auth.id)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const builds = await prisma.siteBuild.findMany({
    where: { siteId },
    select: { id: true, templateId: true, status: true, appliedSteps: true, error: true, createdAt: true, updatedAt: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, builds });
}

export async function POST(request: NextRequest) {
  if (!isAiSiteBuilderEnabled()) {
    return NextResponse.json({ error: 'AI site builder is disabled' }, { status: 404 });
  }

  const auth = await resolveAuthContext(request);
  if (!auth?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = CreateBuildSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }
  const { siteId, templateId } = parsed.data;

  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site || (!auth.isAdmin && site.userId !== auth.id)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const template = await prisma.siteTemplate.findUnique({ where: { id: templateId } });
  if (!template || !template.isActive) {
    return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  }

  const assets = loadTemplateAssets(template.slug);
  if (!assets) {
    return NextResponse.json(
      { error: `Template "${template.slug}" has no wired SiteSpec yet (phase 3 not built)` },
      { status: 501 },
    );
  }

  const build = await prisma.siteBuild.create({
    data: {
      siteId,
      templateId,
      spec: assets.spec,
      status: 'RUNNING',
      appliedSteps: [],
    },
  });

  // ── اجرای واقعی روی سایت، fire-and-forget — همان الگوی POST /api/sites ──
  // (SSH + نصب قالب/افزونه‌ها می‌تواند چند دقیقه طول بکشد؛ منتظر ماندن اینجا
  // یعنی ریسک gateway timeout مثل همان مشکلی که site-provision.ts حلش کرد).
  void (async () => {
    try {
      const applied = applyTemplate(assets.pageTemplates, assets.siteTemplates, assets.spec);
      const runner = getWpCliRunner(getSitePath(site.aaPanelSiteName));
      const result = await buildSite(runner, assets.manifest, applied, assets.spec, {
        commercialAssetSource: stagedZipAssetSource(),
      });
      await prisma.siteBuild.update({
        where: { id: build.id },
        data: {
          status: result.ok ? 'SUCCEEDED' : 'FAILED',
          appliedSteps: JSON.parse(JSON.stringify(result.steps)),
          error: result.ok ? null : (result.steps.find((s) => s.status === 'failed')?.detail ?? 'build failed'),
        },
      });
    } catch (err) {
      await prisma.siteBuild.update({
        where: { id: build.id },
        data: { status: 'FAILED', error: err instanceof Error ? err.message : String(err) },
      });
    }
  })();

  return NextResponse.json({ success: true, build }, { status: 202 });
}
