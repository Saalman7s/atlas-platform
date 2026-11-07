// seed-demo-users — پوشش نقش‌ها/حالت‌های محصول برای تست دستی دستی (VKL-M8-1).
//
// چرا جدا از seed.ts و seed-demo.ts؟ آن دو قبلاً اجرا شده‌اند و شش ترکیب roleKey×planKey
// پایه را دارند (۰۹۱۲۰۰۰۰۰۰۱..۰۶) + مؤسسه‌ی دوم + مدیر سامانه. این فایل همان کاربرها را
// *گسترش* می‌دهد (رزومه، تنوع وضعیت اشتراک، داده‌ی عملیاتی) و کاربرهای تازه‌ای که آن دو
// فایل تعریف نکرده بودند را می‌سازد (کارمند STAFF با گرنت‌های مختلف، مدیر سامانه‌ی دوم
// با نقش ADMIN برای بررسی رزومه). پیش‌نیاز: db:seed:vakil-yar و db:seed:demo:vakil-yar.
//
// idempotent: کاربر/عضویت/گرنت با upsert (کلید یکتا)، رزومه و فرزندانش با چک وجود قبل از
// ساخت (رویه‌ی همان الگویی که seed-demo.ts برای پروفایل سرپرست استفاده کرده)، داده‌ی
// عملیاتی تازه (موکل/پرونده) با findFirst قبل از create تا اجرای دوباره رکورد تکراری
// نسازد.
//
// ⚠️ هرگز روی production اجرا نشود — همان قاعده‌ی seed-demo.ts.
//
// اجرا: pnpm --filter @atlas/database db:seed:demo-users:vakil-yar
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  RoleKey,
  PlatformRole,
  ProfileReviewAction,
  PostStatus,
  CaseType,
  CaseStatus,
  TransactionType,
} from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

/** تاریخ را به وقت تهران تفسیر می‌کند — همان الگوی seed-demo.ts */
const d = (iso: string) => new Date(iso.includes('T') ? `${iso}+03:30` : `${iso}T09:00:00+03:30`)

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-demo-users روی production اجرا نمی‌شود.')
  }

  const tenant = await db.tenant.findFirst({ where: { slug: 'sample' } })
  if (!tenant) throw new Error('مؤسسه‌ی نمونه پیدا نشد — اول db:seed:vakil-yar را اجرا کن.')

  const password = await bcrypt.hash('123456', 10)

  const memberships = await db.membership.findMany({
    where: { tenantId: tenant.id },
    include: { user: true },
  })
  const byMobile = (m: string) => {
    const found = memberships.find((x) => x.user.mobile === m)
    if (!found) throw new Error(`عضویت ${m} پیدا نشد — اول db:seed:vakil-yar را اجرا کن.`)
    return found
  }

  const traineeBasic = byMobile('09120000001') // علی نوروزی
  const traineeGolden = byMobile('09120000002') // مریم سلطانی
  const independentBasic = byMobile('09120000003') // امیر تقوی
  const independentGolden = byMobile('09120000004') // فاطمه رحیمی
  const supervisorBasic = byMobile('09120000005') // زهرا کاظمی
  const supervisorGolden = byMobile('09120000006') // سیدمحمد حسینی

  // ── نام‌های واقعی برای کاربرهایی که seed.ts با برچسب نقش ساخته (۰۹۱۲۰۰۰۰۰۰۰ و
  // ۰۹۱۲۹۹۹۹۹۹۹) — همان قاعده‌ی DEMO_NAMES در seed-demo.ts، اینجا برای تکمیل آن ────────
  console.log('🧑‍⚖️ نام‌های نمایشی تکمیلی…')
  await db.user.updateMany({ where: { mobile: '09120000000' }, data: { fullName: 'رضا امیری' } })
  await db.user.updateMany({ where: { mobile: '09129999999' }, data: { fullName: 'سارا موسوی' } })

  const superAdminUser = await db.user.findUniqueOrThrow({ where: { mobile: '09120000000' } })

  // ── مدیر سامانه‌ی دوم با نقش ADMIN — بررسی/تأیید/رد رزومه (پیش‌فرض نقش ADMIN طبق
  // تصمیم S1-E)؛ لازم برای این‌که ProfileReviewLog زیر یک reviewedByUserId واقعی داشته
  // باشد، نه فقط SUPER_ADMIN seed اولیه ──────────────────────────────────────────────
  console.log('🛡️  مدیر سامانه (ADMIN)…')
  const adminUser = await db.user.upsert({
    where: { mobile: '09120000010' },
    create: { mobile: '09120000010', fullName: 'مریم کریمی', passwordHash: password },
    update: { fullName: 'مریم کریمی' },
  })
  await db.platformAdmin.upsert({
    where: { userId: adminUser.id },
    create: { userId: adminUser.id, role: PlatformRole.ADMIN, grantedByUserId: superAdminUser.id },
    update: {},
  })

  // ── کارمند STAFF با دسترسی‌های مختلف — روشن‌کننده‌ی این‌که STAFF فقط از PermissionGrant
  // تغذیه می‌شود و هیچ طرحی نمی‌خرد (grantOnlyRoles در lib/auth/plans.ts) ──────────────
  console.log('👔 کارمندان STAFF…')
  type StaffDef = { mobile: string; fullName: string; grants: string[] }
  const staffDefs: StaffDef[] = [
    { mobile: '09120000011', fullName: 'حسین رضایی', grants: ['client.manage', 'client.notify', 'chat.internal.use'] },
    { mobile: '09120000012', fullName: 'پریسا احمدی', grants: ['client.finance.manage', 'accounting.integrated.manage'] },
    { mobile: '09120000013', fullName: 'نگار شریفی', grants: ['attendance.manage', 'payroll.basic.calculate', 'staff.manage'] },
  ]
  const staffMemberships: Record<string, { id: string; userId: string }> = {}
  for (const s of staffDefs) {
    const user = await db.user.upsert({
      where: { mobile: s.mobile },
      create: { mobile: s.mobile, fullName: s.fullName, passwordHash: password },
      update: { fullName: s.fullName },
    })
    const membership = await db.membership.upsert({
      where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
      create: { userId: user.id, tenantId: tenant.id, roleKey: RoleKey.STAFF },
      update: {},
    })
    for (const capability of s.grants) {
      await db.permissionGrant.upsert({
        where: { membershipId_capability: { membershipId: membership.id, capability } },
        create: { membershipId: membership.id, capability },
        update: {},
      })
    }
    staffMemberships[s.mobile] = { id: membership.id, userId: user.id }
  }
  const receptionist = staffMemberships['09120000011']
  const accountant = staffMemberships['09120000012']
  const hr = staffMemberships['09120000013']

  // ── تنوع وضعیت اشتراک — فعال (پیش‌فرض بدون تغییر، بدون expiresAt)، منقضی، خرید
  // توسط مؤسسه. lib/auth.ts فعلاً آخرین اشتراک را بدون فیلتر expiresAt می‌خواند — این
  // رکوردها داده‌ی تست حالت‌اند، نه اثبات این‌که اپ امروز expiresAt را گیت می‌کند ──────
  console.log('💳 تنوع وضعیت اشتراک…')
  await db.subscription.updateMany({
    where: { userId: traineeBasic.userId },
    data: { paidByTenantId: tenant.id }, // مؤسسه برای کارآموزش طرح پایه را خریده
  })
  await db.subscription.updateMany({
    where: { userId: independentGolden.userId },
    data: { expiresAt: d('2026-08-01') }, // منقضی — امروز (۱۴۰۵/۰۷/۲۷ ≈ ۲۰۲۶-۱۰-۱۹) گذشته
  })

  // ── رزومه‌ها — هر سه حالت + یک رد‌شده، و سه PUBLISHED کامل با قالب‌های متفاوت تا
  // بخش «رزومه‌های تازه»ی لندینگ (MIN_REAL=3 در resume-showcase-data.ts) واقعی شود ─────
  console.log('🪪 رزومه‌ها…')
  const specialtiesByKey = async (keys: string[]) =>
    db.specialty.findMany({ where: { key: { in: keys } } })

  async function ensureProfile(params: {
    userId: string
    slug: string
    data: Parameters<typeof db.lawyerProfile.create>[0]['data']
    specialtyKeys: string[]
    onCreate?: (profileId: string) => Promise<void>
  }) {
    const existing = await db.lawyerProfile.findUnique({ where: { userId: params.userId } })
    if (existing) {
      console.log(`   … پروفایل ${params.slug} از قبل هست، رد شد`)
      return existing
    }
    const specialties = await specialtiesByKey(params.specialtyKeys)
    const profile = await db.lawyerProfile.create({
      data: { ...params.data, specialties: { connect: specialties.map((s) => ({ id: s.id })) } },
    })
    if (params.onCreate) await params.onCreate(profile.id)
    return profile
  }

  // ۱) DRAFT — کارآموز پایه، تازه شروع‌کرده، هنوز ارسال نکرده
  await ensureProfile({
    userId: traineeBasic.userId,
    slug: 'علی-نوروزی',
    specialtyKeys: ['civil'],
    data: {
      userId: traineeBasic.userId,
      slug: 'علی-نوروزی',
      bio: 'وکیل کارآموز، در حال گذراندن دوره‌ی کارآموزی زیر نظر سرپرست مؤسسه.',
      city: 'مشهد', province: 'خراسان رضوی',
      serviceMethods: ['IN_PERSON'],
      status: 'DRAFT',
    },
  })

  // ۲) SUBMITTED — کارآموز طلایی، پروفایل را کامل کرده و برای بررسی فرستاده
  await ensureProfile({
    userId: traineeGolden.userId,
    slug: 'مریم-سلطانی',
    specialtyKeys: ['family', 'criminal'],
    data: {
      userId: traineeGolden.userId,
      slug: 'مریم-سلطانی',
      bio: 'وکیل کارآموز با تمرکز بر پرونده‌های خانواده؛ در حال تکمیل کارآموزی زیر نظر وکیل سرپرست.',
      city: 'مشهد', province: 'خراسان رضوی',
      practiceStartYear: 1403,
      serviceMethods: ['IN_PERSON', 'ONLINE'],
      status: 'SUBMITTED',
    },
    onCreate: async (profileId) => {
      await db.lawyerEducation.create({
        data: { profileId, degree: 'کارشناسی', fieldOfStudy: 'حقوق', institution: 'دانشگاه آزاد مشهد', graduationYear: 1402 },
      })
      await db.profileReviewLog.create({
        data: { profileId, action: ProfileReviewAction.SUBMITTED, reviewedByUserId: null },
      })
    },
  })

  // ۳) PUBLISHED کامل — وکیل مستقل پایه، قالب مدرن
  await ensureProfile({
    userId: independentBasic.userId,
    slug: 'امیر-تقوی',
    specialtyKeys: ['commercial_corporate', 'tax', 'check_commercial_instruments'],
    data: {
      userId: independentBasic.userId,
      slug: 'امیر-تقوی',
      bio: 'وکیل پایه یک دادگستری، فعال در دعاوی تجاری و اسناد تجاری، با تمرکز بر شرکت‌های کوچک و متوسط.',
      city: 'مشهد', province: 'خراسان رضوی',
      barAssociation: 'کانون وکلای دادگستری خراسان', licenseNumber: '45210', licenseVerified: true,
      practiceStartYear: 1397,
      serviceMethods: ['IN_PERSON', 'PHONE', 'ONLINE'],
      officeAddress: 'مشهد، بلوار وکیل‌آباد، نبش وکیل‌آباد ۲۵',
      workingHours: 'شنبه تا چهارشنبه، ۸ تا ۱۶',
      contactPhone: '05138600000',
      caseHighlights: 'وصول مطالبات ناشی از چک برگشتی برای چند شرکت تولیدی · تنظیم و بازبینی قراردادهای شرکتی.',
      templateKey: 'modern',
      status: 'PUBLISHED', publishedAt: new Date(),
    },
    onCreate: async (profileId) => {
      await db.lawyerEducation.createMany({
        data: [
          { profileId, degree: 'کارشناسی', fieldOfStudy: 'حقوق', institution: 'دانشگاه فردوسی مشهد', graduationYear: 1396 },
        ],
      })
      await db.lawyerWorkExperience.createMany({
        data: [
          { profileId, title: 'وکیل پایه یک دادگستری', organization: 'دفتر وکالت مستقل', startYear: 1397 },
        ],
      })
      await db.lawyerCertification.create({
        data: { profileId, title: 'گواهی داوری بازرگانی', issuer: 'مرکز داوری اتاق بازرگانی', year: 1401 },
      })
      await db.lawyerLanguage.create({ data: { profileId, name: 'انگلیسی', level: 'متوسط' } })
      await db.profileReviewLog.createMany({
        data: [
          { profileId, action: ProfileReviewAction.SUBMITTED, reviewedByUserId: null, createdAt: d('2026-09-01') },
          { profileId, action: ProfileReviewAction.APPROVED, reviewedByUserId: adminUser.id, createdAt: d('2026-09-02') },
        ],
      })
    },
  })

  // ۴) رد‌شده — وکیل مستقل طلایی: پروفایل به DRAFT برمی‌گردد + rejectedReason +
  // ProfileReviewLog (تصمیم S1-E: رد یعنی بازگشت به DRAFT، بدون enum جدا)
  await ensureProfile({
    userId: independentGolden.userId,
    slug: 'فاطمه-رحیمی',
    specialtyKeys: ['real_estate', 'inheritance'],
    data: {
      userId: independentGolden.userId,
      slug: 'فاطمه-رحیمی',
      bio: 'وکیل پایه یک دادگستری، دعاوی ملکی و ارث.',
      city: 'تهران', province: 'تهران',
      practiceStartYear: 1399,
      serviceMethods: ['ONLINE'],
      status: 'DRAFT',
      rejectedReason: 'شماره پروانه وکالت وارد‌شده با سامانه‌ی کانون مطابقت نداشت — لطفاً دوباره بررسی و ارسال کنید.',
    },
    onCreate: async (profileId) => {
      await db.profileReviewLog.createMany({
        data: [
          { profileId, action: ProfileReviewAction.SUBMITTED, reviewedByUserId: null, createdAt: d('2026-09-10') },
          {
            profileId, action: ProfileReviewAction.REJECTED, reviewedByUserId: adminUser.id,
            reason: 'شماره پروانه وکالت وارد‌شده با سامانه‌ی کانون مطابقت نداشت — لطفاً دوباره بررسی و ارسال کنید.',
            createdAt: d('2026-09-11'),
          },
        ],
      })
      // طرح طلایی → content.publish؛ یک مقاله‌ی پیش‌نویس برای نمایش این قابلیت حتی
      // وقتی خود پروفایل هنوز منتشر نشده (مقاله به پروفایل وصل است، نه به وضعیت انتشارش)
      await db.lawyerPost.create({
        data: {
          tenantId: tenant.id, profileId,
          slug: 'نکات-اولیه-دعاوی-ملکی',
          title: 'نکات اولیه در دعاوی ملکی',
          excerpt: 'پیش‌نویس — هنوز ارسال نشده.',
          contentHtml: '<p>یادداشت پیش‌نویس درباره‌ی دعاوی ملکی — هنوز تکمیل نشده است.</p>',
          status: PostStatus.DRAFT,
        },
      })
    },
  })

  // ۵) PUBLISHED کامل — وکیل سرپرست پایه، قالب ساده (minimal)
  await ensureProfile({
    userId: supervisorBasic.userId,
    slug: 'زهرا-کاظمی',
    specialtyKeys: ['administrative_court', 'labor_social_security', 'arbitration'],
    data: {
      userId: supervisorBasic.userId,
      slug: 'زهرا-کاظمی',
      bio: 'وکیل پایه یک دادگستری و مدیر مؤسسه، با تمرکز بر دعاوی اداری و کار.',
      city: 'تهران', province: 'تهران',
      barAssociation: 'کانون وکلای دادگستری مرکز', licenseNumber: '33180', licenseVerified: true,
      practiceStartYear: 1390,
      serviceMethods: ['IN_PERSON', 'ONLINE'],
      officeAddress: 'تهران، خیابان ولیعصر، بالاتر از پارک وی',
      workingHours: 'شنبه تا چهارشنبه، ۹ تا ۱۷',
      contactPhone: '02188000000',
      caseHighlights: 'اعتراض به آرای هیأت تشخیص اداره کار برای چند کارگر · دعاوی دیوان عدالت اداری.',
      templateKey: 'minimal',
      status: 'PUBLISHED', publishedAt: new Date(),
    },
    onCreate: async (profileId) => {
      await db.lawyerEducation.createMany({
        data: [
          { profileId, degree: 'کارشناسی ارشد', fieldOfStudy: 'حقوق عمومی', institution: 'دانشگاه تهران', graduationYear: 1389 },
          { profileId, degree: 'کارشناسی', fieldOfStudy: 'حقوق', institution: 'دانشگاه شهید بهشتی', graduationYear: 1386 },
        ],
      })
      await db.lawyerWorkExperience.createMany({
        data: [
          { profileId, title: 'وکیل پایه یک دادگستری و مدیر مؤسسه', organization: 'مؤسسه‌ی حقوقی نمونه', startYear: 1394 },
          { profileId, title: 'کارآموز وکالت', organization: 'دفتر وکالت مستقل', startYear: 1390, endYear: 1392 },
        ],
      })
      await db.lawyerPublication.create({
        data: { profileId, title: 'نگاهی به رویه‌ی دیوان عدالت اداری در دعاوی کار', year: 1403 },
      })
      await db.lawyerLanguage.create({ data: { profileId, name: 'انگلیسی', level: 'پیشرفته' } })
      await db.lawyerAssociationMembership.create({
        data: { profileId, name: 'کانون وکلای دادگستری مرکز', role: 'عضو پیوسته' },
      })
      await db.profileReviewLog.createMany({
        data: [
          { profileId, action: ProfileReviewAction.SUBMITTED, reviewedByUserId: null, createdAt: d('2026-08-15') },
          { profileId, action: ProfileReviewAction.APPROVED, reviewedByUserId: adminUser.id, createdAt: d('2026-08-16') },
        ],
      })
    },
  })

  // ۶) پروفایل سرپرست طلایی از seed-demo.ts از قبل PUBLISHED است — فقط قالب و
  // فرزندهای نداشته‌اش (گواهی/مقاله/زبان/عضویت کانون) و دو مقاله‌ی منتشرشده
  // (content.publish — قابلیت ویژه‌ی طرح طلایی) را اضافه می‌کنیم، idempotent با چک تعداد
  const goldenProfile = await db.lawyerProfile.findUnique({ where: { userId: supervisorGolden.userId } })
  if (goldenProfile) {
    await db.lawyerProfile.update({ where: { id: goldenProfile.id }, data: { templateKey: 'elegant' } })
    const certCount = await db.lawyerCertification.count({ where: { profileId: goldenProfile.id } })
    if (certCount === 0) {
      await db.lawyerCertification.create({
        data: { profileId: goldenProfile.id, title: 'دوره‌ی تخصصی داوری تجاری بین‌المللی', issuer: 'کانون وکلای دادگستری خراسان رضوی', year: 1400 },
      })
      await db.lawyerLanguage.create({ data: { profileId: goldenProfile.id, name: 'انگلیسی', level: 'پیشرفته' } })
      await db.lawyerAssociationMembership.create({
        data: { profileId: goldenProfile.id, name: 'کانون وکلای دادگستری خراسان رضوی', role: 'عضو پیوسته' },
      })
    }
    const postCount = await db.lawyerPost.count({ where: { profileId: goldenProfile.id } })
    if (postCount === 0) {
      const posts = await Promise.all(
        [
          {
            slug: 'چک-برگشتی-چه-باید-کرد',
            title: 'چک برگشتی؛ چه باید کرد؟',
            excerpt: 'مراحل قانونی وصول مطالبات از طریق چک برگشتی.',
            contentHtml: '<p>چک یکی از پرکاربردترین اسناد تجاری است. در صورت برگشت چک، دارنده می‌تواند از طرق قانونی مختلف اقدام کند.</p>',
          },
          {
            slug: 'الزام-به-تنظیم-سند-رسمی',
            title: 'الزام به تنظیم سند رسمی ملک؛ مراحل و نکات',
            excerpt: 'چه زمانی می‌توان دعوای الزام به تنظیم سند رسمی مطرح کرد؟',
            contentHtml: '<p>در قراردادهای عادی خرید ملک، در صورت استنکاف فروشنده، خریدار می‌تواند دعوای الزام به تنظیم سند رسمی مطرح کند.</p>',
          },
        ].map((p, i) =>
          db.lawyerPost.create({
            data: {
              tenantId: tenant.id, profileId: goldenProfile!.id,
              ...p,
              status: PostStatus.PUBLISHED, publishedAt: d(`2026-0${8 + i}-20`),
            },
          }),
        ),
      )
      for (const post of posts) {
        await db.postReviewLog.createMany({
          data: [
            { postId: post.id, action: ProfileReviewAction.SUBMITTED, reviewedByUserId: null },
            { postId: post.id, action: ProfileReviewAction.APPROVED, reviewedByUserId: adminUser.id },
          ],
        })
      }
    }
  }

  // ── داده‌ی عملیاتی برای کاربرهایی که از seed-demo.ts چیزی ندارند (independentBasic،
  // supervisorBasic) + کارمندان STAFF — findFirst قبل از create تا اجرای دوباره رکورد
  // تکراری نسازد ─────────────────────────────────────────────────────────────────────
  console.log('📁 داده‌ی عملیاتی تکمیلی…')

  async function ensureClient(mobile: string, data: { fullName: string; nationalCode?: string; address?: string }) {
    const existing = await db.client.findFirst({ where: { tenantId: tenant.id, mobile } })
    if (existing) return existing
    return db.client.create({ data: { tenantId: tenant.id, mobile, ...data } })
  }

  async function ensureCase(caseNumber: string, data: {
    clientId: string; ownerMembershipId: string; branch: string; court: string; caseType: CaseType
    opposingParty: string; subject: string; status: CaseStatus; filedAt: Date; nextSessionAt: Date
  }) {
    const existing = await db.case.findFirst({ where: { tenantId: tenant.id, caseNumber } })
    if (existing) return existing
    return db.case.create({ data: { tenantId: tenant.id, caseNumber, ...data } })
  }

  // امیر تقوی (وکیل مستقل پایه)
  const bankClient = await ensureClient('09151119900', {
    fullName: 'بانک کشاورزی — شعبه مشهد', nationalCode: '10380099001', address: 'مشهد، میدان شهدا',
  })
  const chequeCase = await ensureCase('1405099873400901', {
    clientId: bankClient.id, ownerMembershipId: independentBasic.id,
    branch: 'شعبه ۲', court: 'دادگاه عمومی حقوقی مشهد', caseType: CaseType.COMMERCIAL,
    opposingParty: 'شرکت بازرگانی آریا', subject: 'وصول مطالبات ناشی از چک برگشتی',
    status: CaseStatus.IN_PROGRESS, filedAt: d('2026-09-01'), nextSessionAt: d('2026-11-05T10:00:00'),
  })
  const chequeSession = await db.courtSession.findFirst({ where: { caseId: chequeCase.id } })
  if (!chequeSession) {
    await db.courtSession.create({
      data: { tenantId: tenant.id, caseId: chequeCase.id, sessionAt: d('2026-11-05T10:00:00'), location: 'مجتمع قضایی شهید مدرس — شعبه ۲', note: 'جلسه‌ی اول — ارائه‌ی اصل چک' },
    })
  }
  const chequeTx = await db.transaction.findFirst({ where: { tenantId: tenant.id, caseId: chequeCase.id, membershipId: independentBasic.id } })
  if (!chequeTx) {
    await db.transaction.create({
      data: { tenantId: tenant.id, membershipId: independentBasic.id, caseId: chequeCase.id, type: TransactionType.INCOME, amount: 60_000_000, description: 'علی‌الحساب وصول چک برگشتی', occurredAt: d('2026-09-02') },
    })
  }
  const chequeChecklist = await db.checklistItem.findFirst({ where: { tenantId: tenant.id, membershipId: independentBasic.id, caseId: chequeCase.id } })
  if (!chequeChecklist) {
    await db.checklistItem.create({
      data: { tenantId: tenant.id, membershipId: independentBasic.id, caseId: chequeCase.id, title: 'اخذ گواهی عدم پرداخت از بانک', dueDate: d('2026-09-10'), done: true },
    })
  }

  // زهرا کاظمی (وکیل سرپرست پایه)
  const laborClient = await ensureClient('09121119911', {
    fullName: 'محمدرضا یوسفی', nationalCode: '0051112233', address: 'تهران، نارمک',
  })
  const laborCase = await ensureCase('1405099873400902', {
    clientId: laborClient.id, ownerMembershipId: supervisorBasic.id,
    branch: 'شعبه ۱۲', court: 'دیوان عدالت اداری', caseType: CaseType.LABOR,
    opposingParty: 'اداره کل تعاون، کار و رفاه اجتماعی', subject: 'اعتراض به رأی هیأت تشخیص اخراج',
    status: CaseStatus.OPEN, filedAt: d('2026-09-20'), nextSessionAt: d('2026-11-18T09:00:00'),
  })
  const laborTx = await db.transaction.findFirst({ where: { tenantId: tenant.id, caseId: laborCase.id, membershipId: supervisorBasic.id } })
  if (!laborTx) {
    await db.transaction.create({
      data: { tenantId: tenant.id, membershipId: supervisorBasic.id, caseId: laborCase.id, type: TransactionType.INCOME, amount: 35_000_000, description: 'حق‌الوکاله مرحله‌ی دیوان', occurredAt: d('2026-09-21') },
    })
  }
  const laborChecklist = await db.checklistItem.findFirst({ where: { tenantId: tenant.id, membershipId: supervisorBasic.id, caseId: laborCase.id } })
  if (!laborChecklist) {
    await db.checklistItem.create({
      data: { tenantId: tenant.id, membershipId: supervisorBasic.id, caseId: laborCase.id, title: 'ثبت دادخواست در دیوان عدالت اداری', dueDate: d('2026-10-01'), done: false },
    })
  }

  // کارمندان STAFF — تراکنش/چک‌لیست مرتبط با نقش هرکدام
  const staffTx = await db.transaction.findFirst({ where: { tenantId: tenant.id, membershipId: accountant.id } })
  if (!staffTx) {
    await db.transaction.create({
      data: { tenantId: tenant.id, membershipId: accountant.id, type: TransactionType.EXPENSE, amount: 4_200_000, description: 'پرداخت اشتراک نرم‌افزار حسابداری دفتر', occurredAt: d('2026-09-05') },
    })
  }
  const receptionistChecklist = await db.checklistItem.findFirst({ where: { tenantId: tenant.id, membershipId: receptionist.id } })
  if (!receptionistChecklist) {
    await db.checklistItem.create({
      data: { tenantId: tenant.id, membershipId: receptionist.id, title: 'پیگیری تماس‌های ازدست‌رفته‌ی موکلین', dueDate: d('2026-09-25'), done: false },
    })
  }
  const hrChecklist = await db.checklistItem.findFirst({ where: { tenantId: tenant.id, membershipId: hr.id } })
  if (!hrChecklist) {
    await db.checklistItem.create({
      data: { tenantId: tenant.id, membershipId: hr.id, title: 'ثبت حضور و غیاب کارآموزان — شهریور', dueDate: d('2026-09-30'), done: true },
    })
  }

  console.log('✅ seed-demo-users کامل شد.')
  console.log('   مدیر سامانه (ADMIN): 09120000010 (مریم کریمی)')
  console.log('   کارمندان STAFF: 09120000011 (حسین رضایی) · 09120000012 (پریسا احمدی) · 09120000013 (نگار شریفی)')
  console.log('   رزومه: DRAFT=علی نوروزی · SUBMITTED=مریم سلطانی · PUBLISHED=امیر تقوی/زهرا کاظمی/سیدمحمد حسینی · رد‌شده=فاطمه رحیمی')
  console.log('   همه با رمز 123456')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
