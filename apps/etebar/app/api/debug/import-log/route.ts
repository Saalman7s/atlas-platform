import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { IMPORT_LOG_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
  // کارت ETB-M5 — endpoint دیباگ بدون چک نقش *و* بدون فیلتر سازمان بود (آخرین import-log هر
  // سازمانی، با نام/ایمیل بارگذارکننده، برای هر کاربر واردشده قابل دیدن بود)
  if (!IMPORT_LOG_ROLES.includes(session.user.role as AtlasRole)) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const lastLog = await db.importLog.findFirst({
    orderBy: { uploadedAt: 'desc' },
    include: {
      uploadedBy: { select: { name: true, email: true } },
    },
  })

  if (!lastLog) {
    return NextResponse.json({ error: 'گزارش وارد کردن یافت نشد' }, { status: 404 })
  }

  return NextResponse.json({
    id: lastLog.id,
    fileName: lastLog.fileName,
    type: lastLog.type,
    status: lastLog.status,
    totalRows: lastLog.totalRows,
    successCount: lastLog.successCount,
    failureCount: lastLog.failureCount,
    uploadedBy: lastLog.uploadedBy?.name,
    summary: lastLog.summary,
    errors: lastLog.errors ? (Array.isArray(lastLog.errors) ? lastLog.errors.slice(0, 3) : []) : [],
  })
}
