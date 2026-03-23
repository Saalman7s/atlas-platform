import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  await db.notification.deleteMany()
  await db.expense.deleteMany()
  await db.payrollExport.deleteMany()
  await db.supplierImport.deleteMany()
  await db.installment.deleteMany()
  await db.introduction.deleteMany()
  await db.creditRequest.deleteMany()
  await db.contract.deleteMany()
  await db.supplier.deleteMany()
  await db.personnel.deleteMany()
  await db.user.deleteMany()
  await db.organization.deleteMany()

  const password = await bcrypt.hash('123456', 10)

  const organization = await db.organization.create({
    data: {
      name: 'تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی',
      code: 'KSR-GAS',
      type: 'SEMI_GOVERNMENT',
      registrationNo: '72205',
      nationalId: '14009142144',
      address: 'بلوار خیام، تقاطع بلوار ارشاد، شرکت گاز',
      ceoName: 'سیدعباس حسین‌پور',
    },
  })

  const admin = await db.user.create({
    data: {
      name: 'مدیر سیستم',
      email: 'admin@etebar.local',
      phone: '09120000000',
      password,
      role: 'SUPER_ADMIN',
      organizationId: organization.id,
    },
  })

  const personnel = await db.personnel.createMany({
    data: [
      { organizationId: organization.id, personnelCode: '803605', nationalCode: '1111111111', firstName: 'سیدعباس', lastName: 'حسین پور', mobile: '09120000001', gender: 'MALE', employmentType: 'PERMANENT', status: 'ACTIVE', monthlyLimit: 300000000, currentDebt: 0, createdById: admin.id },
      { organizationId: organization.id, personnelCode: '549951', nationalCode: '2222222222', firstName: 'مجید', lastName: 'کریمی', mobile: '09120000002', gender: 'MALE', employmentType: 'PERMANENT', status: 'ACTIVE', monthlyLimit: 250000000, currentDebt: 0, createdById: admin.id },
      { organizationId: organization.id, personnelCode: '690087', nationalCode: '3333333333', firstName: 'سیدمحمد حسین', lastName: 'برکاتی', mobile: '09120000003', gender: 'MALE', employmentType: 'CONTRACT', status: 'ACTIVE', monthlyLimit: 180000000, currentDebt: 0, createdById: admin.id },
    ],
  })

  const supplier = await db.supplier.create({
    data: {
      organizationId: organization.id,
      name: 'فروشگاه مرکزی کسروماتیک',
      code: 'SUP-001',
      category: 'لوازم خانگی',
      ownerName: 'علی رضایی',
      phone: '05100000000',
      mobile: '09123334444',
      address: 'مشهد',
      city: 'مشهد',
      province: 'خراسان رضوی',
      commissionRate: 2.5,
    },
  })

  await db.contract.create({
    data: {
      organizationId: organization.id,
      supplierId: supplier.id,
      contractNumber: 'FAC-1405-001',
      title: 'قرارداد تسهیل‌گری فروشگاه مرکزی',
      type: 'FACILITATION',
      status: 'ACTIVE',
      startDate: new Date('2026-03-21'),
      endDate: new Date('2027-03-20'),
      fixedFee: 10000000,
      variableRate: 2.5,
      maxMonthlyCredit: 300000000,
      createdById: admin.id,
    },
  })

  console.log({ organization: organization.code, personnel: personnel.count, supplier: supplier.code })
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
