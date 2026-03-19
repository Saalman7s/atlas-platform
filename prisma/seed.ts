import { PrismaClient, Role, OrganizationType, EmploymentType, PersonnelStatus, Gender, CreditStatus, ContractStatus, ContractType } from '@prisma/client'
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
  const sup1 = await db.supplier.create({
    data: {
      name: 'فروشگاه زنجیره‌ای رفاه',
      code: 'SUP-001',
      category: 'لوازم خانگی',
      phone: '02144001111',
      commissionRate: 5.00,
    },
  })

  const sup2 = await db.supplier.create({
    data: {
      name: 'دیجی‌کالا مارکت',
      code: 'SUP-002',
      category: 'الکترونیک',
      phone: '02144002222',
      commissionRate: 3.00,
    },
  })

  console.log('✅ Suppliers created')

  // ─── Sample Credit ─────────────────────────────────────────────────
  const firstPersonnel = await db.personnel.findFirst({ where: { organizationId: org1.id } })
  if (firstPersonnel) {
    await db.credit.create({
      data: {
        personnelId: firstPersonnel.id,
        organizationId: org1.id,
        supplierId: sup1.id,
        amount: '20000000',
        status: CreditStatus.APPROVED,
        approvedById: admin1.id,
        approvedAt: new Date(),
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        description: 'اعتبار خرید لوازم خانگی',
      },
    })
  }

  // ─── Sample Contract ───────────────────────────────────────────────
  await db.contract.create({
    data: {
      organizationId: org1.id,
      supplierId: sup1.id,
      type: ContractType.PARTNERSHIP,
      title: 'قرارداد همکاری شرکت فناوری آینده و فروشگاه رفاه',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2025-12-31'),
      status: ContractStatus.ACTIVE,
      terms: 'کمیسیون ۵٪ از هر تراکنش',
    },
  })

  console.log('✅ Sample credit & contract created')
  console.log('🎉 Seeding complete!')
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
