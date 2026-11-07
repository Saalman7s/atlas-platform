// ساخت «مؤسسه‌ی نمایشی» روی محیط تولید: یک تنانت، سه کاربر با سه نقش، و داده‌ی
// عملیاتی باورپذیر تا صفحات در جلسه‌ی نمایش خالی نباشند.
//
// چرا جدا از سه فایل موجود:
//   • `seed.ts`     — شش کاربر با رمز `123456` می‌سازد و کل دیتابیس را TRUNCATE می‌کند.
//                     اجرایش روی تولید خط قرمز است (PVE1_DEPLOY.md §۴-۳).
//   • `seed-demo.ts`— داده‌ی نمایش می‌سازد ولی به کاربران همان seed وابسته است، روی
//                     `NODE_ENV=production` عمداً خطا می‌دهد، و TypeScript است —
//                     ایمیج تولیدی `tsx` ندارد.
//   • `create-platform-admin.mjs` — فقط مدیر سامانه، عمداً هیچ داده‌ای نمی‌سازد.
//
// این فایل سومی است: مثل `create-platform-admin.mjs` رمز را از محیط می‌گیرد و `.mjs`
// است تا با node خالیِ داخل ایمیج اجرا شود، ولی برخلاف آن یک مؤسسه‌ی کامل با داده
// می‌سازد.
//
// ⚠️ ورود این کاربران با **رمز عبور** است، نه پیامک. عمداً برای مؤسسه‌ی نمایشی
// `smsApiKey` ست نمی‌شود: ارسال OTP با ۴۰۰ شکست می‌خورد و `app/login/page.tsx` وقتی
// کاربر رمز دارد خودش به مرحله‌ی رمز می‌رود (کامنت همان فایل). تا وقتی اعتبارنامه‌ی
// پنل پیامک نرسیده، این تنها مسیر ورود کارِکن است.
//
// اجرا روی سرور (فایل داخل ایمیج در `prisma/vakil-yar/` است):
//   docker exec -e DEMO_PASSWORD='...' vakalatkhaneh-app \
//     node prisma/vakil-yar/create-demo-tenant.mjs
//
// idempotent: کاربران upsert می‌شوند و داده‌ی عملیاتیِ همین تنانت پاک و از نو ساخته
// می‌شود. هیچ‌چیزِ بیرون این تنانت — کاربر واقعی، مؤسسه‌ی دیگر، بانک قوانین — دست
// نمی‌خورد.
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

const PLAN_KEYS = ['trainee-basic', 'independent-basic', 'supervisor-basic', 'golden']
const TENANT_SLUG = process.env.DEMO_TENANT_SLUG || 'demo'
const TENANT_NAME = process.env.DEMO_TENANT_NAME || 'مؤسسه‌ی حقوقی آوای عدالت'
// نام قدیمی — برای بازنام‌گذاریِ ردیف‌های از قبل روی production (VKL-M9-3)، نه
// برای ساخت تازه. محافظِ پایین اگر نام با این مقدار برابر بود هم اجازه‌ی عبور
// می‌دهد و در پایین این تابع نام را به TENANT_NAME به‌روزرسانی می‌کند.
const TENANT_NAME_LEGACY = ['مؤسسه‌ی حقوقی نمونه (نمایشی)']

// سه نقشِ فروشی، هرکدام با طرح پیش‌فرضِ خودش — سرپرست روی «طلایی» تا کل سطح محصول
// در نمایش دیده شود، آن دو روی طرح پایه‌ی خودشان تا تفاوت طرح‌ها هم معلوم باشد.
const PEOPLE = [
  { slot: 'SUPERVISOR',  roleKey: 'SUPERVISOR',  mobile: '09120000006', fullName: 'سیدمحمد حسینی', planKey: 'golden' },
  { slot: 'INDEPENDENT', roleKey: 'INDEPENDENT', mobile: '09120000004', fullName: 'فاطمه رحیمی',   planKey: 'independent-basic' },
  { slot: 'TRAINEE',     roleKey: 'TRAINEE',     mobile: '09120000001', fullName: 'علی نوروزی',    planKey: 'trainee-basic' },
]

const DAY = 24 * 60 * 60 * 1000

/**
 * تاریخ نسبت به «امروزِ تهران»، با ساعت صریح تهران.
 *
 * چرا نسبی و نه تاریخ ثابت مثل `seed-demo.ts`: آن فایل تاریخ‌های ثابتِ شهریور دارد و
 * هر بار که بعد از آن اجرا شود «جلسات پیش‌رو» در گذشته می‌افتند و داشبورد خالی
 * به‌نظر می‌رسد. محیط نمایش باید هر روزی که اجرا شود زنده باشد.
 *
 * چرا افست صریح: کانتینر روی UTC است؛ بدون `+03:30` ساعت «۱۰:۰۰» در UI «۱۳:۳۰»
 * می‌شود و «فردا» هم می‌تواند امروز از آب دربیاید.
 */
function at(daysFromNow, clock = '09:00') {
  const base = new Date(Date.now() + daysFromNow * DAY)
  const ymd = base.toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' })
  return new Date(`${ymd}T${clock}:00+03:30`)
}

const slugify = (name) => name.trim().replace(/\s+/g, '-')

async function main() {
  const password = process.env.DEMO_PASSWORD
  if (!password || password.length < 8) {
    throw new Error('DEMO_PASSWORD لازم است و باید حداقل ۸ کاراکتر باشد.')
  }
  if (password === '123456') {
    throw new Error('رمز توسعه روی تولید مجاز نیست.')
  }

  // اجازه‌ی بازنویسی شماره/نام/طرح از محیط — مثلاً وقتی شماره‌ی پیش‌فرض مال یک
  // کاربر واقعی شده باشد.
  for (const p of PEOPLE) {
    p.mobile = process.env[`DEMO_MOBILE_${p.slot}`] || p.mobile
    p.fullName = process.env[`DEMO_NAME_${p.slot}`] || p.fullName
    p.planKey = process.env[`DEMO_PLAN_${p.slot}`] || p.planKey
    if (!/^09\d{9}$/.test(p.mobile)) throw new Error(`شماره‌ی ${p.slot} نامعتبر است: ${p.mobile}`)
    if (!PLAN_KEYS.includes(p.planKey)) {
      throw new Error(`طرح ${p.planKey} برای ${p.slot} شناخته نشد — یکی از ${PLAN_KEYS.join('، ')}`)
    }
  }

  // ── تنانت ────────────────────────────────────────────────────────────────
  let tenant = await db.tenant.findUnique({ where: { slug: TENANT_SLUG } })
  if (tenant && tenant.name !== TENANT_NAME && !TENANT_NAME_LEGACY.includes(tenant.name) && !process.env.DEMO_ALLOW_EXISTING) {
    // محافظ در برابر برخورد با یک مؤسسه‌ی واقعی که اتفاقاً همین اسلاگ را گرفته —
    // ادامه یعنی پاک‌شدن داده‌ی عملیاتی‌اش.
    throw new Error(
      `مؤسسه‌ای با اسلاگ «${TENANT_SLUG}» هست ولی نامش «${tenant.name}» است، نه مؤسسه‌ی نمایشی. ` +
        'اگر واقعاً همین را می‌خواهی DEMO_ALLOW_EXISTING=1 بده.',
    )
  }
  if (!tenant) {
    tenant = await db.tenant.create({
      data: {
        name: TENANT_NAME,
        slug: TENANT_SLUG,
        isSolo: false,
        // smsApiKey عمداً خالی — توضیح در هدر فایل.
        settings: { create: { smsProvider: 'sms-ir' } },
      },
    })
    console.log(`🏢 مؤسسه ساخته شد — ${TENANT_NAME}`)
  } else if (tenant.name !== TENANT_NAME) {
    tenant = await db.tenant.update({ where: { id: tenant.id }, data: { name: TENANT_NAME } })
    console.log(`🏢 نام مؤسسه بازنام‌گذاری شد — «${tenant.name}»`)
  } else {
    console.log(`🏢 مؤسسه از قبل بود — ${tenant.name}`)
  }

  // ── سه کاربر نقش‌دار ─────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(password, 10)
  const members = {}

  for (const p of PEOPLE) {
    const existing = await db.user.findUnique({
      where: { mobile: p.mobile },
      include: { memberships: true, platformAdmin: true },
    })

    // دو محافظ در برابر ربودن حساب واقعی: مدیر سامانه، و عضو یک مؤسسه‌ی دیگر.
    if (existing?.platformAdmin) {
      throw new Error(`${p.mobile} مدیر سامانه است — این اسکریپت رمزش را عوض نمی‌کند.`)
    }
    const foreign = existing?.memberships.find((m) => m.tenantId !== tenant.id)
    if (foreign) {
      throw new Error(`${p.mobile} عضو مؤسسه‌ی دیگری است — با DEMO_MOBILE_${p.slot} شماره‌ی دیگری بده.`)
    }

    const user = await db.user.upsert({
      where: { mobile: p.mobile },
      update: { passwordHash, fullName: p.fullName, active: true },
      create: { mobile: p.mobile, fullName: p.fullName, passwordHash, active: true },
    })

    const membership = await db.membership.upsert({
      where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
      update: { roleKey: p.roleKey },
      create: { userId: user.id, tenantId: tenant.id, roleKey: p.roleKey },
    })

    // اشتراک: پاک و از نو، تا اجرای دوباره چند اشتراکِ هم‌زمان نسازد.
    await db.subscription.deleteMany({ where: { userId: user.id } })
    await db.subscription.create({
      data: { userId: user.id, planKey: p.planKey, paidByTenantId: tenant.id },
    })

    members[p.slot] = { ...p, userId: user.id, membershipId: membership.id }
    console.log(`👤 ${p.fullName} — ${p.mobile} · ${p.roleKey} · ${p.planKey}`)
  }

  const sup = members.SUPERVISOR
  const ind = members.INDEPENDENT
  const tra = members.TRAINEE

  // ── پاک‌کردن داده‌ی عملیاتیِ قبلیِ همین تنانت ─────────────────────────────
  // ترتیب از وابسته به مرجع. همه با tenantId فیلتر شده‌اند — هیچ ردیفی بیرون این
  // مؤسسه لمس نمی‌شود.
  console.log('🧹 پاک‌کردن داده‌ی نمایشی قبلی…')
  await db.transaction.deleteMany({ where: { tenantId: tenant.id } })
  await db.checklistItem.deleteMany({ where: { tenantId: tenant.id } })
  await db.courtSession.deleteMany({ where: { tenantId: tenant.id } })
  await db.case.deleteMany({ where: { tenantId: tenant.id } })
  await db.client.deleteMany({ where: { tenantId: tenant.id } })
  await db.letterhead.deleteMany({ where: { tenantId: tenant.id } })

  // ── موکلین ───────────────────────────────────────────────────────────────
  console.log('👥 موکلین…')
  const [petro, mahmoudi, akbari, omran, zamani, ghorbani] = await Promise.all(
    [
      { fullName: 'شرکت پترو صنعت خراسان', mobile: '09151112233', nationalCode: '10380123456', address: 'مشهد، شهرک صنعتی توس، فاز ۲', note: 'شخص حقوقی — مکاتبات از طریق مدیر حقوقی' },
      { fullName: 'رضا محمودی', mobile: '09151234567', nationalCode: '0923456789', address: 'مشهد، بلوار وکیل‌آباد، کوچه ۱۲' },
      { fullName: 'سمیه اکبری', mobile: '09359876543', nationalCode: '0944445566', address: 'مشهد، بلوار سجاد' },
      { fullName: 'مؤسسه‌ی عمران توس', mobile: '05137654321', nationalCode: '10389876543', address: 'تهران، خیابان ولیعصر' },
      { fullName: 'مهدی زمانی', mobile: '09123334455', nationalCode: '0012345678', address: 'تهران، سعادت‌آباد' },
      { fullName: 'حسین قربانی', mobile: '09153337788', nationalCode: '0937778899', address: 'مشهد، احمدآباد' },
    ].map((c) => db.client.create({ data: { tenantId: tenant.id, ...c } })),
  )

  // ── پرونده‌ها ────────────────────────────────────────────────────────────
  // سه پرونده‌ی پیش‌رو (جلسه در آینده)، دو مختومه، یکی در جریان — تا داشبورد هم
  // «جلسات پیش‌رو» داشته باشد هم آمار وضعیت.
  console.log('📁 پرونده‌ها…')
  const [cheque, tasarrof, mehrieh, peymankari, kar, sanad] = await Promise.all(
    [
      {
        clientId: petro.id, ownerMembershipId: sup.membershipId, assignedMembershipId: tra.membershipId,
        caseNumber: '1405099873400123', branch: 'شعبه ۱۴', court: 'دادگاه عمومی حقوقی مشهد',
        caseType: 'CIVIL', opposingParty: 'شرکت آریا پلیمر', subject: 'مطالبه‌ی وجه چک',
        status: 'OPEN', filedAt: at(-110), nextSessionAt: at(1, '10:00'),
        judicialComplex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', roleInCase: 'خواهان', entryYear: 1405,
      },
      {
        clientId: mahmoudi.id, ownerMembershipId: sup.membershipId, assignedMembershipId: tra.membershipId,
        caseNumber: '1404099873400456', branch: 'شعبه ۷ بازپرسی', court: 'دادسرای عمومی و انقلاب مشهد',
        caseType: 'CRIMINAL', opposingParty: 'علی صادقی', subject: 'تصرف عدوانی ملک مسکونی',
        status: 'IN_COURT', filedAt: at(-300), nextSessionAt: at(4, '09:30'),
        judicialComplex: 'مجتمع قضایی امام خمینی', city: 'مشهد', roleInCase: 'شاکی', entryYear: 1404,
      },
      {
        clientId: akbari.id, ownerMembershipId: ind.membershipId,
        caseNumber: '1404099873400789', branch: 'شعبه ۳', court: 'دادگاه خانواده مشهد',
        caseType: 'FAMILY', opposingParty: 'طناز کریمیان', subject: 'مطالبه‌ی مهریه و نفقه',
        status: 'CLOSED_SETTLED', filedAt: at(-400), closedAt: at(-120), result: 'ختم به سازش',
        city: 'مشهد', roleInCase: 'وکیل خواهان', entryYear: 1404, closureYear: 1405,
      },
      {
        clientId: omran.id, ownerMembershipId: sup.membershipId, assignedMembershipId: tra.membershipId,
        caseNumber: '1405099873400221', branch: 'شعبه ۲۱', court: 'دادگاه عمومی حقوقی تهران',
        caseType: 'COMMERCIAL', opposingParty: 'شرکت ساختمانی البرز', subject: 'فسخ قرارداد پیمانکاری',
        status: 'IN_PROGRESS', filedAt: at(-78), nextSessionAt: at(11, '11:00'),
        judicialComplex: 'مجتمع قضایی شهید بهشتی', city: 'تهران', roleInCase: 'خوانده', entryYear: 1405,
      },
      {
        clientId: zamani.id, ownerMembershipId: ind.membershipId,
        caseNumber: '1403099873400334', branch: 'شعبه ۴۵', court: 'دیوان عدالت اداری',
        caseType: 'LABOR', opposingParty: 'اداره کل تعاون، کار و رفاه اجتماعی',
        subject: 'اعتراض به رأی هیأت تشخیص اداره کار',
        status: 'CLOSED_WON', filedAt: at(-700), closedAt: at(-220), result: 'رأی به نفع موکل',
        city: 'تهران', roleInCase: 'وکیل شاکی', entryYear: 1403, closureYear: 1404,
      },
      {
        clientId: ghorbani.id, ownerMembershipId: sup.membershipId, assignedMembershipId: tra.membershipId,
        caseNumber: '1405099873400567', branch: 'شعبه ۹', court: 'دادگاه عمومی حقوقی مشهد',
        caseType: 'CIVIL', opposingParty: 'مهدی رجبی', subject: 'الزام به تنظیم سند رسمی',
        status: 'OPEN', filedAt: at(-33), nextSessionAt: at(7, '08:30'),
        judicialComplex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', roleInCase: 'خواهان', entryYear: 1405,
      },
    ].map((c) => db.case.create({ data: { tenantId: tenant.id, ...c } })),
  )

  // ── جلسات ────────────────────────────────────────────────────────────────
  console.log('⚖️  جلسات دادگاه…')
  await db.courtSession.createMany({
    data: [
      { tenantId: tenant.id, caseId: cheque.id, sessionAt: at(1, '10:00'), location: 'مجتمع قضایی شهید مدرس — شعبه ۱۴', note: 'جلسه‌ی رسیدگی — ارائه‌ی اصل چک و گواهی عدم پرداخت' },
      { tenantId: tenant.id, caseId: tasarrof.id, sessionAt: at(4, '09:30'), location: 'مجتمع قضایی امام خمینی — شعبه ۷ بازپرسی', note: 'تحقیقات مقدماتی — حضور شهود' },
      { tenantId: tenant.id, caseId: sanad.id, sessionAt: at(7, '08:30'), location: 'مجتمع قضایی شهید مدرس — شعبه ۹', note: 'اولین جلسه‌ی دادرسی' },
      { tenantId: tenant.id, caseId: peymankari.id, sessionAt: at(11, '11:00'), location: 'مجتمع قضایی شهید بهشتی تهران — شعبه ۲۱', note: 'رسیدگی به ایرادات خوانده' },
      { tenantId: tenant.id, caseId: cheque.id, sessionAt: at(-40, '10:30'), location: 'مجتمع قضایی شهید مدرس — شعبه ۱۴', note: 'جلسه‌ی اول — تبادل لوایح', reminderSent: true },
      { tenantId: tenant.id, caseId: mehrieh.id, sessionAt: at(-120, '09:00'), location: 'مجتمع قضایی خانواده — شعبه ۳', note: 'ختم رسیدگی با سازش طرفین', reminderSent: true },
    ],
  })

  // ── مالی ─────────────────────────────────────────────────────────────────
  console.log('💰 تراکنش‌های مالی…')
  await db.transaction.createMany({
    data: [
      { tenantId: tenant.id, membershipId: sup.membershipId, caseId: cheque.id, clientId: petro.id, type: 'INCOME', amount: 180_000_000, description: 'حق‌الوکاله مرحله‌ی بدوی — شرکت پترو صنعت خراسان', category: 'حق‌الوکاله', occurredAt: at(-12) },
      { tenantId: tenant.id, membershipId: sup.membershipId, caseId: tasarrof.id, clientId: mahmoudi.id, type: 'EXPENSE', amount: 12_400_000, description: 'هزینه‌ی دادرسی', category: 'هزینه‌ی دادرسی', occurredAt: at(-13) },
      { tenantId: tenant.id, membershipId: ind.membershipId, caseId: mehrieh.id, clientId: akbari.id, type: 'INCOME', amount: 45_000_000, description: 'علی‌الحساب موکل', category: 'حق‌الوکاله', occurredAt: at(-15) },
      { tenantId: tenant.id, membershipId: sup.membershipId, type: 'EXPENSE', amount: 65_000_000, description: 'اجاره‌ی دفتر', category: 'اداری', occurredAt: at(-18) },
      { tenantId: tenant.id, membershipId: sup.membershipId, type: 'EXPENSE', amount: 48_000_000, description: 'حقوق کارآموزان', category: 'حقوق و دستمزد', occurredAt: at(-20) },
      { tenantId: tenant.id, membershipId: sup.membershipId, caseId: peymankari.id, clientId: omran.id, type: 'INCOME', amount: 220_000_000, description: 'حق‌الوکاله مرحله‌ی تجدیدنظر — مؤسسه‌ی عمران توس', category: 'حق‌الوکاله', occurredAt: at(-22) },
      { tenantId: tenant.id, membershipId: sup.membershipId, caseId: sanad.id, clientId: ghorbani.id, type: 'EXPENSE', amount: 30_000_000, description: 'هزینه‌ی کارشناسی رسمی', category: 'کارشناسی', occurredAt: at(-25) },
      { tenantId: tenant.id, membershipId: ind.membershipId, caseId: kar.id, clientId: zamani.id, type: 'INCOME', amount: 95_000_000, description: 'حق‌الوکاله دیوان عدالت اداری', category: 'حق‌الوکاله', occurredAt: at(-32) },
    ],
  })

  // ── چک‌لیست ──────────────────────────────────────────────────────────────
  // آن‌هایی که سرپرست تعریف کرده `assignedByMembershipId` دارند؛ بقیه چک‌لیست شخصی‌اند.
  console.log('✅ چک‌لیست اقدامات…')
  await db.checklistItem.createMany({
    data: [
      { tenantId: tenant.id, membershipId: tra.membershipId, assignedByMembershipId: sup.membershipId, caseId: sanad.id, title: 'تهیه‌ی رونوشت مصدق سند مالکیت — پرونده‌ی الزام به تنظیم سند', dueDate: at(-6), done: true },
      { tenantId: tenant.id, membershipId: tra.membershipId, assignedByMembershipId: sup.membershipId, title: 'ثبت دادخواست در سامانه‌ی ثنا', dueDate: at(-4), done: true },
      { tenantId: tenant.id, membershipId: tra.membershipId, assignedByMembershipId: sup.membershipId, caseId: tasarrof.id, title: 'پیگیری ابلاغ اوراق قضایی — شعبه ۷', dueDate: at(-2), done: true },
      { tenantId: tenant.id, membershipId: tra.membershipId, assignedByMembershipId: sup.membershipId, caseId: tasarrof.id, title: 'تنظیم لایحه‌ی دفاعیه — پرونده‌ی تصرف عدوانی', dueDate: at(2), done: false },
      { tenantId: tenant.id, membershipId: tra.membershipId, title: 'اخذ گواهی عدم حضور خوانده', dueDate: at(4), done: false },
      { tenantId: tenant.id, membershipId: tra.membershipId, title: 'پیگیری تلفنی موکل پیش از جلسه', done: false },
      { tenantId: tenant.id, membershipId: sup.membershipId, title: 'بازبینی لایحه‌ی کارآموزان پیش از ثبت', dueDate: at(1), done: false },
      { tenantId: tenant.id, membershipId: ind.membershipId, title: 'تنظیم صورت‌جلسه‌ی سازش', dueDate: at(3), done: false },
    ],
  })

  // ── سربرگ ────────────────────────────────────────────────────────────────
  console.log('📄 سربرگ پیش‌فرض…')
  await db.letterhead.create({
    data: {
      tenantId: tenant.id, membershipId: sup.membershipId,
      name: 'سربرگ رسمی دفتر', fileUrl: '/media/app/letterhead-default.png', isDefault: true,
    },
  })

  // ── تخصص‌ها ──────────────────────────────────────────────────────────────
  // داده‌ی مرجع است نه نمایشی (رزومه بدون آن کار نمی‌کند) — فقط اگر نبود ساخته
  // می‌شود و هرگز پاک نمی‌شود. فهرست دقیقاً از RESUME_SEO.md.
  console.log('🏷️  تخصص‌ها…')
  await db.specialty.createMany({
    data: [
      { key: 'civil', label: 'حقوقی' },
      { key: 'criminal', label: 'کیفری' },
      { key: 'family', label: 'خانواده' },
      { key: 'real_estate', label: 'ملکی' },
      { key: 'commercial_corporate', label: 'تجاری و شرکت‌ها' },
      { key: 'registration', label: 'ثبتی' },
      { key: 'labor_social_security', label: 'کار و تأمین اجتماعی' },
      { key: 'tax', label: 'مالیاتی' },
      { key: 'check_commercial_instruments', label: 'چک و اسناد تجاری' },
      { key: 'inheritance', label: 'ارث و انحصار وراثت' },
      { key: 'administrative_court', label: 'دیوان عدالت اداری' },
      { key: 'arbitration', label: 'داوری' },
      { key: 'international_immigration', label: 'بین‌الملل و مهاجرت' },
    ],
    skipDuplicates: true,
  })

  // ── رزومه‌ی منتشرشده‌ی سرپرست ─────────────────────────────────────────────
  // تا `/vakil/[slug]` و نقشه‌ی سایت در نمایش خالی نباشند. زیردامنه‌ی موقت
  // `noindex` است، پس این صفحه ایندکس نمی‌شود.
  console.log('🪪 رزومه‌ی منتشرشده…')
  const specialties = await db.specialty.findMany({
    where: { key: { in: ['civil', 'real_estate', 'check_commercial_instruments'] } },
  })
  const slug = slugify(sup.fullName)
  // متن ثابت — در update هم تکرار می‌شود تا رزومه‌ی از قبل ساخته‌شده روی production
  // (با نام مؤسسه‌ی قدیمی داخل bio) هم با اجرای دوباره به نام تازه برسد (VKL-M9-3).
  const SUP_BIO = `وکیل پایه یک دادگستری با تمرکز بر دعاوی حقوقی، ملکی و اسناد تجاری. مدیر ${TENANT_NAME} در مشهد و سرپرست تیمی از وکلای کارآموز.`
  const profile = await db.lawyerProfile.upsert({
    where: { userId: sup.userId },
    update: {
      slug,
      bio: SUP_BIO,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      specialties: { set: specialties.map((s) => ({ id: s.id })) },
    },
    create: {
      userId: sup.userId,
      slug,
      bio: SUP_BIO,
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

  // تحصیلات و سوابق: پاک و از نو، تا اجرای دوباره ردیف تکراری نسازد.
  await db.lawyerEducation.deleteMany({ where: { profileId: profile.id } })
  await db.lawyerWorkExperience.deleteMany({ where: { profileId: profile.id } })
  await db.lawyerEducation.createMany({
    data: [
      { profileId: profile.id, degree: 'کارشناسی ارشد', fieldOfStudy: 'حقوق خصوصی', institution: 'دانشگاه فردوسی مشهد', graduationYear: 1390 },
      { profileId: profile.id, degree: 'کارشناسی', fieldOfStudy: 'حقوق', institution: 'دانشگاه فردوسی مشهد', graduationYear: 1387 },
    ],
  })
  await db.lawyerWorkExperience.createMany({
    data: [
      { profileId: profile.id, title: 'وکیل پایه یک دادگستری', organization: TENANT_NAME, startYear: 1395, description: 'مدیریت پرونده‌های حقوقی و ملکی و سرپرستی وکلای کارآموز' },
      { profileId: profile.id, title: 'وکیل پایه دو', organization: 'دفتر وکالت مستقل', startYear: 1391, endYear: 1395 },
    ],
  })

  console.log('')
  console.log('✅ مؤسسه‌ی نمایشی آماده شد — ۶ موکل، ۶ پرونده، ۶ جلسه، ۸ تراکنش، ۸ اقدام، سربرگ، رزومه‌ی منتشرشده')
  console.log(`   رزومه‌ی عمومی: /vakil/${slug}`)
  console.log('   ورود با رمز عبور (نه پیامک):')
  for (const p of PEOPLE) {
    console.log(`     ${p.mobile} — ${p.fullName} · ${p.roleKey} · ${p.planKey}`)
  }
}

main()
  .catch((e) => {
    console.error('❌', e.message)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
