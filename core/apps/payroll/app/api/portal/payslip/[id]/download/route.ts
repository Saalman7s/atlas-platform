import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'
import { readFile } from 'fs/promises'
import path from 'path'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getPersonnelSession(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const payslip = await prisma.payslip.findUnique({ where: { id } })
  if (!payslip) return NextResponse.json({ error: 'فیش یافت نشد' }, { status: 404 })

  if (payslip.personnelId !== session.personnelId) {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }

  try {
    const fileBuffer = await readFile(payslip.fileUrl)
    const ext = path.extname(payslip.fileUrl)
    const contentType = payslip.fileType === 'pdf' ? 'application/pdf' : 'image/jpeg'
    const fileName = `payslip_${payslip.year}_${payslip.month}${ext}`

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'خطا در دانلود فایل' }, { status: 500 })
  }
}
