import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { readFile } from 'fs/promises'
import path from 'path'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  const payrollItem = await prisma.payrollItem.findUnique({
    where: { id },
    select: { 
      imageUrl: true,
      filePath: true,
    },
  })

  if (!payrollItem || !payrollItem.imageUrl) {
    return NextResponse.json({ error: 'تصویر یافت نشد' }, { status: 404 })
  }

  try {
    // استفاده از filePath اگر موجود باشه، وگرنه imageUrl
    const filePath = (payrollItem as any).filePath || payrollItem.imageUrl
    
    const fileBuffer = await readFile(filePath)
    const ext = path.extname(filePath).toLowerCase()
    
    let contentType = 'image/jpeg'
    if (ext === '.png') contentType = 'image/png'
    else if (ext === '.pdf') contentType = 'application/pdf'

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('Error reading payroll item image:', error)
    return NextResponse.json({ 
      error: 'خطا در بارگذاری تصویر',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
