import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN']

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession()
  if (user && (await isCreditLocked(user))) return creditModuleDisabledResponse()
  if (!user || !FULL_ACCESS_ROLES.includes(user.role)) {
    return jsonError('دسترسی غیرمجاز', 403)
  }
  
  const { id } = await params
  const organizationId = getOrgFilter(user)
  
  const importRecord = await db.creditImport.findFirst({
    where: {
      id,
      ...(organizationId ? { organizationId } : {}),
    },
    include: {
      uploadedBy: {
        select: { id: true, name: true, email: true },
      },
    },
  })
  
  if (!importRecord) {
    return jsonError('رکورد یافت نشد', 404)
  }
  
  return NextResponse.json({
    success: true,
    data: importRecord,
  })
}
