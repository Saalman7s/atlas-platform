// Mirrors Flutter: lib/features/roshdaneh/data/roshdaneh_catalog.dart
export interface Club {
  id: string
  name: string
  about: string
  city: string
  color: string
}

export const kClubs: Club[] = [
  {
    id: 'harakat',
    name: 'مؤسسه تربیتی حرکت',
    about: 'خانهٔ اصلی برنامه‌های تربیتی؛ حلقه‌ها، اردوها و مسیر رشد اعضا.',
    city: 'مشهد',
    color: '#18A98F',
  },
  {
    id: 'javanaha',
    name: 'ادبستان جوانه‌ها',
    about: 'باشگاه دانش‌آموزی با تمرکز بر کتاب‌خوانی، مهارت و مسئولیت‌پذیری.',
    city: 'مشهد',
    color: '#5AE3CB',
  },
  {
    id: 'basij_sisters',
    name: 'بسیج خواهران مسجد امام حسن علیه‌السلام',
    about: 'حلقهٔ خواهران مسجد؛ جلسات هفتگی، برنامه‌های فرهنگی و قرآنی.',
    city: 'مشهد',
    color: '#F2B23B',
  },
]

export interface ExamQuestion {
  text: string
  options: string[]
  correct: number
}

export interface Exam {
  id: string
  title: string
  club: string
  minutes: number
  questions: ExamQuestion[]
}

export const kExam: Exam = {
  id: 'exam-1',
  title: 'آزمون کتاب «ماهی سیاه کوچولو»',
  club: 'مؤسسه تربیتی حرکت',
  minutes: 10,
  questions: [
    {
      text: 'ماهی سیاه کوچولو به دنبال چه بود؟',
      options: ['دریا', 'آزادی و دیدن جهان', 'غذای بیشتر', 'خانهٔ بزرگ'],
      correct: 1,
    },
    {
      text: 'راوی داستان چه کسی است؟',
      options: ['ماهی سیاه کوچولو', 'مادر ماهی', 'لاک‌پشت', 'سنگ‌ها'],
      correct: 0,
    },
    {
      text: 'پیام اصلی داستان چیست؟',
      options: ['ماندن در امنیت', 'تلاش برای شناخت و رشد', 'پرهیز از سفر', 'اطاعت بی‌چون‌و‌چرا'],
      correct: 1,
    },
  ],
}

export interface LiveSession {
  id: string
  title: string
  club: string
  host: string
  startsAt: string
  live: boolean
  viewers: number
}

export const kLiveSessions: LiveSession[] = [
  {
    id: 'live-1',
    title: 'نشست کتاب‌خوانی: چطور عادت مطالعه بسازیم؟',
    club: 'مؤسسه تربیتی حرکت',
    host: 'استاد نیازمند',
    startsAt: 'امروز، ۲۰:۳۰',
    live: true,
    viewers: 84,
  },
  {
    id: 'live-2',
    title: 'کارگاه «برنامه‌ریزی تربیتی خانواده»',
    club: 'ادبستان جوانه‌ها',
    host: 'خانم مرصادی',
    startsAt: 'پنجشنبه، ۱۸:۰۰',
    live: false,
    viewers: 0,
  },
  {
    id: 'live-3',
    title: 'آرشیو: جلسهٔ تخصصی سنجش تربیتی',
    club: 'مؤسسه تربیتی حرکت',
    host: 'واحد سنجش',
    startsAt: 'ضبط‌شده • ۱ ساعت',
    live: false,
    viewers: 321,
  },
]

export interface ProgramItem {
  id: string
  title: string
  kind: string
  date: string
  capacity: number
  taken: number
  price: number
  color: string
}

export const kPrograms: ProgramItem[] = [
  { id: 'p-1', title: 'اردوی تربیتی بهار', kind: 'اردو', date: '۱۵ اسفند', capacity: 40, taken: 0, price: 850000, color: '#18A98F' },
  { id: 'p-2', title: 'دورهٔ مهارت مسئولیت‌پذیری', kind: 'دوره', date: 'از ۲۰ اسفند • ۶ جلسه', capacity: 25, taken: 0, price: 420000, color: '#5AE3CB' },
  { id: 'p-3', title: 'مسابقهٔ کتاب‌خوانی نوروزی', kind: 'مسابقه', date: '۱ تا ۱۵ فروردین', capacity: 100, taken: 0, price: 0, color: '#F2B23B' },
  { id: 'p-4', title: 'کارگاه «گفت‌وگو با نوجوان»', kind: 'کارگاه', date: '۲۵ اسفند • ۲ جلسه', capacity: 30, taken: 0, price: 300000, color: '#E86A4C' },
]