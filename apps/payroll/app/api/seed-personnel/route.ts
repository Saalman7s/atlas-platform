import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import * as fs from 'fs'
import * as path from 'path'
import { parsePayrollExcel } from '@/lib/excel-parser'

export async function POST(req: NextRequest) {
  try {
    const contractId = 'cmo7dauyg0001sd4nva4ezw41' // گلستان
    const filePath = path.join(process.cwd(), '../../docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx')
    
    const buffer = fs.readFileSync(filePath)
    const parsedData = parsePayrollExcel(buffer)
    
    // Extract unique personnel
    const personnelMap = new Map()
    for (const row of parsedData.payrollRows) {
      if (!personnelMap.has(row.personnelCode)) {
        personnelMap.set(row.personnelCode, {
          firstName: row.firstName,
          lastName: row.lastName,
          nationalCode: row.nationalCode,
          personnelCode: row.personnelCode,
          mobile: `09${Math.random().toString().slice(2, 11)}`,
          contractId,
          joinDate: new Date('2024-01-01'),
          isActive: true,
        })
      }
    }
    
    // Insert personnel
    let insertedCount = 0
    const errors = []
    
    for (const [code, data] of personnelMap) {
      try {
        await prisma.payrollPersonnel.create({ data })
        insertedCount++
      } catch (error: any) {
        if (error.code !== 'P2002') {
          errors.push({ code, error: error.message })
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      total: personnelMap.size,
      inserted: insertedCount,
      errors: errors.length,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
