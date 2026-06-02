import { PrismaClient as PayrollPrismaClient } from '@prisma/payroll-client'

const prisma = new PayrollPrismaClient()

async function checkColumns() {
  const contracts = await prisma.payrollContract.findMany()
  
  console.log(`\n📊 Found ${contracts.length} contract(s)\n`)
  
  for (const contract of contracts) {
    const columns = await prisma.payrollColumnConfig.findMany({
      where: { contractId: contract.id },
      orderBy: { sortOrder: 'asc' }
    })
    
    console.log(`📋 Contract: ${contract.name}`)
    console.log(`   Total columns: ${columns.length}`)
    console.log(`   Active columns: ${columns.filter(c => c.isActive).length}`)
    console.log(`   Custom columns: ${columns.filter(c => c.isCustom).length}`)
    console.log(`   System columns: ${columns.filter(c => !c.isCustom).length}`)
    
    if (columns.length > 0) {
      console.log(`   First 5 columns:`)
      columns.slice(0, 5).forEach(col => {
        console.log(`     - ${col.fieldLabel} (${col.fieldName}) [${col.category}]`)
      })
    }
    console.log('')
  }
}

checkColumns()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
