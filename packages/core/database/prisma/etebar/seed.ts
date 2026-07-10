import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  Role, OrganizationType, Gender, EmploymentType, PersonnelStatus, PermanentType, EmploymentStatus,
} from '@prisma/etebar-client'
import * as fs from 'fs'

const adapter = new PrismaPg({ connectionString: process.env.ETEBAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding etebar database...')

  // ── پاک کردن همه داده‌ها ──────────────────────────────────
  await db.$executeRawUnsafe(`
    TRUNCATE TABLE
      "ActivityLog","Notification","PayrollExport","SupplierImport",
      "Installment","PurchaseRequest","Introduction",
      "CreditRequest","Contract","Expense","Promotion",
      "Personnel","Supplier","User","Organization"
    RESTART IDENTITY CASCADE
  `)

  const password = await bcrypt.hash('123456', 10)

  // ── 1. Organizations ──────────────────────────────────────
  const org1 = await db.organization.create({
    data: {
      code: 'KSR-GAS',
      name: 'تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی',
      type: OrganizationType.SEMI_GOVERNMENT,
      registrationNo: '72205',
      nationalId: '14009142144',
      address: 'مشهد، بلوار خیام، تقاطع بلوار ارشاد، شرکت گاز',
      phone: '05138221100',
      ceoName: 'سیدعباس حسین‌پور',
    },
  })

  // ── 2. Organizational Units (چارت سازمانی) ──────────────
  console.log('📊 Loading organizational chart...')
  const csvPath = '/tmp/چارت سازمانی.csv'
  
  if (!fs.existsSync(csvPath)) {
    console.warn('⚠️  چارت سازمانی یافت نشد. لطفاً ابتدا فایل Excel را به CSV تبدیل کنید:')
    console.warn('    libreoffice --headless --convert-to csv --outdir /tmp docs/etebar/file-samples/چارت\\ سازمانی.xlsx')
  } else {
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    const lines = csvContent.trim().split('\n').slice(1) // skip header
    
    // Parse CSV and build hierarchy map
    const orgUnitsData: Array<{ code: string; title: string; parentCode: string | null; level: number; type: string }> = []
    for (const line of lines) {
      const parts = line.split(',')
      if (parts.length < 5) continue
      const code = parts[0].trim()
      const title = parts[1].trim()
      const parentTitle = parts[2].trim()
      const level = parseInt(parts[3].trim())
      const type = parts[4].trim()
      
      // Find parent code by matching title
      let parentCode: string | null = null
      if (parentTitle !== '-') {
        const parent = orgUnitsData.find(u => u.title === parentTitle)
        parentCode = parent?.code || null
      }
      
      orgUnitsData.push({ code, title, parentCode, level, type })
    }
    
    // Insert in order (parents before children)
    const orgUnitMap = new Map<string, string>() // code -> id
    for (const unit of orgUnitsData) {
      const parentId = unit.parentCode ? orgUnitMap.get(unit.parentCode) : null
      const created = await db.organizationalUnit.create({
        data: {
          organizationId: org1.id,
          code: unit.code,
          title: unit.title,
          level: unit.level,
          type: unit.type,
          parentId: parentId || null,
        },
      })
      orgUnitMap.set(unit.code, created.id)
    }
    console.log(`✅ Created ${orgUnitMap.size} organizational units`)
  }
  
  // ── 3. Khorasan Razavi Cities (for workCity field) ──────
  const khorasanCities = [
    'مشهد',
    'باخرز',
    'بجستان',
    'بردسکن',
    'تایباد',
    'تربت جام',
    'تربت حیدریه',
    'خواف',
    'درگز',
    'سبزوار',
    'سرخس',
    'طرقبه و شاندیز',
    'فریمان',
    'قوچان',
    'مه ولات',
    'نیشابور',
    'چناران',
    'کاشمر',
    'کللات',
    'گناباد',
  ]
  
  await db.systemSetting.upsert({
    where: { key: 'khorasan_cities' },
    update: { value: JSON.stringify(khorasanCities) },
    create: { 
      key: 'khorasan_cities', 
      value: JSON.stringify(khorasanCities), 
      label: 'شهرهای خراسان رضوی', 
      group: 'general', 
      type: 'json' 
    },
  })

  // ── 4. Super Admin User ──────────────────────────────────
  const admin = await db.user.create({
    data: {
      email: 'saeed@aatilis.ir',
      name: 'سعید',
      phone: '09154290363',
      password,
      role: Role.SUPER_ADMIN,
      organizationId: org1.id,
    },
  })

  const subadmin = await db.user.create({
    data: {
      email: 'seyed@tavonigas.ir',
      name: 'سید عباس',
      phone: '09153124175',
      password,
      role: Role.ADMIN,
      organizationId: org1.id,
    },
  })

  // ── 5. System Settings ────────────────────────────────────
  for (const s of [
    { key: 'app_name', value: 'سامانه اعتبار', label: 'نام سامانه', group: 'general', type: 'text' },
    { key: 'support_email', value: 'support@etebar.local', label: 'ایمیل پشتیبانی', group: 'general', type: 'text' },
    { key: 'support_phone', value: '05138221100', label: 'تلفن پشتیبانی', group: 'general', type: 'text' },
    { key: 'intro_validity_days', value: '180', label: 'اعتبار معرفی‌نامه (روز)', group: 'credit', type: 'number' },
    { key: 'max_installments', value: '24', label: 'حداکثر تعداد اقساط', group: 'credit', type: 'number' },
    { key: 'service_fee_rate', value: '0.02', label: 'نرخ کارمزد خدمات (درصد)', group: 'credit', type: 'number' },
  ]) {
    await db.systemSetting.upsert({ where: { key: s.key }, update: {}, create: s })
  }

  console.log('✅ Seed complete!')
  console.log('')
  console.log('   🔑 Login: saeed@etebar.local / 123456')
  console.log('   📱 Phone: 09154290363')
  console.log('')
  console.log('   📊 Organizational units loaded from CSV')
  console.log('   🏙️  Khorasan cities configured')
  console.log('')
  console.log('   ℹ️  Personnel, Suppliers, Contracts: Import via Excel or create manually')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
