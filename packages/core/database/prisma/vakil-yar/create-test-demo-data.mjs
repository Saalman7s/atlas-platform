// پرکردن تنانتِ تستِ موجود (`atlas-test-users` — ساخته‌شده توسط create-test-users.mjs،
// همین پوشه) با داده‌ی عملیاتیِ باورپذیر و حجم‌دار، تا داشبورد/لیست‌ها/نمودارها در
// جلسه‌ی نمایش خالی نباشند (VKL-M9-1).
//
// چرا جدا از create-demo-tenant.mjs: آن فایل تنانت و کاربرهای خودش را می‌سازد
// (اسلاگ `demo`) و روی production به‌عنوان مؤسسه‌ی نمایشی جداگانه نشسته است
// (کامیت b0627495). این فایل کاربر/تنانت نمی‌سازد — فقط تنانتِ تستِ
// create-test-users.mjs را که از قبل هست پر می‌کند، و هیچ‌وقت کاربر/عضویت تازه
// نمی‌سازد.
//
// داده‌ی نمونه (اسم موکل، نوع پرونده، دادگاه، شهر، دسته‌ی تراکنش) عیناً از
// create-demo-tenant.mjs (کامیت b0627495) و seed-demo-users.ts کپی شده — چیزی
// اینجا اختراع نشده. برای رسیدن به حجم خواسته‌شده (۲۵ موکل/۴۰ پرونده/۶۰ جلسه/
// ۸۰ تراکنش/۶۰ اقدام) همین آرایه‌های پایه با چرخش (cycle مُد طول آرایه) و افستِ
// تاریخ/شماره‌ی متفاوت در هر چرخه تکرار می‌شوند.
//
// idempotent با الگوی «پاک‌و-از-نو» (مثل create-demo-tenant.mjs)، نه افزودنی مثل
// create-test-users.mjs: هر اجرا فقط ردیف‌های خودِ همین اسکریپت را حذف می‌کند —
// هرگز پرونده‌/موکل/تراکنش/اقدامِ پایه‌ی create-test-users.mjs را.
// نشانه‌ی مالکیت (VKL-M9-3 — بدون نشانه‌ی نمایشی، چون این دیتا باید واقعی‌نما باشد):
// همه‌چیزِ تنانتِ تست به‌جز ردیف‌های پایه‌ی create-test-users.mjs — که با شناسه‌ی
// ثابتِ آن اسکریپت (BASE_CASE_NUMBERS، BASE_CLIENT_MOBILE — کپیِ عمدیِ همان
// ثابت‌ها، نه import، چون آن فایل main() را در زمان import اجرا می‌کند) حذف
// می‌شوند. BASE_CASE_NUMBERS هم مقدار تازه هم legacy را دارد تا رکوردهای پایه‌ی
// قدیمی روی production هم محافظت شوند.
//   جلسات دادگاه نشانه‌ی خودشان را ندارند — همیشه با caseId از پرونده‌های بالا
//   پیدا/حذف می‌شوند (FK)، پس نشانه‌ی جدا لازم نیست.
// --remove ی create-test-users.mjs این مدل‌ها را با فیلتر tenantId (نه نشانه‌ی ما)
// حذف می‌کند، پس همه‌چیزِ این فایل را هم پاک می‌کند — بدون نیاز به تغییر آن فایل.
//
// اجرا (dev یا production، فایل داخل ایمیج است):
//   node prisma/vakil-yar/create-test-demo-data.mjs [--dry-run]
//   node prisma/vakil-yar/create-test-demo-data.mjs --golden-supervisor   # فقط تغییر طرح
//   node prisma/vakil-yar/create-test-demo-data.mjs --basic-supervisor   # برگشت به طرح پایه
//
// --dry-run فقط می‌شمارد؛ هیچ نوشتن/حذفی روی دیتابیس نمی‌زند.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

const DRY = process.argv.includes('--dry-run')
const GOLDEN = process.argv.includes('--golden-supervisor')
const BASIC = process.argv.includes('--basic-supervisor')

const TENANT_SLUG = 'atlas-test-users'
// شناسه‌ی ردیف‌های پایه‌ی create-test-users.mjs (کپیِ عمدی، نه import — توضیح بالا).
// هر دو مقدار (تازه + legacy) تا رکورد پایه‌ی قدیمیِ production هم محافظت شود.
const BASE_CLIENT_MOBILE = '09150000090'
const BASE_CASE_NUMBERS = ['1404099873400901', 'TEST-0000001']
const SUP_MOBILE = '09120000090'
const IND_MOBILE = '09120000091'
const TRA_MOBILE = '09120000092'

const DAY = 24 * 60 * 60 * 1000
const log = (...a) => console.log(...a)

/** تاریخ نسبت به امروزِ تهران، با ساعت صریح — عیناً تابع `at()` ی
 * create-demo-tenant.mjs (همان دلیل: کانتینر UTC است، بدون افست صریح «۱۰:۰۰»
 * در UI می‌شود «۱۳:۳۰» و جلسات پیش‌رو می‌توانند در گذشته بیفتند). */
function at(daysFromNow, clock = '09:00') {
  const base = new Date(Date.now() + daysFromNow * DAY)
  const ymd = base.toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' })
  return new Date(`${ymd}T${clock}:00+03:30`)
}

/** سال جلالی واقعیِ یک تاریخ — برای entryYear/closureYear (schema: عدد سال
 * جلالی، نه DateTime). Node با ICU کامل از calendar=persian پشتیبانی می‌کند. */
function jalaliYear(date) {
  const s = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', timeZone: 'Asia/Tehran' }).format(date)
  return Number(s.replace(/\D/g, ''))
}

const pick = (arr, i) => arr[i % arr.length]
const cycleOf = (arr, i) => Math.floor(i / arr.length)

// ── داده‌ی پایه — عیناً کپی از create-demo-tenant.mjs (۶ مورد اول، کامیت
// b0627495) و seed-demo-users.ts (۲ موردِ بانک کشاورزی/محمدرضا یوسفی)، بسطِ
// ۱۷ موکلِ تازه برای رسیدن به ۲۵ بدون تکرار نام (دستور سعید، VKL-M9-3). ──────
const CLIENT_TEMPLATES = [
  { fullName: 'شرکت پترو صنعت خراسان', mobile: '09151112233', nationalCode: '10380123456', address: 'مشهد، شهرک صنعتی توس، فاز ۲', note: 'شخص حقوقی — مکاتبات از طریق مدیر حقوقی' },
  { fullName: 'رضا محمودی', mobile: '09151234567', nationalCode: '0923456789', address: 'مشهد، بلوار وکیل‌آباد، کوچه ۱۲' },
  { fullName: 'سمیه اکبری', mobile: '09359876543', nationalCode: '0944445566', address: 'مشهد، بلوار سجاد' },
  { fullName: 'مؤسسه‌ی عمران توس', mobile: '05137654321', nationalCode: '10389876543', address: 'تهران، خیابان ولیعصر' },
  { fullName: 'مهدی زمانی', mobile: '09123334455', nationalCode: '0012345678', address: 'تهران، سعادت‌آباد' },
  { fullName: 'حسین قربانی', mobile: '09153337788', nationalCode: '0937778899', address: 'مشهد، احمدآباد' },
  { fullName: 'بانک کشاورزی — شعبه مشهد', mobile: '09151119900', nationalCode: '10380099001', address: 'مشهد، میدان شهدا' },
  { fullName: 'محمدرضا یوسفی', mobile: '09121119911', nationalCode: '0051112233', address: 'تهران، نارمک' },
  { fullName: 'نیلوفر شریفی', mobile: '09121237788', nationalCode: '0066677788', address: 'تهران، خیابان آزادی' },
  { fullName: 'کامبیز رستگار', mobile: '09151119922', nationalCode: '0937712345', address: 'مشهد، بلوار امامت' },
  { fullName: 'پریسا نجفی', mobile: '09359871234', nationalCode: '0944456789', address: 'مشهد، خیابان دانش‌آموز' },
  { fullName: 'داریوش ابراهیمی', mobile: '09121114455', nationalCode: '0012398765', address: 'تهران، میدان ونک' },
  { fullName: 'مریم صالحی', mobile: '09151239900', nationalCode: '0931234567', address: 'مشهد، بلوار فردوسی' },
  { fullName: 'بهزاد کریمی', mobile: '09123456789', nationalCode: '0071234567', address: 'تهران، پاسداران' },
  { fullName: 'شیرین عبدی', mobile: '09351119988', nationalCode: '0945566778', address: 'مشهد، بلوار پیروزی' },
  { fullName: 'فرهاد نعمتی', mobile: '09121239988', nationalCode: '0081234567', address: 'تهران، شهرک غرب' },
  { fullName: 'ناهید جعفری', mobile: '09151237766', nationalCode: '0932234567', address: 'مشهد، بلوار هاشمیه' },
  { fullName: 'رامین حیدری', mobile: '09125557788', nationalCode: '0061122334', address: 'تهران، نیاوران' },
  { fullName: 'الهام رضایی', mobile: '09359998877', nationalCode: '0943344556', address: 'مشهد، قاسم‌آباد' },
  { fullName: 'سعید باقری', mobile: '09123337799', nationalCode: '0052233445', address: 'تهران، شهرآرا' },
  { fullName: 'طاهره موسوی', mobile: '09151116688', nationalCode: '0935566778', address: 'مشهد، احمدآباد، خیابان دانش ۱۴' },
  { fullName: 'آرش فرجی', mobile: '09126667788', nationalCode: '0063344556', address: 'تهران، یوسف‌آباد' },
  { fullName: 'لیلا شکری', mobile: '09359112233', nationalCode: '0947788990', address: 'مشهد، بلوار وکیل‌آباد، کوچه ۴۰' },
  { fullName: 'حمیدرضا امینی', mobile: '09121118899', nationalCode: '0074455667', address: 'تهران، جنت‌آباد' },
  { fullName: 'شرکت بازرگانی پارس جنوب', mobile: '05132234455', nationalCode: '10384455667', address: 'مشهد، بازار رضا', note: 'شخص حقوقی — مکاتبات از طریق مدیر حقوقی' },
]

// filedDaysAgo/nextSessionDays/closedDaysAgo عیناً از create-demo-tenant.mjs و
// seed-demo-users.ts — برای چرخه‌های بعدی با افستِ ثابت کمی جابه‌جا می‌شوند تا
// سال ورود/مختومه و تاریخ‌ها پخش شوند، نه تکرار دقیق. opposingParty دیگر داخل این
// آرایه نیست — OPPOSING_PARTY_VARIANTS زیر (هم‌اندیس) برای هر چرخه یک نام تازه
// می‌دهد تا در ۴۰ پرونده یک طرف مقابل عیناً تکرار نشود (دستور سعید، VKL-M9-3؛
// نهادهای دولتی تکرارشونده‌ی واقعی مثل ادارات کار استثنا هستند).
const CASE_TEMPLATES = [
  { court: 'دادگاه عمومی حقوقی مشهد', branch: 'شعبه ۱۴', caseType: 'CIVIL', subject: 'مطالبه‌ی وجه چک', status: 'OPEN', judicialComplex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', roleInCase: 'خواهان', filedDaysAgo: 110, nextSessionDays: 1 },
  { court: 'دادسرای عمومی و انقلاب مشهد', branch: 'شعبه ۷ بازپرسی', caseType: 'CRIMINAL', subject: 'تصرف عدوانی ملک مسکونی', status: 'IN_COURT', judicialComplex: 'مجتمع قضایی امام خمینی', city: 'مشهد', roleInCase: 'شاکی', filedDaysAgo: 300, nextSessionDays: 4 },
  { court: 'دادگاه خانواده مشهد', branch: 'شعبه ۳', caseType: 'FAMILY', subject: 'مطالبه‌ی مهریه و نفقه', status: 'CLOSED_SETTLED', city: 'مشهد', roleInCase: 'وکیل خواهان', filedDaysAgo: 400, closedDaysAgo: 120, result: 'ختم به سازش' },
  { court: 'دادگاه عمومی حقوقی تهران', branch: 'شعبه ۲۱', caseType: 'COMMERCIAL', subject: 'فسخ قرارداد پیمانکاری', status: 'IN_PROGRESS', judicialComplex: 'مجتمع قضایی شهید بهشتی', city: 'تهران', roleInCase: 'خوانده', filedDaysAgo: 78, nextSessionDays: 11 },
  { court: 'دیوان عدالت اداری', branch: 'شعبه ۴۵', caseType: 'LABOR', subject: 'اعتراض به رأی هیأت تشخیص اداره کار', status: 'CLOSED_WON', city: 'تهران', roleInCase: 'وکیل شاکی', filedDaysAgo: 700, closedDaysAgo: 220, result: 'رأی به نفع موکل' },
  { court: 'دادگاه عمومی حقوقی مشهد', branch: 'شعبه ۹', caseType: 'CIVIL', subject: 'الزام به تنظیم سند رسمی', status: 'OPEN', judicialComplex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', roleInCase: 'خواهان', filedDaysAgo: 33, nextSessionDays: 7 },
  { court: 'دادگاه عمومی حقوقی مشهد', branch: 'شعبه ۲', caseType: 'COMMERCIAL', subject: 'وصول مطالبات ناشی از چک برگشتی', status: 'IN_PROGRESS', judicialComplex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', roleInCase: 'خواهان', filedDaysAgo: 63, nextSessionDays: 2 },
  { court: 'دیوان عدالت اداری', branch: 'شعبه ۱۲', caseType: 'LABOR', subject: 'اعتراض به رأی هیأت تشخیص اخراج', status: 'OPEN', city: 'تهران', roleInCase: 'خواهان', filedDaysAgo: 44, nextSessionDays: 16 },
]

// هم‌اندیس با CASE_TEMPLATES؛ هر زیرآرایه برای چرخه‌های پیاپی (cycleOf) یک طرفِ
// مقابل تازه می‌دهد. ردیف‌های تک‌عضوی (ادارات دولتی) عمداً در هر چرخه تکرار
// می‌شوند — در دنیای واقعی هم یک اداره‌ی کار در چند پرونده‌ی نامرتبط طرف است.
const OPPOSING_PARTY_VARIANTS = [
  ['شرکت آریا پلیمر', 'شرکت فولاد سبز شرق', 'بازرگانی توسعه مشهد', 'شرکت ساختمانی کوثر', 'صنایع غذایی گلستان'],
  ['علی صادقی', 'رسول کاظمی‌نژاد', 'جواد شریفی', 'بهرام قنبری', 'ماشاءالله تقوی'],
  ['سارا فلاحی', 'مینا رستمی', 'فریبا نوری', 'زینب عسگری', 'شهلا رمضانی'],
  ['شرکت ساختمانی البرز', 'شرکت عمران پارسیان', 'گروه ساختمانی سبلان', 'شرکت پیمانکاری آبادگران', 'شرکت فنی مهندسی سازه نو'],
  ['اداره کل تعاون، کار و رفاه اجتماعی خراسان رضوی'],
  ['مهدی رجبی', 'ابوالفضل سلطانی', 'غلامرضا یزدانی', 'ناصر محمدخانی', 'کیوان شاهرخی'],
  ['شرکت بازرگانی آریا', 'بازرگانی ایران‌کیش', 'شرکت تجاری خاوران', 'بازرگانی توس‌تجارت', 'شرکت بازرگانی سهند'],
  ['اداره کل تعاون، کار و رفاه اجتماعی استان تهران'],
]

// category/amount/description عیناً از create-demo-tenant.mjs. دو مورد آخر
// (اجاره/حقوق) caseId ندارند — همان‌طور که در فایل اصلی «هزینه‌ی اداری» بودند.
const TX_TEMPLATES = [
  { type: 'INCOME', amount: 180_000_000, description: 'حق‌الوکاله مرحله‌ی بدوی', category: 'حق‌الوکاله', linked: true },
  { type: 'EXPENSE', amount: 12_400_000, description: 'هزینه‌ی دادرسی', category: 'هزینه‌ی دادرسی', linked: true },
  { type: 'INCOME', amount: 45_000_000, description: 'علی‌الحساب موکل', category: 'حق‌الوکاله', linked: true },
  { type: 'INCOME', amount: 220_000_000, description: 'حق‌الوکاله مرحله‌ی تجدیدنظر', category: 'حق‌الوکاله', linked: true },
  { type: 'EXPENSE', amount: 30_000_000, description: 'هزینه‌ی کارشناسی رسمی', category: 'کارشناسی', linked: true },
  { type: 'INCOME', amount: 95_000_000, description: 'حق‌الوکاله دیوان عدالت اداری', category: 'حق‌الوکاله', linked: true },
  { type: 'EXPENSE', amount: 65_000_000, description: 'اجاره‌ی دفتر', category: 'اداری', linked: false },
  { type: 'EXPENSE', amount: 48_000_000, description: 'حقوق کارآموزان', category: 'حقوق و دستمزد', linked: false },
]

const CHECKLIST_TEMPLATES = [
  { title: 'تهیه‌ی رونوشت مصدق سند مالکیت', dueDaysOffset: -6, done: true, linked: true, assignedByRole: 'SUPERVISOR', role: 'TRAINEE' },
  { title: 'ثبت دادخواست در سامانه‌ی ثنا', dueDaysOffset: -4, done: true, linked: false, assignedByRole: 'SUPERVISOR', role: 'TRAINEE' },
  { title: 'پیگیری ابلاغ اوراق قضایی', dueDaysOffset: -2, done: true, linked: true, assignedByRole: 'SUPERVISOR', role: 'TRAINEE' },
  { title: 'تنظیم لایحه‌ی دفاعیه', dueDaysOffset: 2, done: false, linked: true, assignedByRole: 'SUPERVISOR', role: 'TRAINEE' },
  { title: 'اخذ گواهی عدم حضور خوانده', dueDaysOffset: 4, done: false, linked: false, role: 'TRAINEE' },
  { title: 'پیگیری تلفنی موکل پیش از جلسه', dueDaysOffset: null, done: false, linked: false, role: 'TRAINEE' },
  { title: 'بازبینی لایحه‌ی کارآموزان پیش از ثبت', dueDaysOffset: 1, done: false, linked: false, role: 'SUPERVISOR' },
  { title: 'تنظیم صورت‌جلسه‌ی سازش', dueDaysOffset: 3, done: false, linked: false, role: 'INDEPENDENT' },
]

const CLIENT_COUNT = 25
const CASE_COUNT = 40
const SESSION_COUNT = 60
const TX_COUNT = 80
const CHECKLIST_COUNT = 60

async function assertTenant() {
  const tenant = await db.tenant.findUnique({ where: { slug: TENANT_SLUG } })
  if (!tenant) {
    throw new Error(
      `تنانت تست «${TENANT_SLUG}» پیدا نشد — اول create-test-users.mjs را اجرا کن (همین پوشه).`,
    )
  }
  return tenant
}

async function getLawyerMemberships(tenantId) {
  const wanted = { SUPERVISOR: SUP_MOBILE, INDEPENDENT: IND_MOBILE, TRAINEE: TRA_MOBILE }
  const result = {}
  for (const [role, mobile] of Object.entries(wanted)) {
    const user = await db.user.findUnique({ where: { mobile } })
    if (!user) throw new Error(`کاربر تست ${role} (${mobile}) پیدا نشد — اول create-test-users.mjs را اجرا کن.`)
    const membership = await db.membership.findUnique({ where: { userId_tenantId: { userId: user.id, tenantId } } })
    if (!membership) throw new Error(`عضویت ${role} در تنانت تست پیدا نشد.`)
    result[role] = { userId: user.id, membershipId: membership.id }
  }
  return result
}

/** حذف ردیف‌های خودِ این اسکریپت — هرگز ردیف‌های پایه‌ی create-test-users.mjs.
 * شناسایی دیگر با نشانه‌ی نمایشی نیست (داده باید واقعی‌نما بماند، VKL-M9-3)،
 * بلکه با استثناکردن ردیف‌های پایه از طریق BASE_CASE_NUMBERS/BASE_CLIENT_MOBILE:
 * «همه‌چیزِ تنانت به‌جز پرونده‌/موکل پایه، و تراکنش/اقدامی که به پرونده‌ی پایه
 * وصل نیست» — پرونده/تراکنش/اقدامِ پایه همیشه دقیقاً یکی است و همیشه caseId دارد،
 * پس caseId:null هم همیشه مال همین اسکریپت است. ترتیب از وابسته به مرجع تا FK
 * نشکند. */
async function removeOwnRows(tenantId) {
  const ourCases = await db.case.findMany({ where: { tenantId, caseNumber: { notIn: BASE_CASE_NUMBERS } } })
  const caseIds = ourCases.map((c) => c.id)

  if (caseIds.length) await db.courtSession.deleteMany({ where: { tenantId, caseId: { in: caseIds } } })
  await db.transaction.deleteMany({ where: { tenantId, OR: [{ caseId: null }, { caseId: { in: caseIds } }] } })
  await db.checklistItem.deleteMany({ where: { tenantId, OR: [{ caseId: null }, { caseId: { in: caseIds } }] } })
  if (caseIds.length) await db.case.deleteMany({ where: { id: { in: caseIds } } })
  await db.client.deleteMany({ where: { tenantId, mobile: { not: BASE_CLIENT_MOBILE } } })

  return caseIds.length
}

async function runSupervisorPlan() {
  const targetPlan = GOLDEN ? 'golden' : 'supervisor-basic'
  const tenant = await assertTenant()
  const supUser = await db.user.findUnique({ where: { mobile: SUP_MOBILE } })
  if (!supUser) throw new Error(`کاربر سرپرست تست (${SUP_MOBILE}) پیدا نشد — اول create-test-users.mjs را اجرا کن.`)

  const sub = await db.subscription.findFirst({ where: { userId: supUser.id } })
  if (!sub) {
    log(`⚠️ اشتراکی برای سرپرست تست پیدا نشد — ${DRY ? 'می‌ساختیم' : 'می‌سازیم'} (${targetPlan}).`)
    if (!DRY) await db.subscription.create({ data: { userId: supUser.id, planKey: targetPlan, paidByTenantId: tenant.id } })
  } else if (sub.planKey === targetPlan) {
    log(`ℹ️ اشتراک سرپرست از قبل روی «${targetPlan}» است — تغییری لازم نیست.`)
  } else {
    log(`🔁 اشتراک سرپرست: «${sub.planKey}» → «${targetPlan}»${DRY ? ' (dry-run)' : ''}`)
    if (!DRY) await db.subscription.update({ where: { id: sub.id }, data: { planKey: targetPlan } })
  }
}

async function runGenerate() {
  const tenant = await assertTenant()
  const mem = await getLawyerMemberships(tenant.id)
  const roles = ['SUPERVISOR', 'INDEPENDENT', 'TRAINEE']

  if (!DRY) {
    const removedCases = await removeOwnRows(tenant.id)
    if (removedCases) log(`🧹 ${removedCases} پرونده‌ی قبلیِ همین اسکریپت (و وابسته‌هایش) پاک شد — بازسازی می‌شود.`)
  }

  if (DRY) {
    log('📋 شمارش (dry-run — فقط حجم هدف، هیچ نوشتن/حذفی انجام نشد):')
    log(`   client: ${CLIENT_COUNT}`)
    log(`   case: ${CASE_COUNT}`)
    log(`   courtSession: ${SESSION_COUNT}`)
    log(`   transaction: ${TX_COUNT}`)
    log(`   checklistItem: ${CHECKLIST_COUNT}`)
    return
  }

  // ── موکلین ─────────────────────────────────────────────────────────────
  const clients = await Promise.all(
    Array.from({ length: CLIENT_COUNT }, (_, i) => {
      const t = pick(CLIENT_TEMPLATES, i)
      const cycle = cycleOf(CLIENT_TEMPLATES, i)
      const mobile = cycle === 0 ? t.mobile : t.mobile.slice(0, 7) + String(9000 + i).slice(-4)
      return db.client.create({
        data: {
          tenantId: tenant.id, fullName: t.fullName, mobile, nationalCode: t.nationalCode, address: t.address,
          note: t.note ?? null,
        },
      })
    }),
  )

  // ── پرونده‌ها ──────────────────────────────────────────────────────────
  const cases = await Promise.all(
    Array.from({ length: CASE_COUNT }, (_, i) => {
      const templateIndex = i % CASE_TEMPLATES.length
      const t = CASE_TEMPLATES[templateIndex]
      const cycle = cycleOf(CASE_TEMPLATES, i)
      const client = clients[i % clients.length]
      const ownerRole = i % 2 === 0 ? 'SUPERVISOR' : 'INDEPENDENT'
      const filedAt = at(-(t.filedDaysAgo + cycle * 23))
      const entryYear = jalaliYear(filedAt)
      const isClosed = t.status.startsWith('CLOSED')
      const data = {
        tenantId: tenant.id, clientId: client.id,
        ownerMembershipId: mem[ownerRole].membershipId,
        assignedMembershipId: i % 3 !== 2 ? mem.TRAINEE.membershipId : null,
        // شماره‌ی پرونده‌ی واقعی‌نما: سال ورود + پیشوندِ ثابتِ شعبات + دنباله —
        // عیناً سبکِ create-demo-tenant.mjs (مثل 1405099873400123).
        caseNumber: `${entryYear}0998734${String(i + 1).padStart(5, '0')}`,
        branch: t.branch, court: t.court, caseType: t.caseType,
        opposingParty: pick(OPPOSING_PARTY_VARIANTS[templateIndex], cycle),
        subject: t.subject, status: t.status, judicialComplex: t.judicialComplex ?? null, city: t.city,
        roleInCase: t.roleInCase, filedAt, entryYear,
      }
      if (isClosed) {
        const closedAt = at(-(t.closedDaysAgo + cycle * 23))
        data.closedAt = closedAt
        data.closureYear = jalaliYear(closedAt)
        data.result = t.result
      } else {
        data.nextSessionAt = at(t.nextSessionDays + cycle * 5)
      }
      return db.case.create({ data })
    }),
  )

  // ── جلسات دادگاه — ۴۰ جلسه‌ی اول (یکی به ازای هر پرونده) + ۲۰ جلسه‌ی دوم
  // برای نیمه‌ی اول پرونده‌ها، تا هم تقویم هم داشبورد «جلسات پیش‌رو» پر باشد. ──
  const sessionRows = []
  cases.forEach((c, i) => {
    const t = pick(CASE_TEMPLATES, i)
    const primaryAt = c.nextSessionAt ?? c.closedAt ?? at(-10)
    sessionRows.push({ tenantId: tenant.id, caseId: c.id, sessionAt: primaryAt, location: `${t.judicialComplex ?? t.court} — ${t.branch}`, note: 'جلسه‌ی رسیدگی' })
  })
  for (let i = 0; i < SESSION_COUNT - CASE_COUNT; i++) {
    const c = cases[i % cases.length]
    const t = pick(CASE_TEMPLATES, i)
    sessionRows.push({ tenantId: tenant.id, caseId: c.id, sessionAt: at(14 + i % 60), location: `${t.judicialComplex ?? t.court} — ${t.branch}`, note: 'جلسه‌ی بعدی — پیگیری' })
  }
  await db.courtSession.createMany({ data: sessionRows })

  // ── تراکنش‌ها — روی ۱۲ ماه گذشته پخش می‌شوند. ────────────────────────────
  const txRows = Array.from({ length: TX_COUNT }, (_, i) => {
    const t = pick(TX_TEMPLATES, i)
    const role = roles[i % roles.length]
    const occurredAt = at(-Math.round(5 + i * (360 / TX_COUNT)))
    const row = {
      tenantId: tenant.id, membershipId: mem[role].membershipId, type: t.type, amount: t.amount,
      description: t.description, category: t.category, occurredAt,
    }
    if (t.linked) {
      const c = cases[i % cases.length]
      row.caseId = c.id
      row.clientId = c.clientId
    }
    return row
  })
  await db.transaction.createMany({ data: txRows })

  // ── چک‌لیست ────────────────────────────────────────────────────────────
  const checklistRows = Array.from({ length: CHECKLIST_COUNT }, (_, i) => {
    const t = pick(CHECKLIST_TEMPLATES, i)
    const cycle = cycleOf(CHECKLIST_TEMPLATES, i)
    const row = {
      tenantId: tenant.id, membershipId: mem[t.role].membershipId,
      title: t.title,
      done: cycle % 2 === 0 ? t.done : !t.done,
      dueDate: t.dueDaysOffset == null ? null : at(t.dueDaysOffset + cycle * 3),
    }
    if (t.assignedByRole) row.assignedByMembershipId = mem[t.assignedByRole].membershipId
    if (t.linked) row.caseId = cases[i % cases.length].id
    return row
  })
  await db.checklistItem.createMany({ data: checklistRows })

  log('')
  log('✅ داده‌ی نمایشیِ تنانتِ تست آماده شد:')
  log(`   client: ${clients.length}`)
  log(`   case: ${cases.length}`)
  log(`   courtSession: ${sessionRows.length}`)
  log(`   transaction: ${txRows.length}`)
  log(`   checklistItem: ${checklistRows.length}`)
}

async function main() {
  if (GOLDEN && BASIC) throw new Error('--golden-supervisor و --basic-supervisor با هم معنا ندارند.')
  log(GOLDEN || BASIC ? '🔁 تغییر طرح سرپرست آزمایشی…' : '🌱 ساخت داده‌ی نمایشی…', DRY ? '(dry-run)' : '')
  if (GOLDEN || BASIC) return runSupervisorPlan()
  return runGenerate()
}

main()
  .catch((e) => { console.error('❌', e.message); process.exit(1) })
  .finally(() => db.$disconnect())
