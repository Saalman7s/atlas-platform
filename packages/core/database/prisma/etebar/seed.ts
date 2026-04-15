import bcrypt from 'bcryptjs'
import {
  PrismaClient,
  Role, OrganizationType, Gender, EmploymentType, PersonnelStatus,
  ContractType, ContractStatus, CreditRequestStatus, IntroductionStatus,
  InstallmentStatus, ExpenseCategory, ExpenseStatus, NotificationType, PurchaseRequestStatus,
  NotificationPriority, PromotionType, PromotionChannel, PromotionStatus,
} from '@prisma/etebar-client'

const db = new PrismaClient()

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

  const org2 = await db.organization.create({
    data: {
      code: 'TECH-001',
      name: 'شرکت فناوری آینده',
      type: OrganizationType.PRIVATE,
      address: 'تهران، خیابان ولیعصر، پلاک ۱۲۵',
      phone: '02188001234',
    },
  })

  // ── 2. Users ──────────────────────────────────────────────
  const admin = await db.user.create({
    data: {
      email: 'admin@etebar.local',
      name: 'مدیر سیستم',
      phone: '09120000000',
      password,
      role: Role.SUPER_ADMIN,
    },
  })

  const op1 = await db.user.create({
    data: {
      email: 'ali.ahmadi@etebar.local',
      name: 'علی احمدی',
      phone: '09121001001',
      password,
      role: Role.OPERATOR,
      organizationId: org1.id,
    },
  })

  await db.user.create({
    data: {
      email: 'fatemeh.rezaei@etebar.local',
      name: 'فاطمه رضایی',
      phone: '09132002002',
      password,
      role: Role.ADMIN,
      organizationId: org2.id,
    },
  })

  await db.user.create({
    data: {
      email: 'supplier@etebar.local',
      name: 'حسین محمدی',
      phone: '09153003003',
      password,
      role: Role.SUPPLIER,
    },
  })

  // ── 3. Suppliers ──────────────────────────────────────────
  const sup1 = await db.supplier.create({
    data: {
      code: 'SUP-REFAH',
      name: 'فروشگاه زنجیره‌ای رفاه',
      category: 'لوازم خانگی',
      phone: '05138450000',
      mobile: '09151000001',
      address: 'مشهد، بلوار وکیل‌آباد، پلاک ۸۷',
      city: 'مشهد',
      province: 'خراسان رضوی',
      ownerName: 'محمد رضایی',
      commissionRate: 2.5,
      organizationId: org1.id,
    },
  })

  const sup2 = await db.supplier.create({
    data: {
      code: 'SUP-ELEC',
      name: 'الکترونیک پارس',
      category: 'الکترونیک',
      phone: '05138770000',
      mobile: '09151000002',
      address: 'مشهد، خیابان احمدآباد، پلاک ۲۰',
      city: 'مشهد',
      province: 'خراسان رضوی',
      ownerName: 'رضا کریمی',
      commissionRate: 3.0,
      organizationId: org1.id,
    },
  })

  const sup3 = await db.supplier.create({
    data: {
      code: 'SUP-FOOD',
      name: 'سوپرمارکت حافظ',
      category: 'مواد غذایی',
      phone: '05137650000',
      mobile: '09151000003',
      address: 'مشهد، خیابان طبرسی',
      city: 'مشهد',
      province: 'خراسان رضوی',
      commissionRate: 1.5,
    },
  })

  // ── 4. Personnel (بدون monthlyLimit دستی) ────────────────
  // قانون: monthlyLimit روی Personnel از CreditRequest APPROVED sync می‌شه
  // پرسنل فعال/غیرفعال = وضعیت استخدامی (مستقل از credit)
  const p1 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P001', nationalCode: '0851234567',
    firstName: 'رضا', lastName: 'کریمی', gender: Gender.MALE,
    mobile: '09151111111', department: 'مالی', position: 'کارشناس حسابداری',
    employmentType: EmploymentType.PERMANENT, employmentDate: new Date('2018-05-01'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.ACTIVE,
    createdById: admin.id,
  }})

  const p2 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P002', nationalCode: '0852345678',
    firstName: 'مریم', lastName: 'حسینی', gender: Gender.FEMALE,
    mobile: '09152222222', department: 'اداری', position: 'مسئول دفتر',
    employmentType: EmploymentType.PERMANENT, employmentDate: new Date('2019-09-15'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.ACTIVE,
    createdById: admin.id,
  }})

  const p3 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P003', nationalCode: '0853456789',
    firstName: 'امیر', lastName: 'نجفی', gender: Gender.MALE,
    mobile: '09153333333', department: 'فنی', position: 'مهندس گاز',
    employmentType: EmploymentType.PERMANENT, employmentDate: new Date('2015-02-10'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.ACTIVE,
    createdById: admin.id,
  }})

  const p4 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P004', nationalCode: '0854567890',
    firstName: 'زهرا', lastName: 'موسوی', gender: Gender.FEMALE,
    mobile: '09154444444', department: 'بازرگانی', position: 'کارشناس خرید',
    employmentType: EmploymentType.CONTRACT, employmentDate: new Date('2021-11-01'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.ACTIVE,
    createdById: admin.id,
  }})

  const p5 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P005', nationalCode: '0855678901',
    firstName: 'داود', lastName: 'صادقی', gender: Gender.MALE,
    mobile: '09155555555', department: 'عملیات', position: 'سرپرست شیفت',
    employmentType: EmploymentType.PERMANENT, employmentDate: new Date('2017-07-20'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.ACTIVE,
    createdById: admin.id,
  }})

  // پرسنل بازنشسته — بدون پرونده اعتباری فعال
  const p6 = await db.personnel.create({ data: {
    organizationId: org1.id, personnelCode: 'P006', nationalCode: '0856789012',
    firstName: 'سمیرا', lastName: 'احمدی', gender: Gender.FEMALE,
    mobile: '09156666666', department: 'منابع انسانی', position: 'کارشناس HR',
    employmentType: EmploymentType.PERMANENT, employmentDate: new Date('2016-03-05'),
    city: 'مشهد', province: 'خراسان رضوی', status: PersonnelStatus.RETIRED,
    createdById: admin.id,
  }})

  // ── 5. Contracts ──────────────────────────────────────────
  const contract1 = await db.contract.create({ data: {
    organizationId: org1.id, supplierId: sup1.id,
    contractNumber: 'CNT-1404-001',
    title: 'قرارداد همکاری فروشگاه رفاه — تسهیلات رفاهی',
    type: ContractType.FACILITATION, status: ContractStatus.ACTIVE,
    startDate: new Date('2025-03-20'), endDate: new Date('2026-03-19'),
    description: 'پرداخت اقساط حداکثر ۱۲ ماهه، کارمزد ماهانه ۲.۵٪',
    createdById: admin.id,
  }})

  const contract2 = await db.contract.create({ data: {
    organizationId: org1.id, supplierId: sup2.id,
    contractNumber: 'CNT-1404-002',
    title: 'قرارداد تبلیغاتی الکترونیک پارس',
    type: ContractType.ADVERTISING, status: ContractStatus.ACTIVE,
    startDate: new Date('2025-03-20'), endDate: new Date('2026-03-19'),
    description: 'قرارداد تبلیغاتی ۶ ماهه',
    createdById: admin.id,
  }})

  await db.contract.create({ data: {
    organizationId: org1.id, supplierId: sup3.id,
    contractNumber: 'CNT-1403-010',
    title: 'قرارداد سوپرمارکت حافظ — سال ۱۴۰۳',
    type: ContractType.FACILITATION, status: ContractStatus.EXPIRED,
    startDate: new Date('2024-03-20'), endDate: new Date('2025-03-19'),
    description: 'قرارداد منقضی‌شده سال ۱۴۰۳',
    createdById: admin.id,
  }})

  // ── 6. CreditRequests — هر پرسنل دقیقاً یک پرونده ────────
  // P1: تأیید‌شده — monthlyLimit روی personnel sync می‌شه
  const cr1 = await db.creditRequest.create({ data: {
    organizationId: org1.id, personnelId: p1.id,
    monthlyLimit: 30_000_000, currentDebt: 5_000_000, remainingInst: 6,
    status: CreditRequestStatus.APPROVED,
    approvedById: admin.id, approvedAt: new Date('2025-03-25'),
    createdById: op1.id,
  }})
  await db.personnel.update({ where: { id: p1.id }, data: { monthlyLimit: 30_000_000, currentDebt: 5_000_000 } })

  // P2: در انتظار بررسی — هنوز اعتبار فعال ندارد
  const cr2 = await db.creditRequest.create({ data: {
    organizationId: org1.id, personnelId: p2.id,
    monthlyLimit: 25_000_000, currentDebt: 0, remainingInst: 0,
    status: CreditRequestStatus.PENDING,
    createdById: op1.id,
  }})

  // P3: تأیید‌شده
  const cr3 = await db.creditRequest.create({ data: {
    organizationId: org1.id, personnelId: p3.id,
    monthlyLimit: 50_000_000, currentDebt: 12_000_000, remainingInst: 3,
    status: CreditRequestStatus.APPROVED,
    approvedById: admin.id, approvedAt: new Date('2025-04-05'),
    createdById: op1.id,
  }})
  await db.personnel.update({ where: { id: p3.id }, data: { monthlyLimit: 50_000_000, currentDebt: 12_000_000 } })

  // P4: رد‌شده — بدهی معوق
  const cr4 = await db.creditRequest.create({ data: {
    organizationId: org1.id, personnelId: p4.id,
    monthlyLimit: 20_000_000, currentDebt: 0, remainingInst: 0,
    status: CreditRequestStatus.REJECTED,
    reviewNote: 'بدهی معوق دارد — نیاز به تسویه قبل از تخصیص اعتبار',
    approvedById: admin.id, approvedAt: new Date('2025-04-02'),
    createdById: op1.id,
  }})

  // P5: در بررسی مالی
  const cr5 = await db.creditRequest.create({ data: {
    organizationId: org1.id, personnelId: p5.id,
    monthlyLimit: 40_000_000, currentDebt: 8_000_000, remainingInst: 4,
    status: CreditRequestStatus.FINANCIAL_REVIEW,
    createdById: op1.id,
  }})

  // P6 (بازنشسته): بدون پرونده اعتباری — نیازی به CreditRequest نیست

  // ── 7. PurchaseRequests + Introductions ─────────────────
  // P1 — خرید تأیید شده، معرفی‌نامه صادر شده
  const pr1 = await db.purchaseRequest.create({ data: {
    organizationId: org1.id, personnelId: p1.id, supplierId: sup1.id,
    creditRequestId: cr1.id, status: PurchaseRequestStatus.DELIVERY_CONFIRMED,
    totalAmount: 30_000_000, downPayment: 5_000_000,
    installmentCount: 6, installmentValue: 4_167_000,
    createdById: op1.id,
  }})

  const intro1 = await db.introduction.create({ data: {
    organizationId: org1.id, personnelId: p1.id, supplierId: sup1.id,
    contractId: contract1.id, purchaseRequestId: pr1.id,
    introNumber: 'INT-1404-0001',
    monthlyLimit: 30_000_000,
    issueDate: new Date('2025-03-26'), expiryDate: new Date('2025-09-26'),
    status: IntroductionStatus.ACTIVE, usedAmount: 5_000_000,
    createdById: admin.id,
  }})

  // P3 — خرید تأیید شده، معرفی‌نامه صادر شده
  const pr2 = await db.purchaseRequest.create({ data: {
    organizationId: org1.id, personnelId: p3.id, supplierId: sup2.id,
    creditRequestId: cr3.id, status: PurchaseRequestStatus.DELIVERY_CONFIRMED,
    totalAmount: 48_000_000, downPayment: 8_000_000,
    installmentCount: 8, installmentValue: 5_000_000,
    createdById: op1.id,
  }})

  const intro2 = await db.introduction.create({ data: {
    organizationId: org1.id, personnelId: p3.id, supplierId: sup2.id,
    contractId: contract2.id, purchaseRequestId: pr2.id,
    introNumber: 'INT-1404-0002',
    monthlyLimit: 50_000_000,
    issueDate: new Date('2025-04-06'), expiryDate: new Date('2025-10-06'),
    status: IntroductionStatus.ACTIVE, usedAmount: 12_000_000,
    createdById: admin.id,
  }})

  // ── 8. PurchaseRequests (pending) ────────────────────
  // P5 — درخواست خرید ثبت کرده (در انتظار تعیین شرایط)
  await db.purchaseRequest.create({ data: {
    organizationId: org1.id, personnelId: p5.id,
    supplierId: sup1.id, creditRequestId: cr5.id,
    requestNote: 'نیاز به خرید لوازم خانگی دارم',
    status: PurchaseRequestStatus.PENDING, createdById: op1.id,
  }})

  // ── 9. Installments ───────────────────────────────────────
  await db.installment.create({ data: {
    organizationId: org1.id, personnelId: p1.id, supplierId: sup1.id,
    introductionId: intro1.id, invoiceNumber: 'INV-R-001',
    invoiceDate: new Date('2025-03-28'),
    totalAmount: 30_000_000, downPayment: 5_000_000,
    remainingAmount: 25_000_000, installmentCount: 6,
    installmentValue: 4_167_000, currentMonth: 2,
    pxdCode: 'PXD-R-001', status: InstallmentStatus.PENDING,
    paidAmount: 4_167_000, createdById: op1.id,
  }})

  await db.installment.create({ data: {
    organizationId: org1.id, personnelId: p3.id, supplierId: sup2.id,
    introductionId: intro2.id, invoiceNumber: 'INV-E-002',
    invoiceDate: new Date('2025-04-08'),
    totalAmount: 48_000_000, downPayment: 8_000_000,
    remainingAmount: 40_000_000, installmentCount: 8,
    installmentValue: 5_000_000, currentMonth: 3,
    pxdCode: 'PXD-E-002', status: InstallmentStatus.PARTIAL,
    paidAmount: 12_000_000, createdById: op1.id,
  }})

  await db.installment.create({ data: {
    organizationId: org1.id, personnelId: p5.id, supplierId: sup1.id,
    introductionId: null, invoiceNumber: 'INV-R-003',
    invoiceDate: new Date('2025-02-15'),
    totalAmount: 20_000_000, downPayment: 0,
    remainingAmount: 20_000_000, installmentCount: 4,
    installmentValue: 5_000_000, currentMonth: 1,
    pxdCode: 'PXD-R-003', status: InstallmentStatus.OVERDUE,
    paidAmount: 0, createdById: op1.id,
  }})

  // ── 10. Expenses ──────────────────────────────────────────
  const expenseData = [
    { title: 'هزینه تبلیغات نوروز ۱۴۰۴', amount: 3_500_000, cat: ExpenseCategory.ADVERTISING, status: ExpenseStatus.APPROVED },
    { title: 'خرید لوازم اداری', amount: 1_200_000, cat: ExpenseCategory.OFFICE, status: ExpenseStatus.PAID },
    { title: 'حقوق کارمند بخش مالی', amount: 15_000_000, cat: ExpenseCategory.SALARY, status: ExpenseStatus.PAID },
    { title: 'اجاره دفتر فروردین', amount: 8_000_000, cat: ExpenseCategory.RENT, status: ExpenseStatus.PENDING },
    { title: 'قبض برق و آب', amount: 950_000, cat: ExpenseCategory.UTILITIES, status: ExpenseStatus.APPROVED },
    { title: 'بیمه ساختمان', amount: 2_400_000, cat: ExpenseCategory.INSURANCE, status: ExpenseStatus.REJECTED },
  ]
  for (const exp of expenseData) {
    await db.expense.create({ data: {
      organizationId: org1.id, title: exp.title, amount: exp.amount,
      category: exp.cat, status: exp.status, expenseDate: new Date('2025-04-15'),
      createdById: op1.id,
      approvedById: exp.status !== ExpenseStatus.PENDING ? admin.id : null,
      approvedAt: exp.status !== ExpenseStatus.PENDING ? new Date('2025-04-16') : null,
    }})
  }

  // ── 11. Promotions ────────────────────────────────────────
  await db.promotion.create({ data: {
    organizationId: org1.id, code: 'PROMO-1404-001',
    title: 'کمپین نوروز ۱۴۰۴', type: PromotionType.DIGITAL,
    channel: PromotionChannel.INSTAGRAM, status: PromotionStatus.COMPLETED,
    budget: 10_000_000, spentAmount: 9_500_000,
    startDate: new Date('2025-03-15'), endDate: new Date('2025-04-15'),
    targetAudience: 'کارکنان سازمان', expectedROI: 20.0, actualROI: 18.5,
    description: 'کمپین تخفیف نوروزی برای اعضای تعاونی', createdById: admin.id,
  }})

  await db.promotion.create({ data: {
    organizationId: org1.id, code: 'PROMO-1404-002',
    title: 'تبلیغات پیامکی خرداد', type: PromotionType.DIGITAL,
    channel: PromotionChannel.SMS, status: PromotionStatus.ACTIVE,
    budget: 5_000_000, spentAmount: 2_000_000,
    startDate: new Date('2025-05-01'), endDate: new Date('2025-05-31'),
    targetAudience: 'کارکنان با اعتبار فعال', expectedROI: 15.0, createdById: admin.id,
  }})

  // ── 12. Notifications ─────────────────────────────────────
  await db.notification.createMany({ data: [
    { userId: admin.id, type: NotificationType.INSTALLMENT_DUE, title: 'قسط سررسید شد', message: 'قسط رضا کریمی برای فروشگاه رفاه فردا سررسید می‌شود', priority: NotificationPriority.HIGH },
    { userId: op1.id, type: NotificationType.CREDIT_REQUEST_APPROVED, title: 'درخواست اعتبار تأیید شد', message: 'درخواست اعتبار امیر نجفی توسط مدیر تأیید شد', priority: NotificationPriority.NORMAL },
    { userId: admin.id, type: NotificationType.CONTRACT_EXPIRING, title: 'قرارداد در حال انقضا', message: 'قرارداد الکترونیک پارس ۳۰ روز دیگر منقضی می‌شود', priority: NotificationPriority.NORMAL },
    { userId: op1.id, type: NotificationType.INSTALLMENT_OVERDUE, title: 'قسط معوق', message: 'قسط داود صادقی ۱ ماه است پرداخت نشده', priority: NotificationPriority.URGENT },
  ]})

  // ── 13. SystemSettings ────────────────────────────────────
  for (const s of [
    { key: 'max_installment_months', value: '12', label: 'حداکثر تعداد اقساط', group: 'credit', type: 'number' },
    { key: 'default_commission_rate', value: '3.5', label: 'نرخ کارمزد پیش‌فرض', group: 'credit', type: 'number' },
    { key: 'organization_name', value: 'تعاونی مصرف کارکنان شرکت گاز خراسان رضوی', label: 'نام سازمان', group: 'general', type: 'text' },
    { key: 'support_phone', value: '05138221100', label: 'تلفن پشتیبانی', group: 'general', type: 'text' },
    { key: 'intro_validity_days', value: '180', label: 'اعتبار معرفی‌نامه (روز)', group: 'credit', type: 'number' },
  ]) {
    await db.systemSetting.upsert({ where: { key: s.key }, update: {}, create: s })
  }

  // ── 14. ActivityLogs ──────────────────────────────────────
  await db.activityLog.createMany({ data: [
    { userId: admin.id, userEmail: 'admin@etebar.local', action: 'CREATE', entity: 'Personnel', entityId: p1.id, description: 'ایجاد پرسنل رضا کریمی' },
    { userId: admin.id, userEmail: 'admin@etebar.local', action: 'APPROVE', entity: 'CreditRequest', entityId: cr1.id, description: 'تأیید پرونده اعتباری رضا کریمی — سقف ۳۰,۰۰۰,۰۰۰ ریال' },
    { userId: admin.id, userEmail: 'admin@etebar.local', action: 'APPROVE', entity: 'CreditRequest', entityId: cr3.id, description: 'تأیید پرونده اعتباری امیر نجفی — سقف ۵۰,۰۰۰,۰۰۰ ریال' },
    { userId: admin.id, userEmail: 'admin@etebar.local', action: 'CREATE', entity: 'Contract', entityId: contract1.id, description: 'ایجاد قرارداد با فروشگاه رفاه' },
  ]})

  console.log('✅ Seed complete!')
  console.log('')
  console.log('   پرسنل:')
  console.log('   P1 رضا کریمی       → اعتبار APPROVED  ۳۰,۰۰۰,۰۰۰ ریال')
  console.log('   P2 مریم حسینی       → اعتبار PENDING   (بدون سقف فعال)')
  console.log('   P3 امیر نجفی        → اعتبار APPROVED  ۵۰,۰۰۰,۰۰۰ ریال')
  console.log('   P4 زهرا موسوی       → اعتبار REJECTED  (بدون سقف فعال)')
  console.log('   P5 داود صادقی       → اعتبار FINANCIAL_REVIEW')
  console.log('   P6 سمیرا احمدی      → بازنشسته، بدون پرونده اعتباری')
  console.log('')
  console.log('   🔑 Login: admin@etebar.local / 123456')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
