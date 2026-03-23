import { PrismaClient, Role, OrganizationType, EmploymentType, PersonnelStatus, Gender, CreditStatus, CreditType, ContractStatus, ContractType, InstallmentStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const db = new PrismaClient()

const firstNamesMale = ['علی', 'محمد', 'حسین', 'رضا', 'مهدی', 'امیر', 'سعید', 'حسن', 'جواد', 'مرتضی', 'محمدعلی', 'احمد', 'کاظم', 'ابراهیم', 'مجید']
const firstNamesFemale = ['فاطمه', 'زهرا', 'مریم', 'نرگس', 'سارا', 'لیلا', 'مینا', 'شیما', 'الهام', 'نسرین', 'سمانه', 'آرزو', 'پریسا', 'شادی', 'نازنین']
const lastNames = ['محمدی', 'حسینی', 'رضایی', 'موسوی', 'احمدی', 'کریمی', 'نوری', 'صادقی', 'جعفری', 'عباسی', 'هاشمی', 'تقوی', 'قاسمی', 'مرادی', 'یوسفی', 'خانی', 'رحیمی', 'بهرامی', 'توکلی', 'فرهادی']
const fatherNames = ['علی', 'محمد', 'حسین', 'رضا', 'مهدی', 'احمد', 'حسن', 'ابراهیم', 'کاظم', 'عباس']
const departments = ['مالی', 'اداری', 'فنی', 'بازرگانی', 'منابع انسانی', 'حقوقی', 'فناوری اطلاعات', 'پشتیبانی']
const positions = ['کارشناس', 'کارشناس ارشد', 'رئیس اداره', 'معاون', 'مدیر', 'کارمند', 'متخصص', 'مشاور']
const cities = ['تهران', 'اصفهان', 'مشهد', 'تبریز', 'شیراز', 'کرج', 'قم', 'اهواز', 'رشت', 'زاهدان']
const provinces = ['تهران', 'اصفهان', 'خراسان رضوی', 'آذربایجان شرقی', 'فارس', 'البرز', 'قم', 'خوزستان', 'گیلان', 'سیستان']
const banks = ['ملی', 'ملت', 'صادرات', 'تجارت', 'سپه', 'رفاه', 'مسکن', 'آینده', 'پاسارگاد', 'اقتصاد نوین']
const employmentTypes = [EmploymentType.PERMANENT, EmploymentType.CONTRACT, EmploymentType.TEMPORARY, EmploymentType.HOURLY]
const statuses = [PersonnelStatus.ACTIVE, PersonnelStatus.ACTIVE, PersonnelStatus.ACTIVE, PersonnelStatus.INACTIVE, PersonnelStatus.SUSPENDED]

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function randInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min }
function pad(n: number, len: number) { return String(n).padStart(len, '0') }

function genNationalCode(index: number): string {
  // Generate simple valid-format national codes (not algorithmically validated for seed)
  const base = (1100000000 + index * 137).toString().substring(0, 9)
  let sum = 0
  for (let i = 0; i < 9; i++) sum += parseInt(base[i]) * (10 - i)
  const rem = sum % 11
  const check = rem < 2 ? rem : 11 - rem
  return base + check
}

function genMobile(index: number): string {
  return `09${pad(10000000 + index, 9)}`
}

function genPersonnelCode(orgIndex: number, pIndex: number): string {
  return `${orgIndex === 0 ? 'FAN' : 'MEL'}-${pad(pIndex + 1, 4)}`
}

async function main() {
  console.log('🌱 Seeding database...')

  // ─── Cleanup (in FK-safe order) ──────────────────────────────────
  await db.installmentItem.deleteMany()
  await db.creditTransaction.deleteMany()
  await db.credit.deleteMany()
  await db.contract.deleteMany()
  await db.supplierAd.deleteMany()
  await db.personnel.deleteMany()
  await db.supplier.deleteMany()
  await db.user.deleteMany()
  await db.organization.deleteMany()
  console.log('🗑 Cleanup done')

  const password = bcrypt.hashSync('Etebar@1404', 12)

  // ─── Organizations ────────────────────────────────────────────────
  const org1 = await db.organization.create({
    data: {
      name: 'شرکت فناوری آینده',
      code: 'ORG-001',
      type: OrganizationType.PRIVATE,
      address: 'تهران، خیابان ولیعصر، پلاک ۱۲۰',
      phone: '02188001234',
      isActive: true,
      maxCredit: '500000000',
      currentCredit: '120000000',
    },
  })

  const org2 = await db.organization.create({
    data: {
      name: 'سازمان توسعه ملی',
      code: 'ORG-002',
      type: OrganizationType.GOVERNMENT,
      address: 'تهران، میدان ونک، برج مرکزی',
      phone: '02188009876',
      isActive: true,
      maxCredit: '1000000000',
      currentCredit: '350000000',
    },
  })

  console.log('✅ Organizations created')

  // ─── Users ────────────────────────────────────────────────────────
  const superAdmin = await db.user.create({
    data: {
      email: 'admin@etebar.local',
      name: 'مدیر سیستم',
      password,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
  })

  const admin1 = await db.user.create({
    data: {
      email: 'ali.ahmadi@fanava.ir',
      name: 'علی احمدی',
      password,
      role: Role.ADMIN,
      organizationId: org1.id,
      isActive: true,
    },
  })

  await db.user.create({
    data: {
      email: 'fateme.rezaei@mellat.ir',
      name: 'فاطمه رضایی',
      password,
      role: Role.OPERATOR,
      organizationId: org2.id,
      isActive: true,
    },
  })

  await db.user.create({
    data: {
      email: 'hosein.mohammadi@supplier.ir',
      name: 'حسین محمدی',
      password,
      role: Role.SUPPLIER,
      isActive: true,
    },
  })

  console.log('✅ Users created')

  // ─── Personnel (50 records) ────────────────────────────────────────
  const orgs = [org1, org2]
  let nationalIdx = 0
  let mobileIdx = 0

  for (let orgIdx = 0; orgIdx < 2; orgIdx++) {
    const org = orgs[orgIdx]
    const count = orgIdx === 0 ? 30 : 20

    for (let i = 0; i < count; i++) {
      const isFemale = i % 3 === 2
      const firstName = isFemale ? rand(firstNamesFemale) : rand(firstNamesMale)
      const gender = isFemale ? Gender.FEMALE : Gender.MALE
      const department = rand(departments)
      const position = rand(positions)
      const city = rand(cities)
      const pIdx = departments.indexOf(department)
      const province = provinces[pIdx] ?? 'تهران'
      const bankName = rand(banks)
      const empType = rand(employmentTypes)
      const status = rand(statuses)

      await db.personnel.create({
        data: {
          personnelCode: genPersonnelCode(orgIdx, i),
          nationalCode: genNationalCode(nationalIdx++),
          firstName,
          lastName: rand(lastNames),
          fatherName: rand(fatherNames),
          gender,
          mobile: genMobile(mobileIdx++),
          phone: `02${randInt(1000, 9999)}${randInt(100000, 999999)}`,
          email: `p${nationalIdx}@${orgIdx === 0 ? 'fanava' : 'mellat'}.ir`,
          department,
          position,
          employmentType: empType,
          employmentDate: new Date(randInt(2010, 2022), randInt(0, 11), randInt(1, 28)),
          bankName,
          bankAccount: `${randInt(100000, 999999)}-${randInt(100, 999)}-${randInt(100000, 999999)}-${randInt(1, 9)}`,
          shebaNumber: `IR${pad(randInt(0, 99), 2)}${pad(randInt(0, 999999999999999), 22)}`.substring(0, 26),
          city,
          province,
          address: `${city}، خیابان ${rand(['شریعتی', 'ولیعصر', 'آزادی', 'انقلاب', 'امام خمینی'])}, پلاک ${randInt(1, 200)}`,
          postalCode: `${randInt(1000000000, 9999999999)}`,
          status,
          maxCredit: String(randInt(10, 50) * 1000000),
          usedCredit: String(randInt(0, 5) * 1000000),
          organizationId: org.id,
          createdById: admin1.id,
        },
      })
    }
  }

  console.log('✅ 50 Personnel created')

  // ─── Suppliers ────────────────────────────────────────────────────
  // ─── Suppliers (10 records) ────────────────────────────────────────
  const supplierData = [
    { name: 'هایپراستار', code: 'SUP-001', category: 'سوپرمارکت', city: 'تهران', province: 'تهران', phone: '02144001111', commissionRate: 3.0 },
    { name: 'فروشگاه زنجیره‌ای رفاه', code: 'SUP-002', category: 'لوازم خانگی', city: 'تهران', province: 'تهران', phone: '02144002222', commissionRate: 5.0 },
    { name: 'پوشاک آرتا', code: 'SUP-003', category: 'پوشاک', city: 'اصفهان', province: 'اصفهان', phone: '03133001111', commissionRate: 4.0 },
    { name: 'دیجی‌کالا مارکت', code: 'SUP-004', category: 'الکترونیک', city: 'تهران', province: 'تهران', phone: '02144003333', commissionRate: 3.0 },
    { name: 'فروشگاه اتکا', code: 'SUP-005', category: 'سوپرمارکت', city: 'مشهد', province: 'خراسان رضوی', phone: '05132001111', commissionRate: 4.5 },
    { name: 'مبلمان سینا', code: 'SUP-006', category: 'مبلمان', city: 'تبریز', province: 'آذربایجان شرقی', phone: '04133001111', commissionRate: 5.0 },
    { name: 'طلا و جواهر نگین', code: 'SUP-007', category: 'طلا و جواهر', city: 'شیراز', province: 'فارس', phone: '07132001111', commissionRate: 2.0 },
    { name: 'لوازم ورزشی پارس', code: 'SUP-008', category: 'ورزشی', city: 'تهران', province: 'تهران', phone: '02144004444', commissionRate: 3.5 },
    { name: 'کتاب‌سرای دانش', code: 'SUP-009', category: 'فرهنگی', city: 'قم', province: 'قم', phone: '02532001111', commissionRate: 2.5 },
    { name: 'الکترونیک سام', code: 'SUP-010', category: 'الکترونیک', city: 'کرج', province: 'البرز', phone: '02633001111', commissionRate: 3.0 },
  ]

  const sup1 = await db.supplier.create({
    data: {
      ...supplierData[0],
      commissionRate: supplierData[0].commissionRate,
      organizationId: org1.id,
      isActive: true,
    },
  })

  const sup2 = await db.supplier.create({
    data: {
      ...supplierData[1],
      commissionRate: supplierData[1].commissionRate,
      organizationId: org1.id,
      isActive: true,
    },
  })

  const suppliers = [sup1, sup2]
  for (let i = 2; i < supplierData.length; i++) {
    const sup = await db.supplier.create({
      data: {
        ...supplierData[i],
        commissionRate: supplierData[i].commissionRate,
        organizationId: i % 2 === 0 ? org1.id : org2.id,
        isActive: true,
      },
    })
    suppliers.push(sup)
  }
  console.log('✅ Suppliers created (10)')

  // ─── Credits + Installments (30 records) ──────────────────────────
  const allPersonnel = await db.personnel.findMany({ take: 30 })

  const creditStatuses = [
    CreditStatus.ACTIVE, CreditStatus.ACTIVE, CreditStatus.ACTIVE,
    CreditStatus.PENDING, CreditStatus.PENDING,
    CreditStatus.APPROVED,
    CreditStatus.COMPLETED,
    CreditStatus.REJECTED,
    CreditStatus.CANCELLED,
  ]

  const creditTypes = [CreditType.LOAN, CreditType.INSTALLMENT_PURCHASE, CreditType.DEPOSIT]
  const installmentOptions = [3, 6, 12, 18, 24]
  const interestRates = [0, 0, 18, 24, 12]

  function addJalaliMonths(base: string, months: number): string {
    const [y, m, d] = base.split('/').map(Number)
    let newMonth = m + months
    let newYear = y
    while (newMonth > 12) { newMonth -= 12; newYear++ }
    return `${newYear}/${String(newMonth).padStart(2, '0')}/${String(d).padStart(2, '0')}`
  }

  function generateCreditNumber(i: number): string {
    const now = new Date()
    const y = now.getFullYear()
    const mo = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `CR-${y}${mo}${d}-${String(1000 + i).slice(1)}`
  }

  const jalaliStart = '1404/02/01'

  for (let i = 0; i < 30; i++) {
    const person = allPersonnel[i]
    if (!person) continue
    const installmentCount = installmentOptions[i % installmentOptions.length]
    const interestRate = interestRates[i % interestRates.length]
    const totalAmount = randInt(5, 50) * 1000000
    const monthlyRate = interestRate / 100 / 12
    let monthlyPayment: number
    if (monthlyRate === 0) {
      monthlyPayment = Math.round(totalAmount / installmentCount)
    } else {
      monthlyPayment = Math.round(
        (totalAmount * monthlyRate * Math.pow(1 + monthlyRate, installmentCount)) /
        (Math.pow(1 + monthlyRate, installmentCount) - 1)
      )
    }
    const totalInterest = monthlyPayment * installmentCount - totalAmount
    const totalPayment = totalAmount + Math.max(0, totalInterest)
    const status = creditStatuses[i % creditStatuses.length]
    const startDate = addJalaliMonths(jalaliStart, i % 6)
    const endDate = addJalaliMonths(startDate, installmentCount)

    const credit = await db.credit.create({
      data: {
        creditNumber: generateCreditNumber(i),
        personnelId: person.id,
        organizationId: person.organizationId,
        supplierId: suppliers[i % suppliers.length].id,
        creditType: creditTypes[i % creditTypes.length],
        totalAmount: String(totalAmount),
        usedAmount: status === CreditStatus.ACTIVE ? String(Math.round(totalAmount * 0.3)) : '0',
        remainingAmount: status === CreditStatus.ACTIVE ? String(Math.round(totalAmount * 0.7)) : String(totalAmount),
        installmentCount,
        installmentAmount: String(monthlyPayment),
        interestRate: String(interestRate),
        totalInterest: String(Math.max(0, totalInterest)),
        totalPayment: String(totalPayment),
        startDate,
        endDate,
        status,
        description: `اعتبار ${creditTypes[i % creditTypes.length] === CreditType.LOAN ? 'وام' : 'خرید اقساطی'} شماره ${i + 1}`,
        ...(status === CreditStatus.APPROVED || status === CreditStatus.ACTIVE || status === CreditStatus.COMPLETED
          ? { approvedById: admin1.id, approvedAt: new Date() }
          : {}),
        ...(status === CreditStatus.REJECTED ? { rejectionReason: 'عدم احراز شرایط لازم' } : {}),
        createdById: admin1.id,
      },
    })

    // Create installments
    let remaining = totalAmount
    for (let j = 1; j <= installmentCount; j++) {
      const interest = Math.round(remaining * monthlyRate)
      const principal = j === installmentCount ? remaining : monthlyPayment - interest
      remaining = Math.max(0, remaining - principal)
      const dueDate = addJalaliMonths(startDate, j)
      const instStatus: InstallmentStatus =
        status === CreditStatus.COMPLETED ? InstallmentStatus.PAID :
        status === CreditStatus.CANCELLED ? InstallmentStatus.CANCELLED :
        j === 1 && status === CreditStatus.ACTIVE ? InstallmentStatus.PAID :
        InstallmentStatus.PENDING

      await db.installmentItem.create({
        data: {
          creditId: credit.id,
          installmentNumber: j,
          amount: String(principal + interest),
          principalAmount: String(principal),
          interestAmount: String(interest),
          remainingBalance: String(remaining),
          dueDate,
          paidAmount: instStatus === InstallmentStatus.PAID ? String(principal + interest) : '0',
          paidDate: instStatus === InstallmentStatus.PAID ? new Date() : null,
          status: instStatus,
        },
      })
    }
  }

  console.log('✅ 30 Credits + Installments created')

  // ─── Contracts ────────────────────────────────────────────────────
  const contractsData = [
    { num: 'CNT-20240101-001', title: 'قرارداد تأمین کالا با هایپراستار', status: ContractStatus.ACTIVE, type: ContractType.GOODS, start: new Date('2024-01-01'), end: new Date('2025-12-31'), amount: '5000000000' },
    { num: 'CNT-20240301-002', title: 'قرارداد خدمات فروشگاه رفاه', status: ContractStatus.ACTIVE, type: ContractType.SERVICE, start: new Date('2024-03-01'), end: new Date('2025-03-01'), amount: '2000000000' },
    { num: 'CNT-20240601-003', title: 'قرارداد ترکیبی آرتا پوشاک', status: ContractStatus.ACTIVE, type: ContractType.MIXED, start: new Date('2024-06-01'), end: new Date('2025-06-01'), amount: '3000000000' },
    { num: 'CNT-20231001-004', title: 'قرارداد منقضی لوازم خانگی', status: ContractStatus.EXPIRED, type: ContractType.GOODS, start: new Date('2023-01-01'), end: new Date('2023-12-31'), amount: '1500000000' },
    { num: 'CNT-20231201-005', title: 'قرارداد منقضی پوشاک', status: ContractStatus.EXPIRED, type: ContractType.SERVICE, start: new Date('2023-06-01'), end: new Date('2024-01-01'), amount: '800000000' },
    { num: 'CNT-20240901-006', title: 'پیش‌نویس قرارداد الکترونیک', status: ContractStatus.DRAFT, type: ContractType.GOODS, start: new Date('2025-01-01'), end: new Date('2026-01-01'), amount: '4000000000' },
    { num: 'CNT-20241001-007', title: 'پیش‌نویس خدمات مبلمان سینا', status: ContractStatus.DRAFT, type: ContractType.SERVICE, start: new Date('2025-02-01'), end: new Date('2026-02-01'), amount: '1200000000' },
    { num: 'CNT-20241101-008', title: 'قرارداد فسخ‌شده لوازم ورزشی', status: ContractStatus.TERMINATED, type: ContractType.GOODS, start: new Date('2024-01-01'), end: new Date('2024-06-01'), amount: '600000000' },
    { num: 'CNT-20241201-009', title: 'قرارداد معلق طلا و جواهر', status: ContractStatus.SUSPENDED, type: ContractType.MIXED, start: new Date('2024-08-01'), end: new Date('2025-08-01'), amount: '10000000000' },
    { num: 'CNT-20250101-010', title: 'قرارداد اعتباری کتاب‌سرای دانش', status: ContractStatus.ACTIVE, type: ContractType.SERVICE, start: new Date('2025-01-01'), end: new Date(Date.now() + 20*24*60*60*1000), amount: '500000000' },
  ]

  for (let i = 0; i < contractsData.length; i++) {
    const cd = contractsData[i]
    const sup = suppliers[i % suppliers.length]
    await db.contract.create({
      data: {
        contractNumber: cd.num,
        title: cd.title,
        organizationId: org1.id,
        supplierId: sup.id,
        type: cd.type,
        status: cd.status,
        startDate: cd.start,
        endDate: cd.end,
        totalAmount: cd.amount,
        maxCreditAmount: String(Math.round(Number(cd.amount) * 0.8)),
        interestRate: String([18, 20, 24, 0, 12][i % 5]),
        description: `${cd.title} — توضیحات قرارداد`,
        terms: 'شرایط همکاری طبق توافق طرفین. پرداخت اقساط در سررسید مقرر.',
        createdById: admin1.id,
      },
    })
  }
  console.log('✅ 10 Contracts created')
  console.log('✅ Sample credit & contract created')
  console.log('🎉 Seeding complete!')
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
