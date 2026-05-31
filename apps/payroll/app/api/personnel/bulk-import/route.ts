import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import * as XLSX from 'xlsx'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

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

    const sheetName = workbook.SheetNames[0]
    if (!sheetName) {
      return NextResponse.json({ error: 'فایل Excel خالی است' }, { status: 400 })
    }

    const worksheet = workbook.Sheets[sheetName]
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

    if (jsonData.length < 2) {
      return NextResponse.json(
        { error: 'فایل باید حداقل یک ردیف داده داشته باشد' },
        { status: 400 }
      )
    }

    // Extract headers (first row)
    const headers = (jsonData[0] as any[]).map((h) => String(h || '').trim())

    // Extract sample data (first 5 rows)
    const sampleData = jsonData.slice(1, 6).map((row: any) => {
      const obj: any = {}
      headers.forEach((header, index) => {
        obj[header] = row[index] !== undefined ? row[index] : null
      })
      return obj
    })

    // Create import record with PENDING status
    const importRecord = await db.personnelImport.create({
      data: {
        contractId,
        fileName: file.name,
        fileSize: file.size,
        status: 'PENDING',
        uploadedById: session.user.id,
        summary: {
          totalRows: jsonData.length - 1, // Exclude header
          headers,
          sampleData,
        },
        report: jsonData as any, // Store all rows for later processing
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
