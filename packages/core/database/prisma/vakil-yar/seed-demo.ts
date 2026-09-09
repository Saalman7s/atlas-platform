// seed-demo — داده‌ی «نمایش به کارفرما» برای مؤسسه‌ی A.
//
// چرا جدا از seed.ts؟ آن یکی seed *تست* است (حداقل رکورد برای اثبات مرز تنانت) و
// نام‌هایش عمداً بی‌معنا است. این یکی داده‌ی *ارائه* است: پرونده و موکل و جلسه‌ی
// باورپذیر تا صفحات واقعی در جلسه‌ی تحویل خالی به‌نظر نرسند.
//
// ⚠️ هرگز روی production اجرا نشود. کاربران و مؤسسه را دست نمی‌زند (لاگین سالم می‌ماند)،
// فقط داده‌ی عملیاتی مؤسسه‌ی A را پاک و از نو می‌سازد.
//
// اجرا: pnpm --filter @atlas/database db:seed:demo:vakil-yar
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, CaseStatus, CaseType, RoleKey, TransactionType } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

/**
 * تاریخ را به وقت تهران تفسیر می‌کند.
 * بدون افست صریح، Node رشته‌ی بدون timezone را در وقت محلیِ کانتینر (UTC) می‌خواند و
 * ساعت جلسه‌ی «۱۰:۰۰» در UI به «۱۳:۳۰» تبدیل می‌شود.
 */
const d = (iso: string) => new Date(iso.includes('T') ? `${iso}+03:30` : `${iso}T09:00:00+03:30`)

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-demo روی production اجرا نمی‌شود.')
  }

  const tenant = await db.tenant.findFirst({ where: { slug: 'sample' } })
  if (!tenant) throw new Error('مؤسسه‌ی نمونه پیدا نشد — اول db:seed:vakil-yar را اجرا کن.')

  const memberships = await db.membership.findMany({
    where: { tenantId: tenant.id },
    include: { user: true },
  })
  const byMobile = (m: string) => {
    const found = memberships.find((x) => x.user.mobile === m)
    if (!found) throw new Error(`عضویت ${m} پیدا نشد — اول db:seed:vakil-yar را اجرا کن.`)
    return found
  }

  const supervisor = byMobile('09120000006') // سرپرست حرفه‌ای — کاربر اصلی نمایش
  const traineeA = byMobile('09120000001')   // کارآموز پایه
  const traineeB = byMobile('09120000002')   // کارآموز حرفه‌ای
  const independent = byMobile('09120000004') // وکیل مستقل حرفه‌ای

  // نام‌های واقعی برای جلسه‌ی ارائه — موبایل و نقش دست‌نخورده می‌مانند (همان‌هایی که در
  // TASKS.md مستند شده‌اند و لاگین با آن‌هاست). با اجرای دوباره‌ی db:seed:vakil-yar
  // نام‌ها به برچسب نقش برمی‌گردند.
  const DEMO_NAMES: Record<string, string> = {
    '09120000001': 'علی نوروزی',
    '09120000002': 'مریم سلطانی',
    '09120000003': 'امیر تقوی',
    '09120000004': 'فاطمه رحیمی',
    '09120000005': 'زهرا کاظمی',
    '09120000006': 'سیدمحمد حسینی',
  }
  console.log('🧑\u200d⚖️ نام‌های نمایشی…')
  for (const [mobile, fullName] of Object.entries(DEMO_NAMES)) {
    await db.user.updateMany({ where: { mobile }, data: { fullName } })
  }

  console.log('🧹 پاک‌کردن داده‌ی عملیاتی قبلی مؤسسه‌ی A…')
  await db.transaction.deleteMany({ where: { tenantId: tenant.id } })
  await db.courtSession.deleteMany({ where: { tenantId: tenant.id } })
  await db.case.deleteMany({ where: { tenantId: tenant.id } })
  await db.client.deleteMany({ where: { tenantId: tenant.id } })
  await db.checklistItem.deleteMany({ where: { tenantId: tenant.id } })
  await db.letterhead.deleteMany({ where: { tenantId: tenant.id } })

  console.log('👥 موکلین…')
  const clients = await Promise.all(
    [
      { fullName: 'شرکت پترو صنعت خراسان', mobile: '09151112233', nationalCode: '10380123456', address: 'مشهد، شهرک صنعتی توس، فاز ۲', note: 'شخص حقوقی — مکاتبات از طریق مدیر حقوقی' },
      { fullName: 'رضا محمودی', mobile: '09151234567', nationalCode: '0923456789', address: 'مشهد، بلوار وکیل‌آباد، کوچه ۱۲' },
      { fullName: 'سمیه اکبری', mobile: '09359876543', nationalCode: '0944445566', address: 'مشهد، بلوار سجاد' },
      { fullName: 'مؤسسه‌ی عمران توس', mobile: '05137654321', nationalCode: '10389876543', address: 'تهران، خیابان ولیعصر' },
      { fullName: 'مهدی زمانی', mobile: '09123334455', nationalCode: '0012345678', address: 'تهران، سعادت‌آباد' },
      { fullName: 'حسین قربانی', mobile: '09153337788', nationalCode: '0937778899', address: 'مشهد، احمدآباد' },
    ].map((c) => db.client.create({ data: { tenantId: tenant.id, ...c } })),
  )
  const [petro, mahmoudi, akbari, omran, zamani, ghorbani] = clients

  console.log('📁 پرونده‌ها…')
  const caseRows = [
    {
      clientId: petro.id, ownerMembershipId: supervisor.id, assignedMembershipId: traineeA.id,
      caseNumber: '1405099873400123', branch: 'شعبه ۱۴', court: 'دادگاه عمومی حقوقی مشهد',
      caseType: CaseType.CIVIL, opposingParty: 'شرکت آریا پلیمر', subject: 'مطالبه‌ی وجه چک',
      status: CaseStatus.OPEN, filedAt: d('2026-06-02'), nextSessionAt: d('2026-09-14T10:00:00'),
    },
    {
      clientId: mahmoudi.id, ownerMembershipId: supervisor.id, assignedMembershipId: traineeB.id,
      caseNumber: '1404099873400456', branch: 'شعبه ۷ بازپرسی', court: 'دادسرای عمومی و انقلاب مشهد',
      caseType: CaseType.CRIMINAL, opposingParty: 'علی صادقی', subject: 'تصرف عدوانی ملک مسکونی',
      status: CaseStatus.IN_COURT, filedAt: d('2025-11-18'), nextSessionAt: d('2026-09-16T09:30:00'),
    },
    {
      clientId: akbari.id, ownerMembershipId: independent.id,
      caseNumber: '1404099873400789', branch: 'شعبه ۳', court: 'دادگاه خانواده مشهد',
      caseType: CaseType.FAMILY, opposingParty: 'همسر (خوانده)', subject: 'مطالبه‌ی مهریه و نفقه',
      status: CaseStatus.CLOSED_SETTLED, filedAt: d('2025-08-10'), closedAt: d('2026-05-21'),
    },
    {
      clientId: omran.id, ownerMembershipId: supervisor.id, assignedMembershipId: traineeB.id,
      caseNumber: '1405099873400221', branch: 'شعبه ۲۱', court: 'دادگاه عمومی حقوقی تهران',
      caseType: CaseType.COMMERCIAL, opposingParty: 'شرکت ساختمانی البرز', subject: 'فسخ قرارداد پیمانکاری',
      status: CaseStatus.IN_PROGRESS, filedAt: d('2026-07-05'), nextSessionAt: d('2026-09-23T11:00:00'),
    },
    {
      clientId: zamani.id, ownerMembershipId: independent.id,
      caseNumber: '1403099873400334', branch: 'شعبه ۴۵', court: 'دیوان عدالت اداری',
      caseType: CaseType.LABOR, opposingParty: 'اداره کل تعاون، کار و رفاه اجتماعی', subject: 'اعتراض به رأی هیأت تشخیص اداره کار',
      status: CaseStatus.CLOSED_WON, filedAt: d('2024-10-02'), closedAt: d('2026-02-14'),
    },
    {
      clientId: ghorbani.id, ownerMembershipId: supervisor.id, assignedMembershipId: traineeA.id,
      caseNumber: '1405099873400567', branch: 'شعبه ۹', court: 'دادگاه عمومی حقوقی مشهد',
      caseType: CaseType.CIVIL, opposingParty: 'مهدی رجبی', subject: 'الزام به تنظیم سند رسمی',
      status: CaseStatus.OPEN, filedAt: d('2026-08-19'), nextSessionAt: d('2026-09-19T08:30:00'),
    },
  ]
  const cases = await Promise.all(
    caseRows.map((c) => db.case.create({ data: { tenantId: tenant.id, ...c } })),
  )
  const [cheque, tasarrof, mehrieh, peymankari, kar, sanad] = cases

  console.log('⚖️  جلسات دادگاه…')
  await db.courtSession.createMany({
    data: [
      { tenantId: tenant.id, caseId: cheque.id, sessionAt: d('2026-09-14T10:00:00'), location: 'مجتمع قضایی شهید مدرس — شعبه ۱۴', note: 'جلسه‌ی رسیدگی — ارائه‌ی اصل چک و گواهی عدم پرداخت' },
      { tenantId: tenant.id, caseId: tasarrof.id, sessionAt: d('2026-09-16T09:30:00'), location: 'مجتمع قضایی امام خمینی — شعبه ۷ بازپرسی', note: 'تحقیقات مقدماتی — حضور شهود' },
      { tenantId: tenant.id, caseId: sanad.id, sessionAt: d('2026-09-19T08:30:00'), location: 'مجتمع قضایی شهید مدرس — شعبه ۹', note: 'اولین جلسه‌ی دادرسی' },
      { tenantId: tenant.id, caseId: peymankari.id, sessionAt: d('2026-09-23T11:00:00'), location: 'مجتمع قضایی شهید بهشتی تهران — شعبه ۲۱', note: 'رسیدگی به ایرادات خوانده' },
      { tenantId: tenant.id, caseId: cheque.id, sessionAt: d('2026-08-12T10:30:00'), location: 'مجتمع قضایی شهید مدرس — شعبه ۱۴', note: 'جلسه‌ی اول — تبادل لوایح', reminderSent: true },
      { tenantId: tenant.id, caseId: mehrieh.id, sessionAt: d('2026-05-21T09:00:00'), location: 'مجتمع قضایی خانواده — شعبه ۳', note: 'ختم رسیدگی با سازش طرفین', reminderSent: true },
    ],
  })

  console.log('💰 تراکنش‌های مالی…')
  await db.transaction.createMany({
    data: [
      { tenantId: tenant.id, membershipId: supervisor.id, caseId: cheque.id, type: TransactionType.INCOME, amount: 180_000_000, description: 'حق‌الوکاله مرحله‌ی بدوی — شرکت پترو صنعت خراسان', occurredAt: d('2026-09-09') },
      { tenantId: tenant.id, membershipId: supervisor.id, caseId: tasarrof.id, type: TransactionType.EXPENSE, amount: 12_400_000, description: 'هزینه‌ی دادرسی', occurredAt: d('2026-09-08') },
      { tenantId: tenant.id, membershipId: independent.id, caseId: mehrieh.id, type: TransactionType.INCOME, amount: 45_000_000, description: 'علی‌الحساب موکل', occurredAt: d('2026-09-06') },
      { tenantId: tenant.id, membershipId: supervisor.id, type: TransactionType.EXPENSE, amount: 65_000_000, description: 'اجاره‌ی دفتر — شهریور', occurredAt: d('2026-09-03') },
      { tenantId: tenant.id, membershipId: supervisor.id, type: TransactionType.EXPENSE, amount: 48_000_000, description: 'حقوق کارآموزان — شهریور', occurredAt: d('2026-09-01') },
      { tenantId: tenant.id, membershipId: supervisor.id, caseId: peymankari.id, type: TransactionType.INCOME, amount: 220_000_000, description: 'حق‌الوکاله مرحله‌ی تجدیدنظر — مؤسسه‌ی عمران توس', occurredAt: d('2026-08-30') },
      { tenantId: tenant.id, membershipId: supervisor.id, caseId: sanad.id, type: TransactionType.EXPENSE, amount: 30_000_000, description: 'هزینه‌ی کارشناسی رسمی', occurredAt: d('2026-08-27') },
      { tenantId: tenant.id, membershipId: independent.id, caseId: kar.id, type: TransactionType.INCOME, amount: 95_000_000, description: 'حق‌الوکاله دیوان عدالت اداری', occurredAt: d('2026-08-20') },
    ],
  })

  console.log('✅ چک‌لیست اقدامات…')
  await db.checklistItem.createMany({
    data: [
      { tenantId: tenant.id, membershipId: traineeA.id, title: 'تهیه‌ی رونوشت مصدق سند مالکیت — پرونده‌ی الزام به تنظیم سند', dueDate: d('2026-09-05'), done: true },
      { tenantId: tenant.id, membershipId: traineeA.id, title: 'ثبت دادخواست در سامانه‌ی ثنا', dueDate: d('2026-09-07'), done: true },
      { tenantId: tenant.id, membershipId: traineeB.id, title: 'پیگیری ابلاغ اوراق قضایی — شعبه ۷', dueDate: d('2026-09-09'), done: true },
      { tenantId: tenant.id, membershipId: traineeB.id, title: 'تنظیم لایحه‌ی دفاعیه — پرونده‌ی تصرف عدوانی', dueDate: d('2026-09-11'), done: false },
      { tenantId: tenant.id, membershipId: traineeA.id, title: 'اخذ گواهی عدم حضور خوانده', dueDate: d('2026-09-02'), done: false },
      { tenantId: tenant.id, membershipId: traineeB.id, title: 'تنظیم صورت‌جلسه‌ی سازش', dueDate: d('2026-09-15'), done: false },
      { tenantId: tenant.id, membershipId: supervisor.id, title: 'بازبینی لایحه‌ی کارآموزان پیش از ثبت', dueDate: d('2026-09-12'), done: false },
    ],
  })

  console.log('📄 سربرگ پیش‌فرض…')
  await db.letterhead.create({
    data: { tenantId: tenant.id, membershipId: supervisor.id, name: 'سربرگ رسمی دفتر', fileUrl: '/media/app/letterhead-default.png', isDefault: true },
  })

  console.log('📚 بانک قوانین (نمونه — منبع نهایی از کارفرما)…')
  await db.lawReference.deleteMany({})
  await db.lawReference.createMany({
    data: [
      { title: 'قانون مدنی — ماده ۱۰', code: '۱۰', category: 'قانون مدنی', content: 'قراردادهای خصوصی نسبت به کسانی که آن را منعقد نموده‌اند در صورتی که مخالف صریح قانون نباشد نافذ است.' },
      { title: 'قانون آیین دادرسی مدنی — ماده ۵۱', code: '۵۱', category: 'آیین دادرسی مدنی', content: 'دادخواست باید به زبان فارسی و در برگ‌های چاپی مخصوص نوشته شود و حاوی نکات مقرر قانونی باشد.' },
      { title: 'قانون تجارت — ماده ۳۱۰', code: '۳۱۰', category: 'قانون تجارت', content: 'چک نوشته‌ای است که به موجب آن صادرکننده وجوهی را که نزد محال‌علیه دارد کلاً یا بعضاً مسترد یا به دیگری واگذار می‌نماید.' },
      { title: 'قانون مجازات اسلامی — ماده ۶۹۰', code: '۶۹۰', category: 'مجازات اسلامی', content: 'مجازات تصرف عدوانی، مزاحمت و ممانعت از حق نسبت به اموال غیرمنقول.' },
    ],
  })

  console.log('🪪 رزومه‌ی منتشرشده برای سرپرست…')
  const specialties = await db.specialty.findMany({ where: { key: { in: ['civil', 'real_estate', 'check_commercial_instruments'] } } })
  // اسلاگ رزومه‌های موجود هم با نام واقعی هماهنگ شود — وگرنه آدرس عمومی، برچسب نقش می‌ماند
  await db.lawyerProfile.updateMany({ where: { slug: 'وکیل-مستقل-پایه' }, data: { slug: 'امیر-تقوی' } })
  await db.lawyerProfile.updateMany({ where: { slug: 'کارآموز-پایه' }, data: { slug: 'علی-نوروزی' } })
  await db.lawyerProfile.updateMany({ where: { slug: 'سرپرست-حرفه‌ای' }, data: { slug: 'سیدمحمد-حسینی' } })

  const existing = await db.lawyerProfile.findUnique({ where: { userId: supervisor.userId } })
  if (!existing) {
    const profile = await db.lawyerProfile.create({
      data: {
        userId: supervisor.userId,
        slug: 'سیدمحمد-حسینی',
        bio: 'وکیل پایه یک دادگستری با تمرکز بر دعاوی حقوقی، ملکی و اسناد تجاری. مدیر مؤسسه‌ی حقوقی نمونه در مشهد و سرپرست تیمی از وکلای کارآموز.',
        city: 'مشهد', province: 'خراسان رضوی',
        barAssociation: 'کانون وکلای دادگستری خراسان', licenseNumber: '12345', licenseVerified: true,
        practiceStartYear: 1391,
        serviceMethods: ['IN_PERSON', 'PHONE', 'ONLINE'],
        officeAddress: 'مشهد، بلوار سجاد، ساختمان وکلا، طبقه ۳، واحد ۷',
        workingHours: 'شنبه تا چهارشنبه، ۹ تا ۱۷',
        contactPhone: '05137600000',
        caseHighlights: 'وصول مطالبات ناشی از اسناد تجاری برای چند شرکت تولیدی · الزام به تنظیم سند رسمی در پرونده‌های ملکی · دفاع در دعاوی تصرف عدوانی. (بدون ذکر هیچ اطلاعات هویتی از موکلین)',
        status: 'PUBLISHED', publishedAt: new Date(),
        specialties: { connect: specialties.map((s) => ({ id: s.id })) },
      },
    })
    await db.lawyerEducation.createMany({
      data: [
        { profileId: profile.id, degree: 'کارشناسی ارشد', fieldOfStudy: 'حقوق خصوصی', institution: 'دانشگاه فردوسی مشهد', graduationYear: 1390 },
        { profileId: profile.id, degree: 'کارشناسی', fieldOfStudy: 'حقوق', institution: 'دانشگاه فردوسی مشهد', graduationYear: 1387 },
      ],
    })
    await db.lawyerWorkExperience.createMany({
      data: [
        { profileId: profile.id, title: 'وکیل پایه یک دادگستری', organization: 'مؤسسه‌ی حقوقی نمونه', startYear: 1395, description: 'مدیریت پرونده‌های حقوقی و ملکی و سرپرستی وکلای کارآموز' },
        { profileId: profile.id, title: 'وکیل پایه دو', organization: 'دفتر وکالت مستقل', startYear: 1391, endYear: 1395 },
      ],
    })
  }

  console.log('✅ داده‌ی نمایش آماده شد — ۶ موکل، ۶ پرونده، ۶ جلسه، ۸ تراکنش، ۷ اقدام، رزومه‌ی منتشرشده.')
  console.log('   ورود: 09120000006 (سیدمحمد حسینی — سرپرست حرفه‌ای) · رمز 123456')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
