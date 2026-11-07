// داده‌ی بخش رزومه‌ها — فید «آخرین فعالیت‌ها» و اسلایدر رزومه‌ها، فقط از پروفایل‌های PUBLISHED
// (چیزی که همین حالا در /vakil/[slug] عمومی است؛ پیش‌نویس و مقاله‌ی تأییدنشده هرگز نمی‌آید).
// تا وقتی دیتابیس کمتر از MIN_REAL رزومه‌ی منتشرشده دارد، نمونه‌ی نمایشی برمی‌گردد و
// `sample: true` تا بخش برچسب «نمونه‌ی نمایشی» بزند — نام ساختگی را فعالیت واقعی جا نزنیم
// (landing-and-mobile-nav.md بند ۵).
import { db } from '@/lib/db'
import { lawyerLevelLabel, serviceMethodLabel } from '@/lib/resume/constants'

export type ResumeCard = {
  slug: string | null
  name: string
  level: string
  city: string | null
  specialties: string[]
  years: number | null
  methods: string[]
  verified: boolean
  posts: number
}

export type FeedKind = 'published' | 'approved' | 'updated' | 'post' | 'experience' | 'education' | 'certification'

export type FeedEvent = {
  id: string
  // نام نویسنده‌ی پیام؛ null یعنی پیام سامانه (مثل «Brain» در ClickUp) با نام برند
  name: string | null
  kind: FeedKind
  text: string
  at: string // ISO
}

const MIN_REAL = 3
const MAX_CARDS = 8
const MAX_EVENTS = 24

// سال شمسی جاری، برای «سابقه» از practiceStartYear
function jalaliYear(d = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric' }).format(d).replace(/\D/g, ''))
}

async function loadReal(): Promise<{ cards: ResumeCard[]; events: FeedEvent[] } | null> {
  const profiles = await db.lawyerProfile.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
    take: 40,
    select: {
      id: true,
      slug: true,
      city: true,
      practiceStartYear: true,
      serviceMethods: true,
      licenseVerified: true,
      publishedAt: true,
      updatedAt: true,
      user: { select: { fullName: true, memberships: { select: { roleKey: true }, take: 1 } } },
      specialties: { select: { label: true }, take: 3 },
      posts: {
        where: { status: 'PUBLISHED' },
        orderBy: { publishedAt: 'desc' },
        take: 3,
        select: { id: true, title: true, publishedAt: true },
      },
      workExperiences: { orderBy: { createdAt: 'desc' }, take: 2, select: { id: true, title: true, organization: true, createdAt: true } },
      educations: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, degree: true, institution: true, createdAt: true } },
      certifications: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, title: true, createdAt: true } },
      _count: { select: { posts: { where: { status: 'PUBLISHED' } } } },
    },
  })
  if (profiles.length < MIN_REAL) return null

  const thisYear = jalaliYear()
  const cards: ResumeCard[] = profiles.slice(0, MAX_CARDS).map((p) => ({
    slug: p.slug,
    name: p.user.fullName,
    level: lawyerLevelLabel(p.user.memberships[0]?.roleKey ?? 'INDEPENDENT'),
    city: p.city,
    specialties: p.specialties.map((s) => s.label),
    years: p.practiceStartYear ? Math.max(1, thisYear - p.practiceStartYear) : null,
    methods: p.serviceMethods.map(serviceMethodLabel),
    verified: p.licenseVerified,
    posts: p._count.posts,
  }))

  const events: FeedEvent[] = []
  for (const p of profiles) {
    const name = p.user.fullName
    // فقط چیزهایی که بعد از انتشار در صفحه‌ی عمومی دیده می‌شوند
    const since = p.publishedAt?.getTime() ?? 0
    if (p.publishedAt) {
      events.push({ id: `pub-${p.id}`, name, kind: 'published', text: 'رزومه‌ی حرفه‌ای خود را ساخت و منتشر کرد.', at: p.publishedAt.toISOString() })
      events.push({
        id: `ok-${p.id}`,
        name: null,
        kind: 'approved',
        text: `رزومه‌ی ${name} تأیید شد و حالا در جست‌وجوی گوگل دیده می‌شود.`,
        at: new Date(p.publishedAt.getTime() + 1000).toISOString(),
      })
    }
    // ویرایش معنادار: دست‌کم یک ساعت بعد از انتشار
    if (p.updatedAt.getTime() - since > 3_600_000) {
      events.push({ id: `upd-${p.id}`, name, kind: 'updated', text: 'رزومه‌اش را به‌روز کرد.', at: p.updatedAt.toISOString() })
    }
    for (const post of p.posts) {
      if (!post.publishedAt) continue
      events.push({ id: `post-${post.id}`, name, kind: 'post', text: `مقاله‌ی تازه نوشت: «${post.title}»`, at: post.publishedAt.toISOString() })
    }
    for (const w of p.workExperiences) {
      if (w.createdAt.getTime() <= since) continue
      events.push({ id: `exp-${w.id}`, name, kind: 'experience', text: `سابقه‌ی تازه افزود: ${w.title}، ${w.organization}`, at: w.createdAt.toISOString() })
    }
    for (const e of p.educations) {
      if (e.createdAt.getTime() <= since) continue
      events.push({ id: `edu-${e.id}`, name, kind: 'education', text: `مدرک ${e.degree} از ${e.institution} را افزود.`, at: e.createdAt.toISOString() })
    }
    for (const c of p.certifications) {
      if (c.createdAt.getTime() <= since) continue
      events.push({ id: `cert-${c.id}`, name, kind: 'certification', text: `گواهی‌نامه‌ی «${c.title}» را افزود.`, at: c.createdAt.toISOString() })
    }
  }
  events.sort((a, b) => a.at.localeCompare(b.at))
  return { cards, events: events.slice(-MAX_EVENTS) }
}

// ── نمونه‌ی نمایشی ─────────────────────────────────────────────
// زمان‌ها نسبت به «حالا» ساخته می‌شوند تا «۳ دقیقه پیش» همیشه معنا داشته باشد.
const SAMPLE_CARDS: ResumeCard[] = [
  { slug: null, name: 'سیدمحمد حسینی', level: 'وکیل پایه یک دادگستری', city: 'مشهد', specialties: ['حقوق تجارت', 'قراردادها'], years: 14, methods: ['حضوری', 'آنلاین'], verified: true, posts: 6 },
  { slug: null, name: 'فاطمه رحیمی', level: 'وکیل پایه یک دادگستری', city: 'تهران', specialties: ['خانواده', 'ارث'], years: 9, methods: ['حضوری', 'تلفنی'], verified: true, posts: 3 },
  { slug: null, name: 'امیر تقوی', level: 'وکیل پایه یک دادگستری', city: 'اصفهان', specialties: ['کیفری', 'مواد مخدر'], years: 11, methods: ['حضوری'], verified: true, posts: 2 },
  { slug: null, name: 'مریم سلطانی', level: 'وکیل کارآموز', city: 'شیراز', specialties: ['ملکی', 'اجاره'], years: 2, methods: ['تلفنی', 'آنلاین'], verified: false, posts: 1 },
  { slug: null, name: 'علی نوروزی', level: 'وکیل کارآموز', city: 'تبریز', specialties: ['کار و تأمین اجتماعی'], years: 1, methods: ['حضوری', 'تلفنی'], verified: false, posts: 0 },
]

const SAMPLE_EVENTS: Array<Omit<FeedEvent, 'at'> & { ago: number }> = [
  { id: 's1', name: 'فاطمه رحیمی', kind: 'post', text: 'مقاله‌ی تازه نوشت: «مهریه‌ی عندالمطالبه؛ از اجرائیه تا توقیف اموال»', ago: 52 },
  { id: 's2', name: 'امیر تقوی', kind: 'experience', text: 'سابقه‌ی تازه افزود: وکیل معاضدتی، کانون وکلای اصفهان', ago: 41 },
  { id: 's3', name: 'علی نوروزی', kind: 'published', text: 'رزومه‌ی حرفه‌ای خود را ساخت و منتشر کرد.', ago: 33 },
  { id: 's4', name: null, kind: 'approved', text: 'رزومه‌ی علی نوروزی تأیید شد و حالا در جست‌وجوی گوگل دیده می‌شود.', ago: 32 },
  { id: 's5', name: 'سیدمحمد حسینی', kind: 'updated', text: 'رزومه‌اش را به‌روز کرد و قالب «شکیل» را برگزید.', ago: 24 },
  { id: 's6', name: 'مریم سلطانی', kind: 'certification', text: 'گواهی‌نامه‌ی «دوره‌ی داوری تجاری» را افزود.', ago: 17 },
  { id: 's7', name: 'سیدمحمد حسینی', kind: 'post', text: 'مقاله‌ی تازه نوشت: «پنج بند که در هر قرارداد مشارکت باید باشد»', ago: 9 },
  { id: 's8', name: 'مریم سلطانی', kind: 'published', text: 'رزومه‌ی حرفه‌ای خود را ساخت و منتشر کرد.', ago: 4 },
  { id: 's9', name: null, kind: 'approved', text: 'رزومه‌ی مریم سلطانی تأیید شد و حالا در جست‌وجوی گوگل دیده می‌شود.', ago: 3 },
  { id: 's10', name: 'فاطمه رحیمی', kind: 'education', text: 'مدرک کارشناسی ارشد حقوق خصوصی از دانشگاه تهران را افزود.', ago: 1 },
]

export async function loadResumeShowcase(): Promise<{ cards: ResumeCard[]; events: FeedEvent[]; sample: boolean }> {
  const real = await loadReal().catch(() => null)
  if (real) return { ...real, sample: false }
  const now = Date.now()
  return {
    cards: SAMPLE_CARDS,
    events: SAMPLE_EVENTS.map(({ ago, ...e }) => ({ ...e, at: new Date(now - ago * 60_000).toISOString() })),
    sample: true,
  }
}
