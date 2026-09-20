// فقط داده — جابه‌جایی یک قابلیت بین دو طرح یعنی ویرایش همین فایل، هیچ فایل منطقی دیگری
// لمس نمی‌شود. منبع فهرست قابلیت‌ها: docs/vakil-yar/PROJECT_CONTEXT.md §۴ (ماتریس دسترسی).
// چهار طرح فروشی طبق بند ۳ پیوست ۱ (سند امضایی ۱۴۰۵۰۵۱۱۴) — عدد از خودمان درنیامده:
// trainee-basic · independent-basic · supervisor-basic · golden (طرح طلایی — تصمیم ۱۴۰۵/۰۶/۲۶).
import { definePlanModel } from '@atlas/entitlements'
import type { Capability } from './capabilities'

export const planModel = definePlanModel<Capability>({
  mode: 'matrix',
  roles: ['TRAINEE', 'INDEPENDENT', 'SUPERVISOR', 'STAFF'],
  plans: [
    { key: 'trainee-basic', label: 'طرح پایه — وکیل کارآموز' },
    { key: 'independent-basic', label: 'طرح پایه — وکیل مستقل' },
    { key: 'supervisor-basic', label: 'طرح پایه — وکیل سرپرست' },
    { key: 'golden', label: 'طرح طلایی' },
  ],
  capabilities: [
    // وکیل کارآموز
    { key: 'case.view.assigned', label: 'مشاهده‌ی پرونده‌های ارجاعی' },
    { key: 'session.view', label: 'مشاهده‌ی جلسات دادگاه' },
    { key: 'checklist.manage', label: 'مدیریت چک‌لیست اقدامات' },
    { key: 'lawreference.search', label: 'جست‌وجوی بانک قوانین' },
    { key: 'case.report.personal', label: 'گزارش شخصی پرونده‌ها' },
    { key: 'barcode.scan', label: 'بارکدخوان پرونده' },
    { key: 'voice.note.use', label: 'یادداشت صوتی' },
    // وکیل مستقل
    { key: 'case.manage.own', label: 'ثبت و مدیریت پرونده‌ی شخصی' },
    { key: 'client.manage', label: 'مدیریت موکلین' },
    { key: 'finance.simple.manage', label: 'حساب مالی ساده' },
    { key: 'case.report.chart', label: 'آنالیز و گزارش نموداری پرونده' },
    { key: 'booking.link.manage', label: 'نوبت‌دهی آنلاین' },
    { key: 'client.sms.reminder', label: 'یادآوری پیامکی به موکل' },
    { key: 'letterhead.custom.upload', label: 'سربرگ اختصاصی' },
    { key: 'businesscard.digital.use', label: 'کارت ویزیت الکترونیک' },
    { key: 'document.archive.manage', label: 'آرشیو مدارک' },
    { key: 'video.conference.use', label: 'جلسات تصویری' },
    { key: 'voice.assistant.use', label: 'دستیار صوتی' },
    // مشترک هر سه نقش (طرح طلایی) — انتشار محتوای عمومی وکیل. قیمت طرح طلایی برای
    // کارآموز/مستقل/سرپرست یکسان است و رزومه‌ی S1-E هم از قبل به هر سه‌شان زیر طرح
    // طلایی باز است؛ مقاله امتداد طبیعی همان پروفایل عمومی است، نه امتیاز ویژه‌ی یک نقش.
    { key: 'content.publish', label: 'انتشار مقاله' },
    // وکیل سرپرست
    { key: 'trainee.manage', label: 'تعریف کارآموز' },
    { key: 'case.assign', label: 'تخصیص پرونده به کارآموز' },
    { key: 'case.view.office', label: 'مشاهده‌ی همه‌ی پرونده‌های دفتر' },
    { key: 'task.manage', label: 'مدیریت وظایف' },
    { key: 'accounting.integrated.manage', label: 'حساب مالی یکپارچه‌ی دفتر' },
    { key: 'client.finance.manage', label: 'مدیریت مالی موکلین' },
    { key: 'chat.internal.use', label: 'چت داخلی' },
    { key: 'client.notify', label: 'اطلاع‌رسانی به موکل' },
    { key: 'bi.dashboard.view', label: 'داشبورد تحلیلی (BI)' },
    { key: 'attendance.manage', label: 'حضور و غیاب' },
    { key: 'payroll.basic.calculate', label: 'محاسبه‌ی حقوق پایه' },
    { key: 'staff.manage', label: 'مدیریت کارکنان و دسترسی‌ها' },
  ],
  // STAFF از هیچ طرحی چیزی نمی‌گیرد — فقط PermissionGrant (دسترسی سفارشی سرپرست)
  grantOnlyRoles: ['STAFF'],
  grants: {
    // ── matrix mode: کلید `${roleKey}:${planKey}` ──────────────────────────
    'TRAINEE:trainee-basic': [
      'case.view.assigned', 'case.manage.own', 'session.view', 'checklist.manage', 'lawreference.search',
    ],
    'TRAINEE:golden': [
      'case.view.assigned', 'case.manage.own', 'session.view', 'checklist.manage', 'lawreference.search',
      'case.report.personal', 'barcode.scan', 'voice.note.use', 'content.publish',
    ],
    // session.view هم اضافه شد: جلسه‌ی دادگاه را هر سه نقش می‌بینند (وکیل مستقل خودش
    // جلسه ثبت می‌کند، سرپرست کل پرونده‌های دفتر را می‌بیند)؛ تقویم به این قابلیت گیت شده است.
    'INDEPENDENT:independent-basic': ['case.manage.own', 'client.manage', 'finance.simple.manage', 'session.view'],
    'INDEPENDENT:golden': [
      'case.manage.own', 'client.manage', 'finance.simple.manage', 'session.view',
      'case.report.chart', 'booking.link.manage', 'client.sms.reminder',
      'letterhead.custom.upload', 'businesscard.digital.use', 'document.archive.manage',
      'video.conference.use', 'barcode.scan', 'voice.assistant.use', 'content.publish',
    ],
    // client.manage به هر دو طرح سرپرست اضافه شد: بند ۲-۳ پیوست قرارداد به سرپرست
    // «مشاهده‌ی کل پرونده‌های دفتر» می‌دهد (case.view.office) و پرونده بدون موکلش
    // معنا ندارد — بدون این قابلیت، صفحه/API موکلین (گیت‌شده روی client.manage طبق
    // اصلاح امنیتی همین نشست) سرپرست را هم می‌بست، درحالی‌که او باید موکلین دفتر
    // خودش را ببیند، نه فقط وکیل مستقل صاحب موکل.
    'SUPERVISOR:supervisor-basic': ['trainee.manage', 'case.assign', 'case.view.office', 'session.view', 'client.manage'],
    'SUPERVISOR:golden': [
      'trainee.manage', 'case.assign', 'case.view.office', 'session.view', 'client.manage',
      'task.manage', 'accounting.integrated.manage', 'client.finance.manage',
      'chat.internal.use', 'client.notify', 'bi.dashboard.view',
      'attendance.manage', 'payroll.basic.calculate', 'staff.manage',
      // سرپرستی که کل پرونده‌های دفتر را می‌بیند (case.view.office) باید نمودار
      // تفکیک همان پرونده‌ها را هم ببیند. bi.dashboard.view داشبورد مدیریتیِ
      // اسپرینت ۳ است و جای این را نمی‌گیرد — دامنه‌ی متفاوتی دارد.
      'case.report.chart', 'content.publish',
    ],

    // ── levels mode: کلید `planKey` — فقط افزوده‌ی همان سطح، نه تجمیع‌شده
    // (resolveCapabilities خودش تجمیع می‌کند). این بخش فقط برای معیار پذیرش #۲
    // (تعویض mode بدون تغییر کد) لازم است — مدل «چهار پنل» هنوز دقیق طراحی نشده
    // (بند ۳ spec؛ رجوع به architecture/پنل کارآموز.pdf)، پس این یک زنجیره‌ی
    // معقول و مستندشده است، نه چیزی که کارفرما تأیید کرده: هر سطح، طرح پایه‌ی
    // همان نقش را اضافه می‌کند و «طلایی» همه‌ی امکانات ویژه‌ی هر سه نقش را یکجا می‌دهد.
    'trainee-basic': ['case.view.assigned', 'case.manage.own', 'session.view', 'checklist.manage', 'lawreference.search'],
    'independent-basic': ['client.manage', 'finance.simple.manage'],
    'supervisor-basic': ['trainee.manage', 'case.assign', 'case.view.office'],
    golden: [
      'case.report.personal', 'barcode.scan', 'voice.note.use',
      'case.report.chart', 'booking.link.manage', 'client.sms.reminder',
      'letterhead.custom.upload', 'businesscard.digital.use', 'document.archive.manage',
      'video.conference.use', 'voice.assistant.use', 'content.publish',
      'task.manage', 'accounting.integrated.manage', 'client.finance.manage',
      'chat.internal.use', 'client.notify', 'bi.dashboard.view',
      'attendance.manage', 'payroll.basic.calculate', 'staff.manage',
    ],
  },
})
