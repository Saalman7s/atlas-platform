import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession();
  if (!user) return jsonError('دسترسی غیرمجاز', 401);
  
  const organizationId = getOrgFilter(user);
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get('limit') ?? '50', 10);

  const personnel = await db.personnel.findFirst({
    where: { id, organizationId: organizationId ?? undefined, deletedAt: null },
  });
  if (!personnel) return jsonError('پرسنل یافت نشد', 404);

  const logs = await db.activityLog.findMany({
    where: { 
      OR: [
        { entity: 'PERSONNEL', entityId: id },
        { userId: personnel.userId ?? undefined },
      ]
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return NextResponse.json({ success: true, data: logs });
}
