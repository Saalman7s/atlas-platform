import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers';
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles';
import type { AtlasRole } from '@atlas/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession();
  if (!user) return jsonError('دسترسی غیرمجاز', 401);
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403);
  
  const organizationId = getOrgFilter(user);
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get('limit') ?? '10', 10);

  const personnel = await db.personnel.findFirst({
    where: { id, organizationId: organizationId ?? undefined, deletedAt: null },
  });
  if (!personnel) return jsonError('پرسنل یافت نشد', 404);

  const introductions = await db.introduction.findMany({
    where: { personnelId: id },
    include: { supplier: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return NextResponse.json({ success: true, data: introductions });
}
