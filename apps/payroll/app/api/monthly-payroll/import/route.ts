import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { parsePayrollExcel, matchGasCardToPayroll } from '@/lib/excel-parser'
import AdmZip from 'adm-zip'
import { createS3Service, BUCKETS } from '@atlas/s3'

interface ImageFileInfo {
  fileName: string
  identifier: string // کد ملی یا کد پرسنلی
  buffer: Buffer
}

async function extractImagesFromZip(buffer: Buffer): Promise<ImageFileInfo[]> {

  const zip = new AdmZip(buffer)
  const zipEntries = zip.getEntries()
  const images: ImageFileInfo[] = []

  for (const entry of zipEntries) {
    if (entry.isDirectory) continue
    
    const fileName = entry.entryName
    const ext = fileName.toLowerCase().split('.').pop()
    
    // فقط فایل‌های تصویری و PDF
    if (!['jpg', 'jpeg', 'png', 'pdf'].includes(ext || '')) continue
    
    // استخراج کد ملی یا کد پرسنلی از نام فایل
    const baseName = fileName.split('/').pop()?.split('.')[0] || ''
    const identifier = baseName.replace(/[^0-9]/g, '') // فقط اعداد
    
    if (identifier.length >= 1) { // حداقل 1 رقم
      images.push({
        fileName,
        identifier,
        buffer: entry.getData(),
      })
    }
  }

  return images
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const formData = await req.formData()
    const contractId = formData.get('contractId') as string
    const importMethod = (formData.get('importMethod') as string) || 'excel'
    const existingPayrollId = formData.get('existingPayrollId') as string | null
    const file = formData.get('file') as File | null

    if (!contractId || !file) {
      return NextResponse.json({ error: 'contractId و file الزامی هستند' }, { status: 400 })
    }

    // Verify contract exists
    const contract = await prisma.payrollContract.findUnique({ where: { id: contractId } })
    if (!contract) {
      return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    
    let month: number
    let year: number
    
    // سال و ماه از formData می‌گیریم (برای هر دو روش Excel و Image)
    const monthStr = formData.get('month') as string
    const yearStr = formData.get('year') as string
    
    if (monthStr && yearStr) {
      month = parseInt(monthStr)
      year = parseInt(yearStr)
    } else if (importMethod === 'excel') {
      // Parse Excel file
      // اگر ماه و سال در formData نبود، از فایل Excel بخون (برای سازگاری با کد قدیمی)
      const parsedData = parsePayrollExcel(buffer)
      month = parsedData.month
      year = parsedData.year
    } else {
      return NextResponse.json(
        { error: 'سال و ماه الزامی است' },
        { status: 400 }
      )
    }

    // Check if monthly payroll already exists (skip if existingPayrollId provided)
    const existing = await prisma.monthlyPayroll.findUnique({
      where: {
        contractId_month_year: {
          contractId,
          month,
          year,
        },
      },
      include: {
        payrollItems: true,
      },
    })

    const replaceExisting = formData.get('replaceExisting') === 'true'
    
    // If existingPayrollId is provided, we're updating that specific payroll
    if (existingPayrollId) {
      // Delete all existing items for this payroll
      await prisma.payrollItem.deleteMany({
        where: { monthlyPayrollId: existingPayrollId },
      })
    }
    else if (existing) {
      if (!replaceExisting) {
        // Return conflict with details about existing data
        return NextResponse.json(
          {
            error: 'ALREADY_EXISTS',
            message: `حقوق ${month}/${year} قبلاً ثبت شده است`,
            existingData: {
              id: existing.id,
              itemsCount: existing.payrollItems.length,
              status: existing.status,
            },
          },
          { status: 409 }
        )
      }
      
      // Delete existing monthly payroll (cascade will delete items)
      await prisma.monthlyPayroll.delete({
        where: { id: existing.id },
      })
    }

    // Get all personnel for this contract
    const personnelList = await prisma.payrollPersonnel.findMany({
      where: { contractId },
      select: { id: true, personnelCode: true, nationalCode: true },
    })

    if (importMethod === 'image') {
      // پردازش ZIP/RAR تصاویر
      
      // ایجاد S3 service
      const s3 = createS3Service({
        endPoint: process.env['MINIO_ENDPOINT'] || 'minio',
        port: parseInt(process.env['MINIO_PORT'] || '9000'),
        useSSL: process.env['MINIO_USE_SSL'] === 'true',
        accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
        secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
      })
      
      const bucket = process.env['MINIO_BUCKET'] || BUCKETS.PAYROLL_SLIPS
      await s3.ensureBucket(bucket)
      
      const images = await extractImagesFromZip(buffer)
      
      const personnelByNationalCode = new Map(personnelList.map(p => [p.nationalCode, p]))
      const personnelByCode = new Map(personnelList.map(p => [p.personnelCode, p]))
      
      const payrollItems = []
      const unmatchedFiles: Array<{ fileName: string; identifier: string }> = []
      
      for (const img of images) {
        // تلاش برای یافتن پرسنل با کد ملی یا کد پرسنلی
        let personnel = personnelByNationalCode.get(img.identifier) || personnelByCode.get(img.identifier)
        
        if (!personnel) {
          unmatchedFiles.push({ fileName: img.fileName, identifier: img.identifier })
          continue
        }
        
        // ذخیره فایل در MinIO
        const ext = img.fileName.split('.').pop()
        const fileName = `${year}/${month}/${personnel.id}-${Date.now()}.${ext}`
        
        await s3.upload({
          bucket,
          fileName,
          file: img.buffer,
          contentType: ext === 'pdf' ? 'application/pdf' : `image/${ext}`,
        })
        
        payrollItems.push({
          personnelId: personnel.id,
          imageUrl: `/api/assets/${bucket}/${fileName}`,
          workDays: 0,
          workDaysPercent: 0,
          vacationDays: 0,
          jobWage: 0,
          seniority: 0,
          baseWage: 0,
          monthlySalary: 0,
          workerBenefit: 0,
          housingBenefit: 0,
          childrenCount: 0,
          childrenBenefit: 0,
          overtimeHours: 0,
          overtimeAmount: 0,
          marriageBenefit: 0,
          attractionBonus: 0,
          attraction45: 0,
          attraction35: 0,
          fridayWorkDays: 0,
          fridayWorkAmount: 0,
          holidayWorkDays: 0,
          holidayWorkAmount: 0,
          missionDays: 0,
          missionAmount: 0,
          miscellaneous: 0,
          totalIncome: 0,
          incomeTax: 0,
          socialInsurance: 0,
          assistance: 0,
          clothingDeduction: 0,
          alimony: 0,
          childSupport: 0,
          supplementaryInsuranceVoluntary: 0,
          supplementaryInsuranceCommitted: 0,
          totalDeductions: 0,
          netPay: 0,
          eidBonus: 0,
          seniorityBonus: 0,
          bankAccount: '',
          foodSupplement: 0,
          foodAllowance: 0,
          sportsAllowance: 0,
          transportAllowance: 0,
          schoolAllowance: 0,
          kindergartenAllowance: 0,
          birthBonus: 0,
          religiousBonus: 0,
          gasCardTotal: 0,
          bonCardTotal: 0,
          culturalBonus: 0,
          gasCardGrandTotal: 0,
          gasCardTax: 0,
          gasCardNet: 0,
        })
      }
      
      // ایجاد MonthlyPayroll
      const monthlyPayroll = existingPayrollId ? await prisma.monthlyPayroll.update({
        where: { id: existingPayrollId },
        data: {
          importMethod: 'image',
          metadata: {
            unmatchedFiles,
          },
          workDays: 30,
          status: 'draft',
          payrollItems: {
            create: payrollItems,
          },
        },
      }) : await prisma.monthlyPayroll.create({
        data: {
          contractId,
          month,
          year,
          importMethod: 'image',
          metadata: {
            unmatchedFiles,
          },
          workDays: 30,
          status: 'draft',
          payrollItems: {
            create: payrollItems,
          },
        },
      })
      
      return NextResponse.json({
        success: true,
        monthlyPayrollId: monthlyPayroll.id,
        summary: {
          total: images.length,
          imported: payrollItems.length,
          unmatchedFiles,
        },
      })
    } else {
      // پردازش Excel (کد قبلی)
      const parsedData = parsePayrollExcel(buffer)
      const gasCardMap = matchGasCardToPayroll(parsedData.payrollRows, parsedData.gasCardRows)
      
      const personnelMap = new Map(
        personnelList.map(p => [p.personnelCode, p.id])
      )

      // Prepare payroll items
      const payrollItems = []
      const unmatchedPersonnel = []
      const autoCreatedPersonnel: { personnelCode: string; name: string }[] = []

      for (const row of parsedData.payrollRows) {
        let personnelId = personnelMap.get(row.personnelCode)

        if (!personnelId) {
          if (row.nationalCode && row.nationalCode.trim() !== '') {
            // Auto-create personnel from Excel data
            const mobilePlaceholder = '091' + row.personnelCode.replace(/\D/g, '').padStart(8, '0').slice(-8)
            try {
              const created = await prisma.payrollPersonnel.create({
                data: {
                firstName: row.firstName,
                lastName: row.lastName,
                nationalCode: row.nationalCode.trim(),
                mobile: mobilePlaceholder,
                personnelCode: row.personnelCode,
                contractId,
                joinDate: new Date('2025-01-01'),
                isActive: true,
              },
            })
            personnelId = created.id
            personnelMap.set(row.personnelCode, created.id)
            autoCreatedPersonnel.push({
              personnelCode: row.personnelCode,
              name: `${row.firstName} ${row.lastName}`,
            })
          } catch {
            // If creation fails (e.g. duplicate nationalCode), look up existing by nationalCode
            const existing = await prisma.payrollPersonnel.findFirst({
              where: { nationalCode: row.nationalCode.trim(), deletedAt: null },
              select: { id: true },
            })
            if (existing) {
              personnelId = existing.id
              personnelMap.set(row.personnelCode, existing.id)
            } else {
              unmatchedPersonnel.push({
                personnelCode: row.personnelCode,
                name: `${row.firstName} ${row.lastName}`,
              })
              continue
            }
          }
        } else {
          unmatchedPersonnel.push({
            personnelCode: row.personnelCode,
            name: `${row.firstName} ${row.lastName}`,
          })
          continue
        }
      }

      const gasCard = gasCardMap.get(row.personnelCode)

      payrollItems.push({
        personnelId,
        workDays: row.workDays,
        workDaysPercent: row.workDaysPercent,
        vacationDays: row.vacationDays,
        overtimeHours: row.overtimeHours,
        fridayWorkDays: row.fridayWorkDays,
        holidayWorkDays: row.holidayWorkDays,
        missionDays: row.missionDays,
        jobWage: row.jobWage,
        seniority: row.seniority,
        baseWage: row.baseWage,
        monthlySalary: row.monthlySalary,
        workerBenefit: row.workerBenefit,
        housingBenefit: row.housingBenefit,
        childrenCount: row.childrenCount,
        childrenBenefit: row.childrenBenefit,
        overtimeAmount: row.overtimeAmount,
        marriageBenefit: row.marriageBenefit,
        attractionBonus: row.attractionBonus,
        attraction45: row.attraction45,
        attraction35: row.attraction35,
        fridayWorkAmount: row.fridayWorkAmount,
        holidayWorkAmount: row.holidayWorkAmount,
        missionAmount: row.missionAmount,
        miscellaneous: row.miscellaneous,
        foodSupplement: gasCard?.foodSupplement || 0,
        foodAllowance: gasCard?.foodAllowance || 0,
        sportsAllowance: gasCard?.sportsAllowance || 0,
        transportAllowance: gasCard?.transportAllowance || 0,
        schoolAllowance: gasCard?.schoolAllowance || 0,
        kindergartenAllowance: gasCard?.kindergartenAllowance || 0,
        birthBonus: gasCard?.birthBonus || 0,
        religiousBonus: gasCard?.religiousBonus || 0,
        gasCardTotal: gasCard?.gasCardTotal || 0,
        bonCardTotal: gasCard?.bonCardTotal || 0,
        culturalBonus: gasCard?.culturalBonus || 0,
        gasCardGrandTotal: gasCard?.gasCardGrandTotal || 0,
        gasCardTax: gasCard?.gasCardTax || 0,
        gasCardNet: gasCard?.gasCardNet || 0,
        totalIncome: row.totalIncome,
        incomeTax: row.incomeTax,
        socialInsurance: row.socialInsurance,
        assistance: row.assistance,
        clothingDeduction: row.clothingDeduction,
        alimony: row.alimony,
        childSupport: row.childSupport,
        supplementaryInsuranceVoluntary: row.supplementaryInsuranceVoluntary,
        supplementaryInsuranceCommitted: row.supplementaryInsuranceCommitted,
        totalDeductions: row.totalDeductions,
        netPay: row.netPay,
        eidBonus: row.eidBonus,
        seniorityBonus: row.seniorityBonus,
        bankAccount: row.bankAccount,
      })
    }

    // Create monthly payroll with items in a transaction
    const monthlyPayroll = existingPayrollId ? await prisma.monthlyPayroll.update({
      where: { id: existingPayrollId },
      data: {
        importMethod: 'excel',
        workDays: parsedData.workDays,
        status: 'draft',
        payrollItems: {
          create: payrollItems,
        },
      },
      include: {
        payrollItems: {
          include: {
            personnel: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                personnelCode: true,
              },
            },
          },
        },
      },
    }) : await prisma.monthlyPayroll.create({
      data: {
        contractId,
        month,
        year,
        importMethod: 'excel',
        workDays: parsedData.workDays,
        status: 'draft',
        payrollItems: {
          create: payrollItems,
        },
      },
      include: {
        payrollItems: {
          include: {
            personnel: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                personnelCode: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: monthlyPayroll,
      summary: {
        totalRows: parsedData.payrollRows.length,
        imported: payrollItems.length,
        unmatched: unmatchedPersonnel.length,
        unmatchedPersonnel,
        autoCreated: autoCreatedPersonnel.length,
        autoCreatedPersonnel,
      },
    })
    }
  } catch (error: any) {
    console.error('Import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطا در import فایل Excel' },
      { status: 500 }
    )
  }
}
