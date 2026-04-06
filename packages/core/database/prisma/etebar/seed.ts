import bcrypt from 'bcryptjs'
import {
  PrismaClient,
  Role, OrganizationType, Gender, EmploymentType, PersonnelStatus,
  ContractType, ContractStatus, CreditRequestStatus, IntroductionStatus,
  InstallmentStatus, ExpenseCategory, ExpenseStatus, NotificationType,
  NotificationPriority, PromotionType, PromotionChannel, PromotionStatus,
} from '@prisma/etebar-client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // cleanup before seed (idempotent)
  await db.$executeRawUnsafe('TRUNCATE TABLE "Promotion","Expense","Installment","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization" RESTART IDENTITY CASCADE')

  const password = await bcrypt.hash('123456', 10)

  // ── 1. Organizations ──────────────────────────────────────
  const org1 = await db.organization.upsert({
    where: { code: 'KSR-GAS' },
    update: {},
    create: {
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

  const org2 = await db.organization.upsert({
    where: { code: 'TECH-001' },
    update: {},
    create: {
      code: 'TECH-001',
      name: 'شرکت فناوری آینده',
      type: OrganizationType.PRIVATE,
      address: 'تهران، خیابان ولیعصر، پلاک ۱۲۵',
      phone: '02188001234',
    },
  })

  // ── 2. Users ──────────────────────────────────────────────
  const admin = await db.user.upsert({
    where: { email: 'admin@etebar.local' },
    update: {},
    create: {
      email: 'admin@etebar.local',
      name: 'مدیر سیستم',
      phone: '09120000000',
      password,
      role: Role.SUPER_ADMIN,
    },
  })

  const op1 = await db.user.upsert({
    where: { email: 'ali.ahmadi@etebar.local' },
    update: {},
    create: {
      email: 'ali.ahmadi@etebar.local',
      name: 'علی احمدی',
      phone: '09121001001',
      password,
      role: Role.OPERATOR,
      organizationId: org1.id,
    },
  })

  await db.user.upsert({
    where: { email: 'fatemeh.rezaei@etebar.local' },
    update: {},
    create: {
      email: 'fatemeh.rezaei@etebar.local',
      name: 'فاطمه رضایی',
      phone: '09132002002',
      password,
      role: Role.ADMIN,
      organizationId: org2.id,
    },
  })

  const supUser = await db.user.upsert({
    where: { email: 'supplier@etebar.local' },
    update: {},
    create: {
      email: 'supplier@etebar.local',
      name: 'حسین محمدی',
      phone: '09153003003',
      password,
      role: Role.SUPPLIER,
    },
  })

  // ── 3. Suppliers ──────────────────────────────────────────
  const sup1 = await db.supplier.upsert({
    where: { organizationId_code: { organizationId: org1.id, code: 'SUP-REFAH' } },
    update: {},
    create: {
      code: 'SUP-REFAH',
      name: 'فروشگاه زنجیره‌ای رفاه',
      category: 'لوازم خانگی',
      phone: '05138450000',
      mobile: '09151000001',
      address: 'مشهد، بلوار وکیل‌آباد، پلاک ۸۷',
      city: 'مشهد',
      province: 'خراسان رضوی',
      ownerName: 'محمد رضایی',
      organizationId: org1.id,
    },
  })

  const sup2 = await db.supplier.upsert({
    where: { organizationId_code: { organizationId: org1.id, code: 'SUP-ELEC' } },
    update: {},
    create: {
      code: 'SUP-ELEC',
      name: 'الکترونیک پارس',
      category: 'الکترونیک',
      phone: '05138770000',
      mobile: '09151000002',
      address: 'مشهد، خیابان احمدآباد، پلاک ۲۰',
      city: 'مشهد',
      province: 'خراسان رضوی',
      ownerName: 'رضا کریمی',
      organizationId: org1.id,
    },
  })

  const existSup3 = await db.supplier.findFirst({ where: { code: 'SUP-FOOD', organizationId: null } })
  const sup3 = existSup3 ?? await db.supplier.create({
    data: {
      code: 'SUP-FOOD',
      name: 'سوپرمارکت حافظ',
      category: 'مواد غذایی',
      phone: '05137650000',
      mobile: '09151000003',
      address: 'مشهد، خیابان طبرسی',
      city: 'مشهد',
      province: 'خراسان رضوی',
    },
  })

  // ── 4. Personnel ──────────────────────────────────────────
  const personnelData = [
    { code: 'P001', nc: '0851234567', fn: 'رضا', ln: 'کریمی', mobile: '09151111111', dept: 'مالی', pos: 'کارشناس حسابداری', limit: 30_000_000, debt: 5_000_000, status: PersonnelStatus.ACTIVE },
    { code: 'P002', nc: '0852345678', fn: 'مریم', ln: 'حسینی', mobile: '09152222222', dept: 'اداری', pos: 'مسئول دفتر', limit: 25_000_000, debt: 0, status: PersonnelStatus.ACTIVE, gender: Gender.FEMALE },
    { code: 'P003', nc: '0853456789', fn: 'امیر', ln: 'نجفی', mobile: '09153333333', dept: 'فنی', pos: 'مهندس گاز', limit: 50_000_000, debt: 12_000_000, status: PersonnelStatus.ACTIVE },
    { code: 'P004', nc: '0854567890', fn: 'زهرا', ln: 'موسوی', mobile: '09154444444', dept: 'بازرگانی', pos: 'کارشناس خرید', limit: 20_000_000, debt: 0, status: PersonnelStatus.ACTIVE, gender: Gender.FEMALE },
    { code: 'P005', nc: '0855678901', fn: 'داود', ln: 'صادقی', mobile: '09155555555', dept: 'عملیات', pos: 'سرپرست شیفت', limit: 40_000_000, debt: 8_000_000, status: PersonnelStatus.ACTIVE },
    { code: 'P006', nc: '0856789012', fn: 'سمیرا', ln: 'احمدی', mobile: '09156666666', dept: 'منابع انسانی', pos: 'کارشناس HR', limit: 20_000_000, debt: 0, status: PersonnelStatus.INACTIVE, gender: Gender.FEMALE },
  ]

  const createdPersonnel = []
  for (const p of personnelData) {
    const person = await db.personnel.upsert({
      where: { organizationId_nationalCode: { nationalCode: p.nc, organizationId: org1.id } },
      update: {},
      create: {
        organizationId: org1.id,
        personnelCode: p.code,
        nationalCode: p.nc,
        firstName: p.fn,
        lastName: p.ln,
        gender: p.gender ?? Gender.MALE,
        mobile: p.mobile,
        department: p.dept,
        position: p.pos,
        employmentType: EmploymentType.PERMANENT,
        employmentDate: new Date('2020-03-01'),
        city: 'مشهد',
        province: 'خراسان رضوی',
        status: p.status,
        monthlyLimit: p.limit,
        currentDebt: p.debt,
        createdById: admin.id,
      },
    })
    createdPersonnel.push(person)
  }

  // ── 5. Contracts ──────────────────────────────────────────
  const contract1 = await db.contract.upsert({
    where: { organizationId_contractNumber: { organizationId: org1.id, contractNumber: 'CNT-1404-001' } },
    update: {},
    create: {
      organizationId: org1.id,
      supplierId: sup1.id,
      contractNumber: 'CNT-1404-001',
      title: 'قرارداد همکاری فروشگاه رفاه - تسهیلات رفاهی',
      type: ContractType.FACILITATION,
      status: ContractStatus.ACTIVE,
      startDate: new Date('2025-03-20'),
      endDate: new Date('2026-03-19'),
      description: 'پرداخت اقساط حداکثر ۱۲ ماهه، کارمزد ماهانه ۱.۵٪', // جایگزین terms
      createdById: admin.id,
    },
  })

  const contract2 = await db.contract.upsert({
    where: { organizationId_contractNumber: { organizationId: org1.id, contractNumber: 'CNT-1404-002' } },
    update: {},
    create: {
      organizationId: org1.id,
      supplierId: sup2.id,
      contractNumber: 'CNT-1404-002',
      title: 'قرارداد تبلیغاتی الکترونیک پارس',
      type: ContractType.ADVERTISING,
      status: ContractStatus.ACTIVE,
      startDate: new Date('2025-03-20'),
      endDate: new Date('2026-03-19'),
      // ❌ حذف شد: advertisingFee (در schema نیست)
      // ❌ حذف شد: maxMonthlyCredit (در schema نیست)
      description: 'قرارداد تبلیغاتی', // یا هر توضیحی که می‌خواهید
      createdById: admin.id,
    },
  })

  await db.contract.upsert({
    where: { organizationId_contractNumber: { organizationId: org1.id, contractNumber: 'CNT-1403-010' } },
    update: {},
    create: {
      organizationId: org1.id,
      supplierId: sup3.id,
      contractNumber: 'CNT-1403-010',
      title: 'قرارداد سوپرمارکت حافظ - سال ۱۴۰۳',
      type: ContractType.FACILITATION,
      status: ContractStatus.EXPIRED,
      startDate: new Date('2024-03-20'),
      endDate: new Date('2025-03-19'),
      // ❌ حذف شد: fixedFee
      // ❌ حذف شد: maxMonthlyCredit
      description: 'قرارداد سال ۱۴۰۳',
      createdById: admin.id,
    },
  })

  // ── 6. CreditRequests ─────────────────────────────────────
  const cr1 = await db.creditRequest.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[0].id,
      supplierId: sup1.id,
      monthlyLimit: 5_000_000,
      currentDebt: 5_000_000,
      remainingInst: 6,
      status: CreditRequestStatus.APPROVED,
      approvedById: admin.id,
      approvedAt: new Date('2025-04-01'),
      createdById: op1.id,
    },
  })

  const cr2 = await db.creditRequest.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[2].id,
      supplierId: sup2.id,
      monthlyLimit: 6_000_000,
      currentDebt: 12_000_000,
      remainingInst: 3,
      status: CreditRequestStatus.APPROVED,
      approvedById: admin.id,
      approvedAt: new Date('2025-04-05'),
      createdById: op1.id,
    },
  })

  await db.creditRequest.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[1].id,
      supplierId: sup1.id,
      monthlyLimit: 4_000_000,
      currentDebt: 0,
      remainingInst: 0,
      status: CreditRequestStatus.PENDING,
      createdById: op1.id,
    },
  })

  await db.creditRequest.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[3].id,
      supplierId: sup2.id,
      monthlyLimit: 3_000_000,
      currentDebt: 0,
      remainingInst: 0,
      status: CreditRequestStatus.REJECTED,
      reviewNote: 'بدهی معوق دارد',
      approvedById: admin.id,
      approvedAt: new Date('2025-04-02'),
      createdById: op1.id,
    },
  })

  // ── 7. Introductions ──────────────────────────────────────
  const intro1 = await db.introduction.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[0].id,
      supplierId: sup1.id,
      contractId: contract1.id,
      creditRequestId: cr1.id,
      introNumber: 'INT-1404-0001',
      monthlyLimit: 5_000_000,
      issueDate: new Date('2025-04-02'),
      expiryDate: new Date('2025-10-02'),
      status: IntroductionStatus.ACTIVE,
      usedAmount: 5_000_000,
      createdById: admin.id,
    },
  })

  const intro2 = await db.introduction.create({
    data: {
      organizationId: org1.id,
      personnelId: createdPersonnel[2].id,
      supplierId: sup2.id,
      contractId: contract2.id,
      creditRequestId: cr2.id,
      introNumber: 'INT-1404-0002',
      monthlyLimit: 6_000_000,
      issueDate: new Date('2025-04-06'),
      expiryDate: new Date('2025-10-06'),
      status: IntroductionStatus.ACTIVE,
      usedAmount: 12_000_000,
      createdById: admin.id,
    },
  })

  // ── 8. Installments ───────────────────────────────────────
  const installData = [
    { pCode: 'P004-R-001', personnel: createdPersonnel[0], sup: sup1, intro: intro1, total: 30_000_000, down: 5_000_000, remaining: 25_000_000, count: 6, val: 4_167_000, status: InstallmentStatus.PENDING },
    { pCode: 'P004-R-002', personnel: createdPersonnel[0], sup: sup1, intro: intro1, total: 15_000_000, down: 0, remaining: 15_000_000, count: 3, val: 5_000_000, status: InstallmentStatus.PAID, paid: 15_000_000 },
    { pCode: 'P004-E-003', personnel: createdPersonnel[2], sup: sup2, intro: intro2, total: 48_000_000, down: 8_000_000, remaining: 40_000_000, count: 8, val: 5_000_000, status: InstallmentStatus.PARTIAL, paid: 12_000_000 },
    { pCode: 'P004-R-004', personnel: createdPersonnel[4], sup: sup1, intro: null, total: 20_000_000, down: 0, remaining: 20_000_000, count: 4, val: 5_000_000, status: InstallmentStatus.OVERDUE },
  ]

  for (const ins of installData) {
    await db.installment.create({
      data: {
        organizationId: org1.id,
        personnelId: ins.personnel.id,
        supplierId: ins.sup.id,
        introductionId: ins.intro?.id ?? null,
        invoiceNumber: ins.pCode,
        invoiceDate: new Date('2025-04-10'),
        totalAmount: ins.total,
        downPayment: ins.down,
        remainingAmount: ins.remaining,
        installmentCount: ins.count,
        installmentValue: ins.val,
        currentMonth: 1,
        pxdCode: `PXD-${ins.pCode}`,
        status: ins.status,
        paidAmount: ins.paid ?? 0,
        paidDate: ins.status === InstallmentStatus.PAID ? new Date('2025-05-01') : null,
        createdById: admin.id,
      },
    })
  }

  // ── 9. Expenses ───────────────────────────────────────────
  const expenseData = [
    { title: 'هزینه تبلیغات اینستاگرام', amount: 3_500_000, cat: ExpenseCategory.ADVERTISING, status: ExpenseStatus.APPROVED },
    { title: 'خرید لوازم اداری', amount: 1_200_000, cat: ExpenseCategory.OFFICE, status: ExpenseStatus.PAID },
    { title: 'حقوق کارمند بخش مالی', amount: 15_000_000, cat: ExpenseCategory.SALARY, status: ExpenseStatus.PAID },
    { title: 'اجاره دفتر', amount: 8_000_000, cat: ExpenseCategory.RENT, status: ExpenseStatus.PENDING },
    { title: 'قبض برق و آب', amount: 950_000, cat: ExpenseCategory.UTILITIES, status: ExpenseStatus.APPROVED },
    { title: 'بیمه ساختمان', amount: 2_400_000, cat: ExpenseCategory.INSURANCE, status: ExpenseStatus.REJECTED },
  ]

  for (const exp of expenseData) {
    await db.expense.create({
      data: {
        organizationId: org1.id,
        title: exp.title,
        amount: exp.amount,
        category: exp.cat,
        status: exp.status,
        expenseDate: new Date('2025-04-15'),
        createdById: op1.id,
        approvedById: exp.status !== ExpenseStatus.PENDING ? admin.id : null,
        approvedAt: exp.status !== ExpenseStatus.PENDING ? new Date('2025-04-16') : null,
      },
    })
  }

  // ── 10. Promotions ────────────────────────────────────────
  const promo1 = await db.promotion.create({
    data: {
      organizationId: org1.id,
      code: 'PROMO-1404-001',
      title: 'کمپین نوروز ۱۴۰۴',
      type: PromotionType.DIGITAL,
      channel: PromotionChannel.INSTAGRAM,
      status: PromotionStatus.COMPLETED,
      budget: 10_000_000,
      spentAmount: 9_500_000,
      startDate: new Date('2025-03-15'),
      endDate: new Date('2025-04-15'),
      targetAudience: 'کارکنان سازمان',
      expectedROI: 20.0,
      actualROI: 18.5,
      description: 'کمپین تخفیف نوروزی برای اعضای تعاونی',
      createdById: admin.id,
    },
  })

  await db.promotion.create({
    data: {
      organizationId: org1.id,
      code: 'PROMO-1404-002',
      title: 'تبلیغات پیامکی خرداد',
      type: PromotionType.DIGITAL,
      channel: PromotionChannel.SMS,
      status: PromotionStatus.ACTIVE,
      budget: 5_000_000,
      spentAmount: 2_000_000,
      startDate: new Date('2025-05-01'),
      endDate: new Date('2025-05-31'),
      targetAudience: 'کارکنان با اعتبار فعال',
      expectedROI: 15.0,
      createdById: admin.id,
    },
  })

  // ── 11. Notifications ─────────────────────────────────────
  await db.notification.createMany({
    data: [
      { userId: admin.id, type: NotificationType.INSTALLMENT_DUE, title: 'قسط سررسید شد', message: 'قسط رضا کریمی برای فروشگاه رفاه فردا سررسید می‌شود', priority: NotificationPriority.HIGH },
      { userId: op1.id, type: NotificationType.CREDIT_REQUEST_APPROVED, title: 'درخواست اعتبار تأیید شد', message: 'درخواست اعتبار مریم حسینی توسط مدیر تأیید شد', priority: NotificationPriority.NORMAL },
      { userId: admin.id, type: NotificationType.CONTRACT_EXPIRING, title: 'قرارداد در حال انقضا', message: 'قرارداد الکترونیک پارس ۳۰ روز دیگر منقضی می‌شود', priority: NotificationPriority.NORMAL },
      { userId: op1.id, type: NotificationType.INSTALLMENT_OVERDUE, title: 'قسط معوق', message: 'قسط داود صادقی ۱۵ روز است پرداخت نشده', priority: NotificationPriority.URGENT },
    ],
  })

  // ── 12. SystemSettings ────────────────────────────────────
  const settings = [
    { key: 'max_installment_months', value: '12', label: 'حداکثر تعداد اقساط', group: 'credit', type: 'number' },
    { key: 'default_commission_rate', value: '3.5', label: 'نرخ کارمزد پیش‌فرض', group: 'credit', type: 'number' },
    { key: 'organization_name', value: 'تعاونی مصرف کارکنان شرکت گاز خراسان رضوی', label: 'نام سازمان', group: 'general', type: 'text' },
    { key: 'support_phone', value: '05138221100', label: 'تلفن پشتیبانی', group: 'general', type: 'text' },
    { key: 'intro_validity_days', value: '180', label: 'اعتبار معرفی‌نامه (روز)', group: 'credit', type: 'number' },
  ]

  for (const s of settings) {
    await db.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }

  // ── 13. ActivityLogs ──────────────────────────────────────
  await db.activityLog.createMany({
    data: [
      { userId: admin.id, userEmail: 'admin@etebar.local', action: 'CREATE', entity: 'Personnel', entityId: createdPersonnel[0].id, description: 'ایجاد پرسنل رضا کریمی' },
      { userId: op1.id, userEmail: 'ali.ahmadi@etebar.local', action: 'APPROVE', entity: 'CreditRequest', entityId: cr1.id, description: 'تأیید درخواست اعتبار' },
      { userId: admin.id, userEmail: 'admin@etebar.local', action: 'CREATE', entity: 'Contract', entityId: contract1.id, description: 'ایجاد قرارداد با فروشگاه رفاه' },
    ],
  })

  console.log('✅ Seed complete!')
  console.log('   Organizations: 2 | Users: 4 | Suppliers: 3 | Personnel: 6')
  console.log('   Contracts: 3 | CreditRequests: 4 | Introductions: 2')
  console.log('   Installments: 4 | Expenses: 6 | Promotions: 2')
  console.log('   Notifications: 4 | SystemSettings: 5 | ActivityLogs: 3')
  console.log('')
  console.log('   🔑 Login: admin@etebar.local / 123456')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
