// S1-T — داده‌ی نمونه‌ی صفحات «به‌زودی».
// قاعده‌ی ۵ PROJECT_CONTEXT: این داده **هرگز** وارد دیتابیس نمی‌شود و همیشه با
// <SampleDataNotice /> یا <ComingSoon /> همراه است تا کاربر آن را داده‌ی واقعی خودش نپندارد.

export type SampleCase = {
  id: string
  caseNumber: string
  archiveNumber: string
  subject: string
  client: string
  caseType: string
  court: string
  complex: string
  city: string
  branch: string
  status: string
  result: string
  entryYear: string
  progress: number
  nextSession?: string
}

export const sampleCases: SampleCase[] = [
  { id: 'c1', caseNumber: '۱۴۰۵۰۹۹۸۷۳۴۰۰۱۲۳', archiveNumber: 'ب-۱۰۲۴', subject: 'مطالبه‌ی وجه چک', client: 'شرکت پترو صنعت خراسان', caseType: 'حقوقی', court: 'دادگاه عمومی حقوقی', complex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', branch: 'شعبه ۱۴', status: 'در جریان بررسی', result: '—', entryYear: '۱۴۰۵', progress: 45, nextSession: '۱۴۰۵/۰۶/۲۳ — ۱۰:۰۰' },
  { id: 'c2', caseNumber: '۱۴۰۴۰۹۹۸۷۳۴۰۰۴۵۶', archiveNumber: 'ب-۰۹۸۷', subject: 'تصرف عدوانی ملک مسکونی', client: 'آقای رضا محمودی', caseType: 'کیفری', court: 'دادسرای عمومی و انقلاب', complex: 'مجتمع قضایی امام خمینی', city: 'مشهد', branch: 'شعبه ۷ بازپرسی', status: 'در دادگاه', result: '—', entryYear: '۱۴۰۴', progress: 70, nextSession: '۱۴۰۵/۰۶/۲۵ — ۰۹:۳۰' },
  { id: 'c3', caseNumber: '۱۴۰۴۰۹۹۸۷۳۴۰۰۷۸۹', archiveNumber: 'ب-۰۸۵۱', subject: 'مطالبه‌ی مهریه و نفقه', client: 'خانم سمیه اکبری', caseType: 'خانواده', court: 'دادگاه خانواده', complex: 'مجتمع قضایی خانواده', city: 'مشهد', branch: 'شعبه ۳', status: 'مختومه با سازش', result: 'سازش', entryYear: '۱۴۰۴', progress: 100 },
  { id: 'c4', caseNumber: '۱۴۰۵۰۹۹۸۷۳۴۰۰۲۲۱', archiveNumber: 'ب-۱۱۰۳', subject: 'فسخ قرارداد پیمانکاری', client: 'مؤسسه‌ی عمران توس', caseType: 'تجاری', court: 'دادگاه عمومی حقوقی', complex: 'مجتمع قضایی شهید بهشتی', city: 'تهران', branch: 'شعبه ۲۱', status: 'در حال پیگیری', result: '—', entryYear: '۱۴۰۵', progress: 30, nextSession: '۱۴۰۵/۰۷/۰۲ — ۱۱:۰۰' },
  { id: 'c5', caseNumber: '۱۴۰۳۰۹۹۸۷۳۴۰۰۳۳۴', archiveNumber: 'ب-۰۶۴۲', subject: 'اعتراض به رأی هیأت تشخیص اداره کار', client: 'آقای مهدی زمانی', caseType: 'کار', court: 'دیوان عدالت اداری', complex: 'دیوان عدالت اداری', city: 'تهران', branch: 'شعبه ۴۵', status: 'مختومه به نفع موکل', result: 'محکومیت خوانده', entryYear: '۱۴۰۳', progress: 100 },
  { id: 'c6', caseNumber: '۱۴۰۵۰۹۹۸۷۳۴۰۰۵۶۷', archiveNumber: 'ب-۱۱۴۵', subject: 'الزام به تنظیم سند رسمی', client: 'آقای حسین قربانی', caseType: 'حقوقی', court: 'دادگاه عمومی حقوقی', complex: 'مجتمع قضایی شهید مدرس', city: 'مشهد', branch: 'شعبه ۹', status: 'در جریان بررسی', result: '—', entryYear: '۱۴۰۵', progress: 20, nextSession: '۱۴۰۵/۰۶/۲۸ — ۰۸:۳۰' },
]

/** آنالیز پرونده — S1-K */
export const caseTypeBreakdown = [
  { name: 'حقوقی', value: 34 },
  { name: 'کیفری', value: 21 },
  { name: 'خانواده', value: 17 },
  { name: 'تجاری', value: 12 },
  { name: 'کار', value: 8 },
  { name: 'اداری', value: 5 },
]

export const caseStatusBreakdown = [
  { name: 'در جریان بررسی', value: 23 },
  { name: 'در حال پیگیری', value: 18 },
  { name: 'در دادگاه', value: 14 },
  { name: 'متوقف', value: 4 },
  { name: 'مختومه', value: 38 },
]

export const caseComplexBreakdown = [
  { name: 'شهید مدرس', value: 28 },
  { name: 'امام خمینی', value: 19 },
  { name: 'خانواده', value: 17 },
  { name: 'شهید بهشتی', value: 11 },
  { name: 'دیوان عدالت', value: 6 },
]

export const caseYearTrend = [
  { name: '۱۴۰۱', ورودی: 22, مختومه: 18 },
  { name: '۱۴۰۲', ورودی: 31, مختومه: 25 },
  { name: '۱۴۰۳', ورودی: 28, مختومه: 30 },
  { name: '۱۴۰۴', ورودی: 41, مختومه: 33 },
  { name: '۱۴۰۵', ورودی: 19, مختومه: 9 },
]

export const caseResultBreakdown = [
  { name: 'به نفع موکل', value: 24 },
  { name: 'سازش', value: 9 },
  { name: 'به ضرر موکل', value: 5 },
  { name: 'در جریان', value: 59 },
]

/** تقویم — S1-I */
export type SampleEvent = {
  day: number
  title: string
  time: string
  kind: 'session' | 'deadline' | 'task' | 'appointment'
  caseRef?: string
}

export const sampleCalendarEvents: SampleEvent[] = [
  { day: 3, title: 'جلسه‌ی دادگاه — مطالبه‌ی وجه چک', time: '۱۰:۰۰', kind: 'session', caseRef: 'ب-۱۰۲۴' },
  { day: 5, title: 'مهلت ارائه‌ی لایحه‌ی دفاعیه', time: 'پایان وقت اداری', kind: 'deadline', caseRef: 'ب-۰۹۸۷' },
  { day: 8, title: 'مشاوره‌ی حضوری — خانم اکبری', time: '۱۶:۳۰', kind: 'appointment' },
  { day: 12, title: 'جلسه‌ی بازپرسی — تصرف عدوانی', time: '۰۹:۳۰', kind: 'session', caseRef: 'ب-۰۹۸۷' },
  { day: 12, title: 'تهیه‌ی رونوشت مصدق مدارک', time: 'تا ۱۴:۰۰', kind: 'task', caseRef: 'ب-۱۱۰۳' },
  { day: 17, title: 'مهلت تجدیدنظرخواهی', time: 'پایان وقت اداری', kind: 'deadline', caseRef: 'ب-۰۶۴۲' },
  { day: 21, title: 'جلسه‌ی دادگاه — الزام به تنظیم سند', time: '۰۸:۳۰', kind: 'session', caseRef: 'ب-۱۱۴۵' },
  { day: 23, title: 'ملاقات با موکل — مؤسسه‌ی عمران توس', time: '۱۱:۰۰', kind: 'appointment' },
  { day: 26, title: 'ارسال اظهارنامه', time: 'تا ۱۲:۰۰', kind: 'task', caseRef: 'ب-۱۱۰۳' },
  { day: 29, title: 'جلسه‌ی دادگاه — فسخ قرارداد پیمانکاری', time: '۱۱:۰۰', kind: 'session', caseRef: 'ب-۱۱۰۳' },
]

/** چک‌لیست اقدامات — S1-L */
export type SampleChecklistItem = {
  id: string
  title: string
  assignee: string
  caseRef: string
  due: string
  done: boolean
  overdue?: boolean
}

export const sampleChecklist: SampleChecklistItem[] = [
  { id: 'k1', title: 'تهیه‌ی رونوشت مصدق سند مالکیت', assignee: 'کارآموز — علی نوروزی', caseRef: 'ب-۱۰۲۴', due: '۱۴۰۵/۰۶/۱۴', done: true },
  { id: 'k2', title: 'ثبت دادخواست در سامانه‌ی ثنا', assignee: 'کارآموز — علی نوروزی', caseRef: 'ب-۱۱۴۵', due: '۱۴۰۵/۰۶/۱۶', done: true },
  { id: 'k3', title: 'پیگیری ابلاغ اوراق قضایی', assignee: 'کارآموز — مریم سلطانی', caseRef: 'ب-۰۹۸۷', due: '۱۴۰۵/۰۶/۱۸', done: true },
  { id: 'k4', title: 'تنظیم لایحه‌ی دفاعیه', assignee: 'کارآموز — علی نوروزی', caseRef: 'ب-۰۹۸۷', due: '۱۴۰۵/۰۶/۲۰', done: false },
  { id: 'k5', title: 'اخذ گواهی عدم حضور خوانده', assignee: 'کارآموز — مریم سلطانی', caseRef: 'ب-۱۱۰۳', due: '۱۴۰۵/۰۶/۱۱', done: false, overdue: true },
  { id: 'k6', title: 'تنظیم صورت‌جلسه‌ی سازش', assignee: 'کارآموز — مریم سلطانی', caseRef: 'ب-۰۸۵۱', due: '۱۴۰۵/۰۶/۲۴', done: false },
  { id: 'k7', title: 'پرداخت هزینه‌ی دادرسی مرحله‌ی تجدیدنظر', assignee: 'کارآموز — علی نوروزی', caseRef: 'ب-۰۶۴۲', due: '۱۴۰۵/۰۶/۰۹', done: false, overdue: true },
]

/** حساب مالی — S1-N */
export const sampleTransactions = [
  { id: 't1', date: '۱۴۰۵/۰۶/۱۸', title: 'حق‌الوکاله مرحله‌ی بدوی', category: 'حق‌الوکاله', client: 'شرکت پترو صنعت خراسان', caseRef: 'ب-۱۰۲۴', type: 'INCOME' as const, amount: 180_000_000 },
  { id: 't2', date: '۱۴۰۵/۰۶/۱۷', title: 'هزینه‌ی دادرسی', category: 'هزینه‌ی دادرسی', client: 'آقای رضا محمودی', caseRef: 'ب-۰۹۸۷', type: 'EXPENSE' as const, amount: 12_400_000 },
  { id: 't3', date: '۱۴۰۵/۰۶/۱۵', title: 'علی‌الحساب موکل', category: 'حق‌الوکاله', client: 'خانم سمیه اکبری', caseRef: 'ب-۰۸۵۱', type: 'INCOME' as const, amount: 45_000_000 },
  { id: 't4', date: '۱۴۰۵/۰۶/۱۲', title: 'اجاره‌ی دفتر — شهریور', category: 'هزینه‌ی دفتر', client: '—', caseRef: '—', type: 'EXPENSE' as const, amount: 65_000_000 },
  { id: 't5', date: '۱۴۰۵/۰۶/۱۰', title: 'حقوق کارآموز — شهریور', category: 'پرسنلی', client: '—', caseRef: '—', type: 'EXPENSE' as const, amount: 48_000_000 },
  { id: 't6', date: '۱۴۰۵/۰۶/۰۸', title: 'حق‌الوکاله مرحله‌ی تجدیدنظر', category: 'حق‌الوکاله', client: 'مؤسسه‌ی عمران توس', caseRef: 'ب-۱۱۰۳', type: 'INCOME' as const, amount: 220_000_000 },
  { id: 't7', date: '۱۴۰۵/۰۶/۰۵', title: 'هزینه‌ی کارشناسی رسمی', category: 'کارشناسی', client: 'آقای حسین قربانی', caseRef: 'ب-۱۱۴۵', type: 'EXPENSE' as const, amount: 30_000_000 },
]

export const financeMonthlyTrend = [
  { name: 'فروردین', درآمد: 320, هزینه: 180 },
  { name: 'اردیبهشت', درآمد: 410, هزینه: 205 },
  { name: 'خرداد', درآمد: 280, هزینه: 190 },
  { name: 'تیر', درآمد: 520, هزینه: 240 },
  { name: 'مرداد', درآمد: 445, هزینه: 215 },
  { name: 'شهریور', درآمد: 445, هزینه: 155 },
]

/** حضور و غیاب — S1-P */
export const sampleAttendance = [
  { id: 'a1', name: 'علی نوروزی', role: 'وکیل کارآموز', present: 22, absent: 1, leave: 2, late: 3, hours: '۱۷۶:۳۰' },
  { id: 'a2', name: 'مریم سلطانی', role: 'وکیل کارآموز', present: 24, absent: 0, leave: 1, late: 1, hours: '۱۹۲:۰۰' },
  { id: 'a3', name: 'زهرا کاظمی', role: 'منشی دفتر', present: 25, absent: 0, leave: 0, late: 0, hours: '۲۰۰:۰۰' },
  { id: 'a4', name: 'محمد رستمی', role: 'کارمند اداری', present: 20, absent: 3, leave: 2, late: 5, hours: '۱۶۰:۰۰' },
]

export const sampleAttendanceToday = [
  { id: 'a1', name: 'علی نوروزی', checkIn: '۰۸:۱۲', checkOut: '—', status: 'حاضر' },
  { id: 'a2', name: 'مریم سلطانی', checkIn: '۰۷:۵۵', checkOut: '—', status: 'حاضر' },
  { id: 'a3', name: 'زهرا کاظمی', checkIn: '۰۸:۰۰', checkOut: '۱۶:۰۰', status: 'خروج زده' },
  { id: 'a4', name: 'محمد رستمی', checkIn: '—', checkOut: '—', status: 'مرخصی' },
]

/** چت پیگیری — S1-M */
export const sampleThreads = [
  { id: 'th1', name: 'علی نوروزی', role: 'وکیل کارآموز', last: 'لایحه را تا فردا ظهر آماده می‌کنم.', time: '۱۰:۲۴', unread: 2 },
  { id: 'th2', name: 'مریم سلطانی', role: 'وکیل کارآموز', last: 'ابلاغیه‌ی شعبه ۷ رسید، پیوست کردم.', time: 'دیروز', unread: 0 },
  { id: 'th3', name: 'زهرا کاظمی', role: 'منشی دفتر', last: 'نوبت مشاوره‌ی ساعت ۱۶:۳۰ تأیید شد.', time: '۱۴۰۵/۰۶/۱۷', unread: 0 },
]

export const sampleMessages = [
  { id: 'm1', from: 'them', body: 'سلام استاد. پرونده‌ی مطالبه‌ی وجه چک را بررسی کردم.', time: '۰۹:۴۰' },
  { id: 'm2', from: 'me', body: 'سلام. گواهی عدم پرداخت بانک را هم ضمیمه کردید؟', time: '۰۹:۵۲' },
  { id: 'm3', from: 'them', body: 'بله، هر سه برگ. فقط رونوشت مصدق سند مالکیت مانده.', time: '۱۰:۰۵' },
  { id: 'm4', from: 'me', body: 'تا جلسه‌ی ۲۳ شهریور باید آماده باشد.', time: '۱۰:۱۸' },
  { id: 'm5', from: 'them', body: 'لایحه را تا فردا ظهر آماده می‌کنم.', time: '۱۰:۲۴' },
]

/** نوبت‌دهی آنلاین — اسپرینت ۲ */
export const sampleAppointments = [
  { id: 'p1', client: 'آقای رضا محمودی', mobile: '۰۹۱۵۱۲۳۴۵۶۷', date: '۱۴۰۵/۰۶/۲۲', time: '۱۰:۰۰', mode: 'حضوری', status: 'تأییدشده' },
  { id: 'p2', client: 'خانم سمیه اکبری', mobile: '۰۹۳۵۹۸۷۶۵۴۳', date: '۱۴۰۵/۰۶/۲۲', time: '۱۶:۳۰', mode: 'تلفنی', status: 'در انتظار تأیید' },
  { id: 'p3', client: 'آقای مهدی زمانی', mobile: '۰۹۱۲۳۳۳۴۴۵۵', date: '۱۴۰۵/۰۶/۲۴', time: '۱۱:۰۰', mode: 'تصویری', status: 'تأییدشده' },
]

/** بانک قوانین — منبع داده از کارفرما نرسیده */
export const sampleLaws = [
  { id: 'l1', title: 'قانون مدنی — ماده ۱۰', body: 'قراردادهای خصوصی نسبت به کسانی که آن را منعقد نموده‌اند در صورتی که مخالف صریح قانون نباشد نافذ است.', tag: 'قانون مدنی' },
  { id: 'l2', title: 'قانون آیین دادرسی مدنی — ماده ۵۱', body: 'دادخواست باید به زبان فارسی و در برگ‌های چاپی مخصوص نوشته شود و حاوی نکات مقرر قانونی باشد.', tag: 'آیین دادرسی' },
  { id: 'l3', title: 'قانون تجارت — ماده ۳۱۰', body: 'چک نوشته‌ای است که به موجب آن صادرکننده وجوهی را که نزد محال‌علیه دارد کلاً یا بعضاً مسترد یا به دیگری واگذار می‌نماید.', tag: 'قانون تجارت' },
  { id: 'l4', title: 'قانون مجازات اسلامی — ماده ۶۹۰', body: 'مجازات تصرف عدوانی، مزاحمت و ممانعت از حق در اموال غیرمنقول.', tag: 'مجازات اسلامی' },
]

/** مارکت‌پلیس — اسپرینت ۴ */
export const sampleTemplates = [
  { id: 'g1', title: 'قالب لایحه‌ی دفاعیه — مطالبه‌ی وجه چک', downloads: 412, price: '۲۵۰٬۰۰۰' },
  { id: 'g2', title: 'قالب دادخواست الزام به تنظیم سند رسمی', downloads: 356, price: '۳۰۰٬۰۰۰' },
  { id: 'g3', title: 'قالب اظهارنامه‌ی مطالبه‌ی خسارت', downloads: 289, price: '۱۸۰٬۰۰۰' },
  { id: 'g4', title: 'قالب لایحه‌ی تجدیدنظرخواهی کیفری', downloads: 244, price: '۳۵۰٬۰۰۰' },
]

export const sampleSupplies = [
  { id: 's1', title: 'مهر وکالت لیزری', price: '۹۸۰٬۰۰۰' },
  { id: 's2', title: 'کیف چرم اسناد حقوقی', price: '۴٬۲۰۰٬۰۰۰' },
  { id: 's3', title: 'ست سربرگ و پاکت اختصاصی (۵۰۰ عدد)', price: '۳٬۵۰۰٬۰۰۰' },
  { id: 's4', title: 'زونکن بایگانی پرونده (بسته ۱۰ عددی)', price: '۱٬۱۵۰٬۰۰۰' },
]

/** آرشیو مدارک — اسپرینت ۳ */
export const sampleDocuments = [
  { id: 'd1', name: 'سند مالکیت — رونوشت مصدق.pdf', caseRef: 'ب-۱۰۲۴', size: '۲.۴ مگابایت', date: '۱۴۰۵/۰۶/۱۴' },
  { id: 'd2', name: 'گواهی عدم پرداخت بانک ملت.jpg', caseRef: 'ب-۱۰۲۴', size: '۸۹۰ کیلوبایت', date: '۱۴۰۵/۰۶/۱۲' },
  { id: 'd3', name: 'ابلاغیه شعبه ۷ بازپرسی.pdf', caseRef: 'ب-۰۹۸۷', size: '۱.۱ مگابایت', date: '۱۴۰۵/۰۶/۱۰' },
  { id: 'd4', name: 'قرارداد پیمانکاری امضاشده.pdf', caseRef: 'ب-۱۱۰۳', size: '۵.۷ مگابایت', date: '۱۴۰۵/۰۶/۰۳' },
]

/** داشبورد BI — اسپرینت ۳ */
export const biKpis = [
  { label: 'نرخ موفقیت پرونده‌ها', value: '٪۷۳', delta: '+٪۴ نسبت به فصل قبل', tone: 'success' as const },
  { label: 'میانگین طول عمر پرونده', value: '۸.۲ ماه', delta: '−۰.۶ ماه', tone: 'success' as const },
  { label: 'درآمد فصل جاری', value: '۱٫۲۴ میلیارد ریال', delta: '+٪۱۱', tone: 'success' as const },
  { label: 'پرونده‌های بدون اقدام ۳۰ روز', value: '۶', delta: 'نیازمند پیگیری', tone: 'warning' as const },
]

/** حقوق پایه — اسپرینت ۳ */
export const samplePayroll = [
  { id: 'p1', name: 'علی نوروزی', role: 'وکیل کارآموز', base: 120_000_000, bonus: 15_000_000, deduction: 4_000_000 },
  { id: 'p2', name: 'مریم سلطانی', role: 'وکیل کارآموز', base: 120_000_000, bonus: 22_000_000, deduction: 4_000_000 },
  { id: 'p3', name: 'زهرا کاظمی', role: 'منشی دفتر', base: 95_000_000, bonus: 8_000_000, deduction: 3_200_000 },
]

/** دایرکتوری عمومی وکلا — اسپرینت ۲ */
export const sampleDirectory = [
  { id: 'v1', name: 'سیدمحمد حسینی', specialty: 'حقوقی و ملکی', city: 'مشهد', years: 14, rating: '۴.۸' },
  { id: 'v2', name: 'فاطمه رحیمی', specialty: 'خانواده', city: 'مشهد', years: 9, rating: '۴.۹' },
  { id: 'v3', name: 'امیر تقوی', specialty: 'کیفری', city: 'تهران', years: 18, rating: '۴.۷' },
  { id: 'v4', name: 'نگار موسوی', specialty: 'تجاری و شرکت‌ها', city: 'اصفهان', years: 11, rating: '۴.۶' },
]

/** اشتراک و پرداخت — اسپرینت ۲ (قیمت‌ها هنوز از کارفرما دریافت نشده) */
// چهار طرح، دقیقاً مطابق lib/auth/plans.ts — نه سه طرح قدیمی BASIC/PRO/PROFESSIONAL.
// price همیشه 'اعلام‌نشده' می‌ماند: قاعده‌ی docs/vakil-yar/INDEX.md عدد مالی در این مخزن
// را ممنوع کرده؛ صفحه‌ی تعرفه‌ی واقعی اسپرینت ۲ است.
export const samplePlans = [
  { key: 'trainee-basic', title: 'طرح پایه — وکیل کارآموز', price: 'اعلام‌نشده', features: ['مشاهده‌ی پرونده‌های ارجاعی', 'تقویم و جلسات دادگاه', 'چک‌لیست اقدامات', 'جست‌وجوی بانک قوانین'] },
  { key: 'independent-basic', title: 'طرح پایه — وکیل مستقل', price: 'اعلام‌نشده', features: ['ثبت و مدیریت پرونده‌ی شخصی', 'مدیریت موکلین', 'حساب مالی ساده', 'رزومه‌ی عمومی'] },
  { key: 'supervisor-basic', title: 'طرح پایه — وکیل سرپرست', price: 'اعلام‌نشده', features: ['مدیریت کارآموزان', 'تخصیص پرونده', 'مشاهده‌ی همه‌ی پرونده‌های دفتر', 'چت داخلی'] },
  { key: 'golden', title: 'طرح طلایی', price: 'اعلام‌نشده', features: ['همه‌ی امکانات طرح پایه‌ی همان نقش', 'آنالیز و گزارش نموداری', 'جلسات تصویری و نوبت‌دهی آنلاین', 'داشبورد تحلیلی (BI) و حقوق و دستمزد برای سرپرست'] },
]

/** دستیار روزانه — S1-Q */
export const sampleDailyPlan = {
  summary:
    'امروز دو جلسه‌ی دادگاه و یک مهلت قانونی دارید. پیشنهاد می‌شود پیش از جلسه‌ی ساعت ۱۰، لایحه‌ی پرونده‌ی ب-۰۹۸۷ نهایی شود چون مهلت آن فردا پایان می‌یابد.',
  items: [
    { time: '۰۸:۰۰', title: 'مرور پرونده‌ی ب-۱۰۲۴ پیش از جلسه', kind: 'اقدام' },
    { time: '۱۰:۰۰', title: 'جلسه‌ی دادگاه — شعبه ۱۴ حقوقی مشهد', kind: 'جلسه' },
    { time: '۱۲:۳۰', title: 'نهایی‌سازی لایحه‌ی دفاعیه ب-۰۹۸۷ (مهلت: فردا)', kind: 'مهلت' },
    { time: '۱۶:۳۰', title: 'مشاوره‌ی حضوری — خانم اکبری', kind: 'نوبت' },
  ],
}
