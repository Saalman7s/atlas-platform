import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import * as XLSX from 'xlsx'
// FORCE RECOMPILE v3

// Helper function to replace undefined with null recursively
function replaceUndefined(obj: any): any {
  if (obj === undefined) return null
  if (Array.isArray(obj)) {
    return obj.map(replaceUndefined)
  }
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, replaceUndefined(v)]))
  }
  return obj
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    // Find admin user as uploader
    const adminUser = await db.user.findFirst({
      where: { role: 'ADMIN' },
      select: { id: true }
    })

    if (!adminUser) {
      return NextResponse.json(
        { error: 'کاربر مدیر یافت نشد. لطفاً ابتدا یک کاربر مدیر ایجاد کنید.' },
        { status: 500 }
      )
    }

    const uploaderId = adminUser.id

    const formData = await req.formData()
    const file = formData.get('file') as File
    const contractId = formData.get('contractId') as string

    if (!file) {
      return NextResponse.json({ error: 'فایل ارسال نشده است' }, { status: 400 })
    }

    if (!contractId) {
      return NextResponse.json({ error: 'پیمان انتخاب نشده است' }, { status: 400 })
    }

    // Validate contract exists
    const contract = await db.payrollContract.findUnique({
      where: { id: contractId },
    })

    if (!contract) {
      return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
    }

    // Validate file type
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      return NextResponse.json(
        { error: 'فرمت فایل باید Excel باشد (.xlsx یا .xls)' },
        { status: 400 }
      )
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'حجم فایل نباید بیشتر از ۱۰ مگابایت باشد' },
        { status: 400 }
      )
    }

    // Read file buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Parse Excel to get headers and first few rows
    let workbook: XLSX.WorkBook
    try {
      workbook = XLSX.read(buffer, { type: 'buffer' })
    } catch (error: any) {
      return NextResponse.json(
        { error: `خطا در خواندن فایل Excel: ${error.message}` },
        { status: 400 }
      )
    }

    // Get available sheets
    const availableSheets = workbook.SheetNames
    if (availableSheets.length === 0) {
      return NextResponse.json({ error: 'فایل Excel خالی است' }, { status: 400 })
    }

    // Read first 10 rows from the first sheet to show preview
    const firstSheet = workbook.Sheets[availableSheets[0]]
    const previewData = XLSX.utils.sheet_to_json(firstSheet, { 
      header: 1, 
      defval: null,
      range: 0, // Start from first row
    })

    // Take first 10 rows for preview
    const first10Rows = (previewData as any[][]).slice(0, 10).map((row, index) => ({
      rowNumber: index + 1,
      cells: row.map((cell) => (cell !== null && cell !== undefined ? String(cell) : '')),
    }))

    // Store the entire workbook data as base64 for later processing
    const workbookBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const workbookBase64 = workbookBuffer.toString('base64')

    // Create import record with PENDING status
    const importRecord = await db.personnelImport.create({
      data: {
        contractId,
        fileName: file.name,
        fileSize: file.size,
        status: 'PENDING',
        uploadedById: uploaderId,
        availableSheets,
        summary: {
          availableSheets,
          previewRows: first10Rows,
          workbookData: workbookBase64, // Store for later processing
        },
        report: [], // Will be filled after processing
      },
      })

    return NextResponse.json({
      success: true,
      importId: importRecord.id,
      message: 'فایل با موفقیت آپلود شد',
    })
  } catch (error: any) {
    console.error('Bulk import error:', error)
    return NextResponse.json(
      { error: 'خطا در آپلود فایل' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const imports = await db.personnelImport.findMany({
      include: {
        contract: {
          select: { id: true, name: true, province: true, city: true },
        },
        uploadedBy: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { uploadedAt: 'desc' },
      take: 50,
    })

    return NextResponse.json({
      success: true,
      data: imports,
    })
  } catch (error: any) {
    console.error('Get imports error:', error)
    return NextResponse.json(
      { error: 'خطا در دریافت لیست' },
      { status: 500 }
    )
  }
}
