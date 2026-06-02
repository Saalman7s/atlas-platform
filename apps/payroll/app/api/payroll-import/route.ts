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
    const month = parseInt(formData.get('month') as string)
    const year = parseInt(formData.get('year') as string)

    if (!file || !contractId || !month || !year) {
      return NextResponse.json({ error: 'اطلاعات ناقص است' }, { status: 400 })
    }

    // Validate contract
    const contract = await db.payrollContract.findUnique({
      where: { id: contractId },
    })

    if (!contract) {
      return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
    }

    // Validate file
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      return NextResponse.json(
        { error: 'فرمت فایل باید Excel باشد (.xlsx یا .xls)' },
        { status: 400 }
      )
    }

    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'حجم فایل نباید بیشتر از ۱۰ مگابایت باشد' },
        { status: 400 }
      )
    }

    // Parse Excel - all sheets
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let workbook: XLSX.WorkBook
    try {
      workbook = XLSX.read(buffer, { type: 'buffer' })
    } catch (error: any) {
      return NextResponse.json(
        { error: `خطا در خواندن فایل Excel: ${error.message}` },
        { status: 400 }
      )
    }

    if (workbook.SheetNames.length === 0) {
      return NextResponse.json({ error: 'فایل Excel خالی است' }, { status: 400 })
    }

    // Parse all sheets
    const sheets = workbook.SheetNames.map((sheetName) => {
      const worksheet = workbook.Sheets[sheetName]
     const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][]

     if (jsonData.length < 2) {
       return {
         name: sheetName,
         headers: [],
         rows: [],
       }
     }

      // Return all rows including first row (user will select header row in UI)
      const rows = jsonData

     return {
       name: sheetName,
        headers: [], // Headers will be determined after user selects header row
       rows,
     }
    })

    // Create import record
    let importRecord
    try {
      importRecord = await db.payrollImport.create({
        data: {
          contractId,
          month,
          year,
          fileName: file.name,
          fileSize: file.size,
          status: 'PENDING',
          uploadedById: uploaderId,
          report: { sheets },
        },
      })
    } catch (dbError: any) {
      console.error('Database error:', dbError)
      return NextResponse.json(
        { error: `خطای دیتابیس: ${dbError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      importId: importRecord.id,
      sheets: sheets.map((s) => ({
        name: s.name,
        headers: s.headers,
        rowCount: s.rows.length,
      })),
    })
  } catch (error: any) {
    console.error('Payroll import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطا در آپلود فایل' },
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

    const imports = await db.payrollImport.findMany({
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
    return NextResponse.json({ error: 'خطا در دریافت لیست' }, { status: 500 })
  }
}
