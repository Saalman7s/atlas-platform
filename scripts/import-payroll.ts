import { PrismaClient } from '@prisma/payroll-client'
import * as fs from 'fs'
import * as path from 'path'
import { parsePayrollExcel } from '../apps/payroll/lib/excel-parser'

const prisma = new PrismaClient()

async function main() {
  const contractId = 'cmo7dauyg0001sd4nva4ezw41' // گلستان
  const filePath = path.join(process.cwd(), 'docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx')
  
  console.log('📖 Reading Excel file...')
  const buffer = fs.readFileSync(filePath)
  
  console.log('🔍 Parsing Excel data...')
  const parsedData = parsePayrollExcel(buffer)
  
  console.log(`📊 Found ${parsedData.payrollRows.length} payroll rows`)
  console.log(`📅 Month: ${parsedData.month}/${parsedData.year}`)
  console.log(`📆 Work days: ${parsedData.workDays}`)
  
  // Extract unique personnel from payroll rows
  const personnelMap = new Map()
  for (const row of parsedData.payrollRows) {
    if (!personnelMap.has(row.personnelCode)) {
      personnelMap.set(row.personnelCode, {
        firstName: row.firstName,
        lastName: row.lastName,
        nationalCode: row.nationalCode,
        personnelCode: row.personnelCode,
        mobile: `09${Math.random().toString().slice(2, 11)}`, // Generate dummy mobile
        contractId,
        joinDate: new Date('2024-01-01'),
        isActive: true,
      })
    }
  }
  
  console.log(`👥 Found ${personnelMap.size} unique personnel`)
  
  // Insert personnel
  console.log('💾 Inserting personnel...')
  let insertedCount = 0
  for (const [code, data] of personnelMap) {
    try {
      await prisma.payrollPersonnel.create({ data })
      insertedCount++
    } catch (error: any) {
      if (error.code === 'P2002') {
        console.log(`⚠️  Personnel ${code} already exists, skipping`)
      } else {
        console.error(`❌ Error inserting personnel ${code}:`, error.message)
      }
    }
  }
  
  console.log(`✅ Inserted ${insertedCount} personnel`)
  
  await prisma.$disconnect()
}

main().catch(console.error)
