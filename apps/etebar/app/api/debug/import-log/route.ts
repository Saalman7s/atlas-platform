import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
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
