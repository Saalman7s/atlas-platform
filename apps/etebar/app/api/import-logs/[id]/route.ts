import { NextRequest, NextResponse } from 'next/server'
import { requireSession, jsonError } from '@/lib/api-helpers'
import { db } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const importLog = await db.importLog.findUnique({
    where: { id },
    include: {
      uploadedBy: {
        select: { name: true, email: true, phone: true },
      },
      organization: {
        select: { name: true, code: true },
      },
    },
  })

  if (!importLog) {
    return jsonError('لاگ یافت نشد', 404)
  }

  // چک دسترسی
  if (user.role !== 'SUPER_ADMIN' && importLog.organizationId !== user.organizationId) {
    return jsonError('دسترسی غیرمجاز', 403)
  }

  return NextResponse.json({
    success: true,
    data: importLog,
  })
}
