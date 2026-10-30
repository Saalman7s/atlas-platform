// محتوای صفحه‌ی فرود عمومی اعتبار — تنها جایی که متن لندینگ نوشته می‌شود.
// سند: docs/etebar/features/landing.md (تصمیم‌های ۳، ۴، ۵، ۷، ۸، ۹ و §۶).
//
// قاعده‌ها:
// - کامپوننت‌های app/(landing)/** هیچ رشته‌ی فارسی هاردکد ندارند؛ پرکردن محتوای تعاونی = ویرایش همین فایل.
// - هر بلوکی که محتوای واقعی تعاونی لازم دارد `draft: true` است؛ در dev کنارش نشان «پیش‌نویس» دیده
//   می‌شود (DraftBadge)، در production نه. وقتی سعید متن را داد، متن را جایگزین کن و `draft` را بردار.
// - عدد ساختگی ممنوع؛ تعداد اعضا منتشر نمی‌شود (سعید ۱۴۰۵/۰۷/۲۵).
// - «امکانات» و «مراحل» فقط از جریان‌هایی که امروز در اعتبار کار می‌کنند؛ هر مورد فایل منبعش را در
//   `source` دارد تا بازبینی بعدی بتواند ادعا را با کد بسنجد. آنچه برای عضو هنوز بسته است `soon: true` —
//   حتی اگر اطلاعیه‌ی تعاونی آن را راه‌اندازی‌شده خوانده باشد (سامانه اعتبار / کسر از حقوق).
// - پیام‌رسان فقط ایتا/بله/روبیکا — تایپ `MessengerKind` چیز دیگری نمی‌پذیرد. شناسه‌ی خالی ⇒ نمایش داده
//   نمی‌شود (نه برچسب خالی).
// - هیچ نام شخص یا کد ملی‌ای این‌جا نمی‌آید؛ امضای «هیئت‌مدیره…» مجاز است. هیچ دامنه‌ای هاردکد نمی‌شود
//   (نشانی سایت از env؛ در متن «همین وب‌سایت»).
//
// نام، نام کوتاه، لوگو و نشانی سایت از env سمت سرور می‌آیند (الگوی `ETEBAR_*` همین اپ، نه
// `NEXT_PUBLIC_*`): مقدار در زمان اجرا خوانده می‌شود، پس یک image برای هر استقرار تعاونی کافی است و
// برای عوض‌کردن نام لازم نیست دوباره build شود. پیش‌فرض‌ها مال استقرار تعاونی گاز است.
// ── پالت — اندازه‌گیری‌شده از لوگو ─────────────────────────────────────────────
// public/media/app/tavonigas.png (512×512) فقط دو رنگ کدر دارد (شمارش پیکسل‌های alpha>250 با sharp،
// ۱۴۰۵/۰۷/۲۵):  آبی دست‌دادن #14489D (۴۹٬۵۸۶ px) · قرمز شعله #ED1B24 (۳۴٬۷۰۹ px).
// بقیه‌ی رنگ‌ها ترکیب خطی همین دو با سفید/سیاه‌اند (درصد = سهم رنگ برند) و کنتراست WCAG هرکدام سنجیده شد:
//   blueDeep  = 55% آبی + سیاه   #0B2856 — زمینه‌ی هیرو و پنل پایانی؛ متن سفید روی آن 14.5
//   ink       = 38% آبی + سیاه   #081B3C — جوهر متن؛ روی سفید ~17
//   inkMuted  = 25% آبی + #6B7280 #556887 — متن فرعی؛ روی سفید 5.65، روی paperAlt 5.36
//   flameText = 82% قرمز + سیاه  #C2161E — متن قرمز روی سفید 6.13 (خود #ED1B24 روی سفید فقط 4.39)
//   flameSoft = 75% قرمز + سفید  #F2545B — تأکید گرم روی blueDeep، فقط تیتر/آیکون درشت (4.27)
//   blueSoft  = 38% آبی + سفید   #A6B9DA — نیمه‌ی دوم تیتر دورنگ روی blueDeep (7.28)
//   paperAlt  = 3.5% آبی + سفید  #F7F9FC — بخش‌های یکی‌درمیان · line = 11% #E5EBF4 — مرز ۱px
//   blueTint  = 8% آبی + سفید    #ECF0F7 · flameTint = 8% قرمز + سفید #FEEDED — پس‌زمینه‌ی آیکون‌ها
// به‌صورت `--lk-*` فقط داخل app/(landing)/layout.tsx تزریق می‌شوند؛ globals.css و داشبورد دست نمی‌خورند.
export const landingPalette = {
  blue: '#14489D',
  flame: '#ED1B24',
  blueDeep: '#0B2856',
  ink: '#081B3C',
  inkMuted: '#556887',
  flameText: '#C2161E',
  flameSoft: '#F2545B',
  blueSoft: '#A6B9DA',
  paper: '#FFFFFF',
  paperAlt: '#F7F9FC',
  line: '#E5EBF4',
  blueTint: '#ECF0F7',
  flameTint: '#FEEDED',
} as const

export type LandingPaletteKey = keyof typeof landingPalette

// ── تایپ‌ها ──────────────────────────────────────────────────────────────────

/** هر بلوکی که هنوز متن واقعی تعاونی را ندارد. */
export interface Draftable {
  draft?: boolean
}

export interface LandingLink {
  label: string
  href: string
}

/** دکمه‌ای که مقصدش هنوز کار نمی‌کند: `soon: true` ⇒ غیرقابل‌کلیک با نشان «به‌زودی» (سند §۲ تصمیم ۷). */
export type LandingCta = LandingLink & { soon?: boolean }

/** رنگ تأکید کارت‌های شماره‌دار — هم‌خانواده‌ی پوسترهای تعاونی (آبی/قرمز لوگو) */
export type LandingAccent = 'blue' | 'flame'

/** نام آیکون‌ها؛ نگاشت به lucide در app/(landing)/components/icons.ts — config بی‌وابستگی به React می‌ماند. */
export type LandingIcon =
  | 'smartphone'
  | 'user-check'
  | 'shield-check'
  | 'file-text'
  | 'credit-card'
  | 'badge-check'
  | 'layout-dashboard'
  | 'history'
  | 'bell'
  | 'phone'
  | 'store'
  | 'calendar'
  | 'shopping-basket'
  | 'heart-pulse'
  | 'gift'
  | 'globe'
  | 'wallet'
  | 'umbrella'
  | 'car'
  | 'chart-pie'
  | 'piggy-bank'
  | 'building'
  | 'shopping-cart'
  | 'eye'
  | 'users'
  | 'scale'
  | 'landmark'

export type MessengerKind = 'eitaa' | 'bale' | 'rubika'

/** کارت عددی «شرایط خرید سهام»: `value` درشت + `unit` کنارش + `hint` زیرش */
export interface ShareTerm {
  label: string
  value: string
  unit: string
  hint?: string
  accent: LandingAccent
}

export interface LandingContent {
  coop: Draftable & {
    /** نام رسمی/نمایشی تعاونی */
    name: string
    shortName: string
    /** شعار تعاونی — زیر نام در فوتر و در عنوان صفحه؛ null ⇒ نمایش داده نمی‌شود */
    slogan: string | null
    /** مسیر داخل public یا URL مطلق */
    logo: string
    logoAlt: string
    /** خط حقوقی فوتر — null ⇒ نمایش داده نمی‌شود */
    registrationNo: string | null
    nationalId: string | null
  }
  product: {
    /** نام سامانه (محصول اعتبار) — زیرعنوان کنار نام تعاونی */
    name: string
  }
  seo: {
    title: string
    description: string
    siteUrl: string
  }
  nav: {
    items: LandingLink[]
    login: LandingLink
    /** دکمه‌ی پررنگ هدر — همان CTA اصلی هیرو */
    join: LandingCta
    menuOpen: string
    menuClose: string
  }
  /**
   * رشته‌ها و پیوندهای جایگاه پویای نشست — هدر + هیرو (docs/etebar/tasks/landing-session/PACK.md
   * §۷ و §۱۰ · کارت ۰۴). هیچ‌کدام متن منفی نیستند؛ حالتی که دکمه/خط ندارد چیزی نشان نمی‌دهد.
   */
  session: {
    /** '{name} گرامی' — {name} با displayName ی واقعی در جزیره جایگزین می‌شود. */
    greeting: string
    /** «ورود به پیشخوان» → /dashboard — هدر + هیرو، همیشه (برای هر کاربر واردشده). */
    panelCta: LandingLink
    /** «خرید سهام» → /dashboard/my-shares — هدر + هیرو، فقط وقتی purchaseOpen===true. */
    purchaseCta: LandingLink
    /** «گزارش تعاونی» → /dashboard — فقط هیرو، فقط member && !purchaseOpen. */
    reportCta: LandingLink
    /** 'سهام شما: {count} سهم' — {count} با toLocaleString('fa-IR') در جزیره جایگزین می‌شود. */
    balance: string
    /** جمله‌ی رسمی/انگیزشی به‌جای «۰ سهم» — فقط هیرو، فقط purchaseOpen && shareQuantity===0. */
    zeroSharesInvite: string
    /** خط خنثی برای خرید در انتظار تأیید — فقط هیرو، فقط member && purchaseAwaitingApproval
     * (بر بالانس/دعوت ۰ سهم مقدم است؛ PACK.md §۱۱ پاسخ ۳ — بر کارت ۰۴ مقدم). */
    awaitingApproval: string
    /**
     * دکمهٔ سوم هیرو برای عضو واردشده (credit-module-toggle کارت ۰۵ · PACK §۷). `disabled` وقتی
     * کلید خاموش است (غیرقابل‌کلیک + نشان «به‌زودی»)؛ چهار کلید دیگر یکی‌به‌یکی با `action` ی endpoint.
     */
    credit: {
      disabled: string
      request: LandingLink
      followUp: LandingLink
      purchase: LandingLink
      installments: LandingLink
    }
  }
  hero: Draftable & {
    badge: string
    titleLead: string
    titleHighlight: string
    body: string
    primaryCta: LandingCta
    secondaryCta: LandingCta
    /** کارت‌های نمادین کنار هیرو — شکل کارت عضویت، بدون داده‌ی واقعی */
    card: {
      label: string
      memberLabel: string
      memberValue: string
      numberLabel: string
      numberValue: string
      sharesLabel: string
      sharesValue: string
      chips: { icon: LandingIcon; label: string }[]
    }
  }
  /** شرایط اعلام‌شده‌ی خرید سهام — فقط وقتی تعاونی آن را رسماً اعلام کرده؛ null ⇒ بخش نمی‌آید */
  shares: null | {
    eyebrow: string
    title: string
    intro: string
    items: ShareTerm[]
    note: { title: string; body: string }
    /** پیوند کانال رسمی کنار یادداشت — null اگر شناسه‌ی ایتا داده نشده */
    channel: LandingLink | null
    cta: LandingCta
  }
  steps: {
    eyebrow: string
    title: string
    intro: string
    items: { icon: LandingIcon; title: string; body: string; source: string }[]
  }
  /** امکانات پنل عضو — زیر «مراحل» (ادغام کارت ۲)؛ آنچه در مراحل آمده تکرار نمی‌شود */
  panel: {
    title: string
    items: { icon: LandingIcon; title: string; body: string; source: string; soon?: boolean }[]
  }
  /** درباره‌ی تعاونی / روایت خدمات */
  about: Draftable & {
    eyebrow: string
    title: string
    intro: string
    items: { icon: LandingIcon; title: string; body: string; quote?: string; tags?: string[] }[]
    message: { title: string; body: string; footnote: string } | null
  }
  achievements: null | {
    eyebrow: string
    title: string
    intro: string
    items: {
      icon: LandingIcon
      title: string
      body: string
      bullets: string[]
      /** یادداشت عددی با قید منبع — فقط همان‌جا که اطلاعیه گفته */
      note?: string
      address?: { label: string; value: string }
      /** همین سامانه — نشان «همین وب‌سایت» */
      current?: boolean
      soon?: boolean
    }[]
    currentLabel: string
    closing: { title: string; body: string }
    signature: string
  }
  roadmap: null | {
    eyebrow: string
    title: string
    intro: string
    why: { title: string; body: string }
    items: { icon: LandingIcon; title: string }[]
    plannedLabel: string
  }
  /** مشارکت همه همکاران + شفافیت — دو پنل کنار هم */
  principles: null | {
    participation: {
      eyebrow: string
      title: string
      body: string
      groups: string[]
      quote: string
    }
    transparency: {
      eyebrow: string
      title: string
      body: string
      levels: { title: string; body: string; planned?: boolean }[]
    }
    plannedLabel: string
  }
  faq: Draftable & {
    eyebrow: string
    title: string
    intro: string
    items: { q: string; a: string }[]
  }
  cta: Draftable & {
    title: string
    body: string
    primary: LandingCta
    secondary: LandingCta
  }
  /** هر مقدار null یعنی هنوز داده نشده: در dev «—» + نشان «پیش‌نویس»، در production ردیف نمی‌آید. */
  contact: {
    title: string
    phoneLabel: string
    /** نمایشی، با ارقام فارسی */
    phone: string | null
    /** پیوند tel: با ارقام لاتین و پیش‌شماره‌ی کشور — از متن نمایشی مشتق نمی‌شود (ارقام فارسی) */
    phoneHref: string | null
    addressLabel: string
    address: string | null
    hoursLabel: string
    hours: string | null
    messengersTitle: string
    messengers: { kind: MessengerKind; label: string; /** شناسه بدون @؛ null = هنوز داده نشده ⇒ نمایش داده نمی‌شود */ handle: string | null }[]
  }
  footer: {
    linksTitle: string
    links: LandingLink[]
    rights: string
    registrationLabel: string
    nationalIdLabel: string
    poweredBy: string
  }
  draftLabel: string
  soonLabel: string
  emptyValue: string
}

/** نشانی صفحه‌ی هر پیام‌رسان برای یک شناسه‌ی عمومی */
export const messengerUrl: Record<MessengerKind, (handle: string) => string> = {
  eitaa: (h) => `https://eitaa.com/${encodeURIComponent(h)}`,
  bale: (h) => `https://ble.ir/${encodeURIComponent(h)}`,
  rubika: (h) => `https://rubika.ir/${encodeURIComponent(h)}`,
}

/** نشان «پیش‌نویس» فقط بیرون از production (تصمیم ۸ سند). */
export const showDraftMarkers = process.env.NODE_ENV !== 'production'

const EMPTY = '—'
const PLANNED = 'در برنامه'

// ── واقعیت‌های رسمی تعاونی گاز (پیش‌فرض این استقرار) ─────────────────────────────
// منبع: تفاهم‌نامه‌ی مشاوره، aatilis_ops/اسناد/حقوقی/قراردادها/مشاوره/تعاونی مصرف گاز خراسان رضوی/
// (از طریق ETB-M1، ۱۴۰۵/۰۷/۲۵) — رسمی‌اند، پس پیش‌نویس نیستند. نام یا شماره‌ی ملی هیچ شخصی این‌جا نیاید.
// شعار و شناسه‌ی ایتا: پوسترها و کانال رسمی (docs/etebar/features/landing-content-tavonigas.md).
const GAS_COOP = {
  name: 'شرکت تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی',
  shortName: 'تعاونی مصرف کارکنان گاز خراسان رضوی',
  sloganLead: 'با هم،',
  sloganHighlight: 'برای رفاه همکاران',
  registrationNo: '۷۲۲۰۵',
  nationalId: '۱۴۰۰۹۱۴۲۱۴۴',
  address: 'مشهد، بلوار خیام، تقاطع ارشاد، ساختمان مرکزی شرکت گاز استان خراسان رضوی، طبقه ۱-',
  phone: '۰۵۱-۳۷۰۷۲۱۷۳',
  phoneHref: 'tel:+985137072173',
  eitaa: 'tavonigas',
} as const

// ── دو CTA (تصمیم سعید ۱۴۰۵/۰۷/۲۵) ─────────────────────────────────────────
// اصلی: «خرید سهام» → صفحه‌ی خرید سهم عضو (app/dashboard/my-shares/page.tsx). بازدیدکننده‌ی خارج‌شده از
// /login می‌گذرد و ثبت‌نام هم از همان‌جا شروع می‌شود؛ ورود و ثبت‌نام `callbackUrl` را می‌پذیرند (223f6823)
// پس بعد از ورود مستقیم به خرید سهم برمی‌گردد. کاربر واردشده روی `/` به /dashboard می‌رود (page.tsx).
const SHARE_PURCHASE_CTA: LandingCta = { label: 'خرید سهام', href: '/login?callbackUrl=%2Fdashboard%2Fmy-shares' }
// دوم: خرید اعتباری کسر از حقوق — برای عضو هنوز بسته است (config/menu.ts: «اعتبارات»/«خریدهای اعتباری»
// برای PERSONNEL `disabled: true`) ⇒ غیرقابل‌کلیک با نشان «به‌زودی».
const CREDIT_MEMBERSHIP_CTA: LandingCta = { label: 'عضویت در سامانه اعتبار', href: '/login', soon: true }

function env(name: string): string | undefined {
  const v = process.env[name]?.trim()
  return v ? v : undefined
}

/** نشانی پایه‌ی سایت برای canonical/OG/sitemap — نامعتبر ⇒ برگشت به NEXTAUTH_URL و بعد localhost. */
function resolveSiteUrl(): string {
  for (const candidate of [env('ETEBAR_LANDING_SITE_URL'), env('NEXTAUTH_URL')]) {
    if (!candidate) continue
    try {
      return new URL(candidate).origin
    } catch {
      // مقدار نامعتبر env صفحه را نمی‌شکند؛ گزینه‌ی بعدی
    }
  }
  return 'http://localhost:3002'
}

// ── محتوای رسمی تعاونی گاز — سه اطلاعیه‌ی هیئت‌مدیره و پوسترها ─────────────────────
// منبع: docs/etebar/features/landing-content-tavonigas.md. متن‌ها عیناً؛ فقط کوتاه‌سازی برای عنوان/کارت،
// بی افزودن ادعا. ایموجی‌های اطلاعیه نیامده‌اند؛ آیکون‌ها از lucide.
// ⚠️ پوستر ۳ حداکثر خرید متقاضیان جدید را «۲۰ سهم (۲۰٬۰۰۰٬۰۰۰ تومان)» نوشته — متن رسمی (۲ میلیون) ملاک است.
// اعداد با کد هم‌خوان‌اند: SHARE_UNIT_PRICE_RIAL = ۱٬۰۰۰٬۰۰۰ ریال (lib/utils/shares.ts) و پیش‌فرض
// minQuantity = maxQuantity = ۲۰ (lib/shares/share-settings.ts، lib/personnel/share-purchase-rules.ts —
// سهامدار زیر ۲۰ سهم دقیقاً تا ۲۰ تکمیل می‌کند). اگر تنظیمات تعاونی عوض شد، این‌جا هم عوض شود.

function gasShares(channelHref: string | null): NonNullable<LandingContent['shares']> {
  return {
    eyebrow: 'شرایط خرید سهام',
    title: 'شرایط اعلام‌شده‌ی خرید سهام',
    intro: 'طبق اطلاعیه‌ی رسمی هیئت‌مدیره تعاونی.',
    items: [
      { label: 'ارزش هر سهم', value: '۱۰۰', unit: 'هزار تومان', accent: 'blue' },
      { label: 'حداقل خرید', value: '۲۰', unit: 'سهم', hint: 'معادل ۲ میلیون تومان', accent: 'blue' },
      { label: 'حداکثر خرید متقاضیان جدید', value: '۲۰', unit: 'سهم', hint: 'معادل ۲ میلیون تومان', accent: 'blue' },
      {
        label: 'امتیاز ویژه سهامداران فعلی',
        value: 'تا ۲۰',
        unit: 'سهم',
        hint: 'سهامداران فعلی که کمتر از ۲۰ سهم دارند، می‌توانند مطابق ضوابط اعلام‌شده، تعداد سهام خود را به ۲۰ سهم برسانند.',
        accent: 'flame',
      },
    ],
    note: {
      title: 'ثبت درخواست و پیگیری خرید سهام صرفاً از طریق همین وب‌سایت',
      body: 'جزئیات اجرایی و شرایط تکمیلی متعاقباً اطلاع‌رسانی می‌شود.',
    },
    channel: channelHref ? { label: 'کانال رسمی تعاونی در ایتا', href: channelHref } : null,
    cta: SHARE_PURCHASE_CTA,
  }
}

const GAS_ABOUT: LandingContent['about'] = {
  eyebrow: 'روایت خدمات تعاونی',
  title: 'از تأمین نیازهای روزمره تا همراهی در روزهای سخت',
  intro:
    'تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی، از ابتدا با یک هدف روشن فعالیت کرده است: تسهیل دسترسی همکاران به کالاهای ضروری، حمایت از خانواده بزرگ شرکت گاز و حضور مؤثر در روزهایی که تأمین نیازهای اولیه دشوار می‌شود.',
  items: [
    {
      icon: 'store',
      title: 'راه‌اندازی فروشگاه رفاهی',
      body: 'فراهم‌کردن دسترسی سریع و آسان همکاران به مواد غذایی و کالاهای ضروری روزمره.',
      tags: ['مواد غذایی و پروتئینی', 'کالاهای اساسی', 'محصولات بهداشتی', 'سایر اقلام مورد نیاز'],
    },
    {
      icon: 'shopping-basket',
      title: 'تأمین کالاهای اساسی در شرایط کمبود',
      body: 'در دوره‌هایی که کالاهایی مانند روغن، شکر، مرغ و گوشت با کمبود یا محدودیت عرضه مواجه بودند، هیئت‌مدیره و مدیرعامل تعاونی برای تهیه این اقلام و عرضه آن‌ها به همکاران اقدام کردند.',
      quote: 'حضور در کنار همکاران در شرایط سخت، یکی از اولویت‌های همیشگی ماست.',
    },
    {
      icon: 'heart-pulse',
      title: 'همراهی با همکاران در دوران کرونا',
      body: 'تأمین ماسک و الکل در روزهای کمبود.',
      quote: 'سلامت همکاران، سرمایه اصلی ماست.',
    },
    {
      icon: 'gift',
      title: 'سایر خدمات و برنامه‌های در دست اجرا',
      body: 'پیگیری نیازهای اعضا و بهبود مستمر خدمات.',
      tags: [
        'تسهیلات و حمایت‌های رفاهی',
        'شرکت در نمایشگاه‌ها و طرح‌های ویژه',
        'فروش اقساطی کالاهای منتخب',
        'برگزاری جشنواره‌ها و تخفیف‌های ویژه',
      ],
    },
  ],
  message: {
    title: 'تعاونی فقط محل خرید کالا نیست؛ بلکه ظرفیتی برای همیاری، همدلی و پاسخ‌گویی به نیازهای مشترک اعضاست.',
    body: 'دیروز در کنار شما بودیم؛ امروز با تجربه بیشتر، برای فردایی بهتر تلاش می‌کنیم.',
    footnote: 'تعاونی مصرف؛ همراه همیشگی خانواده بزرگ گاز',
  },
}

function gasAchievements(): NonNullable<LandingContent['achievements']> {
  return {
    eyebrow: 'دستاوردها',
    title: 'دستاوردهای سه‌ساله هیئت‌مدیره',
    intro: 'آنچه در سه سال گذشته برای اعضا راه‌اندازی شده است.',
    items: [
      {
        icon: 'globe',
        title: 'وب‌سایت رسمی تعاونی',
        // «اخبار و اطلاعیه‌ها»ی اطلاعیه در این سامانه صفحه ندارد — فقط آنچه همین سایت واقعاً دارد آمده
        body: 'معرفی خدمات و دسترسی آسان اعضا — همین وب‌سایت.',
        bullets: ['پرتال اعضا', 'معرفی خدمات'],
        current: true,
      },
      {
        icon: 'wallet',
        title: 'سامانه اعتبار تعاونی',
        body: 'تسهیل خرید اقساطی و دسترسی به فروشگاه‌ها و تأمین‌کنندگان طرف قرارداد.',
        bullets: [
          'مشاهده مراکز و فروشگاه‌های طرف قرارداد',
          'ثبت درخواست و صدور معرفی‌نامه',
          'اعتبارسنجی مکانیزه',
          'خرید با کسر از حقوق و خرید چکی، مطابق ضوابط',
        ],
        // در پنل عضو هنوز غیرفعال است (config/menu.ts، `disabled: true` برای PERSONNEL) — سند §۲ تصمیم ۷
        soon: true,
      },
      {
        icon: 'umbrella',
        title: 'کارگزاری رسمی بیمه برخط',
        body: 'خدمات بیمه به‌صورت برخط.',
        bullets: ['آتش‌سوزی', 'مسئولیت', 'درمان', 'خودرو'],
        // عدد فقط همین‌جا و با قید منبع (کارت ۲)
        note: 'ارزش افزوده تاکنون دست‌کم ۹۰۰ میلیون تومان، طبق اطلاعات اعلام‌شده',
      },
      {
        icon: 'car',
        title: 'مجتمع خدماتی و رفاهی خودرو «مشعل»',
        body: 'خدمات خودرو برای همکاران در یک مجموعه.',
        bullets: ['کارواش', 'تعمیرات تخصصی خودرو', 'اجاره خودرو', 'خرید اقساطی خودرو', 'تعویض روغن و سایر خدمات'],
        address: { label: 'نشانی', value: 'مشهد، بلوار وکیل‌آباد، بین وکیل‌آباد ۶۰ و ۶۲' },
      },
      {
        icon: 'chart-pie',
        title: 'سامانه مدیریت سهام تعاونی',
        body: 'ثبت‌نام، خرید و پیگیری سهام به‌صورت آنلاین.',
        bullets: ['ثبت‌نام و خرید سهام', 'مشاهده دارایی سهام', 'پیگیری وضعیت سهام', 'گزارش‌ها و اطلاع‌رسانی'],
        current: true,
      },
    ],
    currentLabel: 'همین وب‌سایت',
    closing: {
      title: 'نگاه ما به آینده',
      body: 'با برنامه‌ریزی، شفافیت، پاسخ‌گویی و مشارکت اعضا می‌توانیم تعاونی را به مجموعه‌ای توانمندتر، کارآمدتر و خدمت‌رسان‌تر تبدیل کنیم.',
    },
    signature: 'هیئت‌مدیره تعاونی',
  }
}

const GAS_ROADMAP: NonNullable<LandingContent['roadmap']> = {
  eyebrow: '۶ گام راهبردی برای تحول تعاونی',
  title: 'شش محور توسعه تعاونی',
  intro: 'از رفاه امروز تا آینده‌ای شفاف و پایدار.',
  why: {
    title: 'چرا به تحول نیاز داریم؟',
    body: 'تعاونی در سال‌های گذشته، به‌ویژه در زمان کمبود و گرانی کالاهای اساسی، تلاش کرده است در کنار همکاران باشد. اکنون زمان آن رسیده است که با اصلاح الگوی فعالیت، از یک مجموعه عمدتاً توزیعی به تعاونی‌ای پایدار، کارآمد و ارزش‌آفرین حرکت کنیم.',
  },
  items: [
    { icon: 'piggy-bank', title: 'ایجاد صندوق رفاهی و فراهم‌کردن زمینه تسهیلات کم‌بهره' },
    { icon: 'building', title: 'تکمیل مجتمع خدماتی و رفاهی اختصاصی' },
    { icon: 'umbrella', title: 'راه‌اندازی کارگزاری برخط بیمه با امکان بهره‌مندی از تخفیف‌های گروهی' },
    { icon: 'credit-card', title: 'تکمیل سامانه تسهیلات با امکان کسر از حقوق' },
    { icon: 'shopping-cart', title: 'توسعه وب‌سایت سفارش‌گذاری هوشمند' },
    { icon: 'eye', title: 'طراحی پرتال شفافیت برای مشاهده اطلاعات مالی قابل انتشار و پیگیری پیشرفت پروژه‌ها' },
  ],
  plannedLabel: PLANNED,
}

const GAS_PRINCIPLES: NonNullable<LandingContent['principles']> = {
  participation: {
    eyebrow: 'مشارکت برای همه همکاران',
    title: 'آیا همه همکاران می‌توانند مشارکت کنند؟ بله، با افتخار.',
    body: 'هدف ما فراهم‌کردن زمینه مشارکت همکاران رسمی، قرارداد مستقیم، ارکان ثالث و مشاور و حفظ ارتباط با بازنشستگان محترم است؛ در چارچوب قوانین و اساسنامه تعاونی.',
    groups: ['همکاران رسمی', 'قرارداد مستقیم', 'ارکان ثالث و مشاور', 'بازنشستگان محترم'],
    quote: 'همه همکاران در تعاونی برابرند و حق مشارکت و بهره‌مندی از مزایا را دارند.',
  },
  transparency: {
    eyebrow: 'شفافیت؛ حق اعضاست',
    title: 'دسترسی اعضا به اطلاعات مالی، در دو سطح',
    body: 'برنامه تعاونی، فراهم‌کردن امکان دسترسی اعضا به اطلاعات مالی قابل انتشار و گزارش پیشرفت پروژه‌ها از طریق پرتال شفافیت است.',
    levels: [
      {
        title: 'رصد لحظه‌ای',
        body: 'اطلاعات مالی قابل انتشار و پیشرفت پروژه‌ها، از پرتال شفافیت در پیشخوان شخصی.',
        // پرتال شفافیت هنوز ساخته نشده (محور ۶ برنامه) ⇒ «در برنامه»
        planned: true,
      },
      {
        title: 'تأیید رسمی و قانونی',
        // پوستر «مجمع عمومی عادی سالیانه ۱۴۰۵ در شهریور» می‌گوید؛ شهریور گذشته است — متن رسمی بی‌تاریخ آمد
        body: 'صورت‌های مالی نهایی و گزارش بازرس قانونی، مطابق مقررات در مجمع عمومی ارائه خواهد شد.',
      },
    ],
  },
  plannedLabel: PLANNED,
}

// FAQ — پنج پرسش اول از متن اطلاعیه‌ها (عیناً، با کوتاه‌سازی)، دو پرسش آخر از کارکرد واقعی سامانه.
const GAS_FAQ: LandingContent['faq']['items'] = [
  {
    q: 'چه کسانی می‌توانند عضو شوند؟',
    a: 'هدف تعاونی فراهم‌کردن زمینه مشارکت همکاران رسمی، قرارداد مستقیم، ارکان ثالث و مشاور و حفظ ارتباط با بازنشستگان محترم است؛ در چارچوب قوانین و اساسنامه تعاونی. هنگام ثبت‌نام، اطلاعات شما با فهرست کارکنان تطبیق داده می‌شود.',
  },
  {
    q: 'ارزش هر سهم و حداقل و حداکثر خرید چقدر است؟',
    a: 'ارزش هر سهم ۱۰۰ هزار تومان است. حداقل خرید ۲۰ سهم، معادل ۲ میلیون تومان، و حداکثر خرید متقاضیان جدید هم ۲۰ سهم، معادل ۲ میلیون تومان است.',
  },
  {
    q: 'سهامدار فعلی هستم و کمتر از ۲۰ سهم دارم؛ چه کنم؟',
    a: 'سهامداران فعلی که کمتر از ۲۰ سهم دارند، می‌توانند مطابق ضوابط اعلام‌شده، تعداد سهام خود را به ۲۰ سهم برسانند. سامانه تعداد سهم مجاز شما را محاسبه می‌کند و در پیشخوان نشان می‌دهد.',
  },
  {
    q: 'خرید سهام و پرداخت از کجا انجام می‌شود؟',
    a: 'ثبت درخواست و پیگیری خرید سهام صرفاً از طریق همین وب‌سایت، یعنی وب‌سایت رسمی تعاونی، انجام می‌شود. پرداخت آنلاین با درگاه بانکی است و نتیجه‌ی آن در پیشخوان شخصی ثبت می‌شود.',
  },
  {
    q: 'صورت‌های مالی کی و کجا ارائه می‌شود؟',
    a: 'صورت‌های مالی نهایی و گزارش بازرس قانونی، مطابق مقررات در مجمع عمومی ارائه خواهد شد. برنامه تعاونی، فراهم‌کردن امکان دسترسی اعضا به اطلاعات مالی قابل انتشار و گزارش پیشرفت پروژه‌ها از طریق پرتال شفافیت است.',
  },
  {
    q: 'برای ثبت‌نام چه اطلاعاتی لازم است؟',
    a: 'شماره‌ی موبایلی که به نام خودتان است، کد ملی، تاریخ تولد و نام و نام خانوادگی؛ بسته به نوع استخدام، کد پرسنلی هم.',
  },
  {
    q: 'شماره‌ی عضویت کی صادر می‌شود؟',
    a: 'برای عضو جدید، پس از پرداخت و تأیید تعاونی؛ شماره در اعلان‌های پیشخوان به شما اطلاع داده می‌شود.',
  },
]

// ── پیش‌فرض خنثی برای استقرار تعاونی دیگر ────────────────────────────────────────
// تعاونی‌ای که ETEBAR_LANDING_NAME خودش را داده، اطلاعیه‌ها، شرایط سهام، شعار و مجتمع تعاونی گاز را به
// ارث نمی‌برد: بخش‌های ویژه‌ی تعاونی گاز null می‌شوند و هیرو/درباره/سؤالات/فراخوان پیش‌نویس خنثی می‌مانند.
const GENERIC_FAQ: LandingContent['faq']['items'] = [
  {
    q: 'چه کسانی می‌توانند عضو شوند؟',
    a: 'کارکنانی که نامشان در آخرین فهرست کارکنان شرکت است؛ شرایط دقیق عضویت را تعاونی اعلام می‌کند.',
  },
  GAS_FAQ[5],
  {
    q: 'چند سهم می‌توانم بخرم؟',
    a: 'تعداد سهم مجاز را سامانه طبق قاعده‌ی تعاونی و موجودی فعلی شما محاسبه می‌کند و در پیشخوان نشان می‌دهد.',
  },
  {
    q: 'پرداخت چطور انجام می‌شود؟',
    a: 'آنلاین با درگاه بانکی؛ نتیجه‌ی پرداخت بلافاصله در پیشخوان و سابقه‌ی خریدها ثبت می‌شود.',
  },
  GAS_FAQ[6],
]

/**
 * محتوای لندینگ برای همین درخواست. تابع است، نه ثابت ماژول، تا env در زمان اجرا خوانده شود
 * (robots/sitemap در غیر این صورت در build ثابت می‌شدند).
 */
export function getLandingContent(): LandingContent {
  const envName = env('ETEBAR_LANDING_NAME')
  // واقعیت‌ها و محتوای رسمی تعاونی گاز فقط وقتی به کار می‌روند که استقرار همان تعاونی است؛ تعاونی دیگری که
  // ETEBAR_LANDING_NAME خودش را داده، چیزی از تعاونی گاز به ارث نمی‌برد («—» + پیش‌نویس).
  const isGasCoop = !envName || envName === GAS_COOP.name
  const facts = isGasCoop ? GAS_COOP : null
  const name = envName ?? GAS_COOP.name
  const shortName = env('ETEBAR_LANDING_SHORT_NAME') ?? (isGasCoop ? GAS_COOP.shortName : name)
  const productName = 'سامانه‌ی اعتبار'
  const slogan = facts ? `${facts.sloganLead} ${facts.sloganHighlight}` : null
  const eitaaHandle = facts?.eitaa ?? null
  const eitaaHref = eitaaHandle ? messengerUrl.eitaa(eitaaHandle) : null

  const shares = isGasCoop ? gasShares(eitaaHref) : null
  const achievements = isGasCoop ? gasAchievements() : null
  const roadmap = isGasCoop ? GAS_ROADMAP : null
  const principles = isGasCoop ? GAS_PRINCIPLES : null

  // منوی لنگری فقط به بخش‌هایی که واقعاً رندر می‌شوند
  const navItems: (LandingLink | false)[] = [
    !!shares && { label: 'شرایط سهام', href: '#shares' },
    { label: 'مراحل عضویت', href: '#steps' },
    { label: isGasCoop ? 'خدمات' : 'درباره‌ی ما', href: '#about' },
    !!achievements && { label: 'دستاوردها', href: '#achievements' },
    { label: 'سؤالات', href: '#faq' },
    { label: 'تماس', href: '#contact' },
  ]

  return {
    coop: {
      name,
      shortName,
      slogan,
      registrationNo: facts?.registrationNo ?? null,
      nationalId: facts?.nationalId ?? null,
      logo: env('ETEBAR_LANDING_LOGO') ?? '/media/app/tavonigas.png',
      logoAlt: `نشان ${name}`,
    },
    product: { name: productName },
    seo: {
      title: slogan ? `${shortName} | ${slogan}` : `${name} | ${productName}`,
      description: isGasCoop
        ? `خرید سهام و عضویت در ${name}: ارزش هر سهم ۱۰۰ هزار تومان، حداقل ۲۰ سهم. ثبت درخواست و پیگیری خرید سهام صرفاً از طریق وب‌سایت رسمی تعاونی.`
        : `عضویت، احراز هویت و خرید سهم ${name} به‌صورت آنلاین در ${productName}.`,
      siteUrl: resolveSiteUrl(),
    },
    nav: {
      items: navItems.filter((i): i is LandingLink => !!i),
      login: { label: 'ورود', href: '/login' },
      join: SHARE_PURCHASE_CTA,
      menuOpen: 'باز کردن منو',
      menuClose: 'بستن منو',
    },
    // جایگاه پویای نشست (هدر + هیرو) — PACK.md §۷/§۱۰/§۱۱. «پیشخوان» نه «پنل» (کارت ۰۵ ده رشته‌ی
    // قدیمی «پنل» را جدا عوض می‌کند؛ این‌ها از اول «پیشخوان» نوشته شده‌اند).
    session: {
      greeting: '{name} گرامی',
      panelCta: { label: 'ورود به پیشخوان', href: '/dashboard' },
      purchaseCta: { label: 'خرید سهام', href: '/dashboard/my-shares' },
      reportCta: { label: 'گزارش تعاونی', href: '/dashboard' },
      balance: 'سهام شما: {count} سهم',
      // تأیید سعید ۱۴۰۵/۰۸/۰۹ (PACK.md §۱۱ پاسخ ۲، گزینه‌ی ب) — نهایی، بدون TODO.
      zeroSharesInvite: 'جایگاه شما در تعاونی آماده است؛ با خرید سهام رسماً در سرمایه‌ی آن سهیم شوید.',
      // تأیید سعید ۱۴۰۵/۰۸/۰۹ (PACK.md §۱۱ پاسخ ۳) — خط خنثی، بی کلمه‌ی «در انتظار»/«رد»/«تأیید» منفی.
      awaitingApproval: 'خرید شما ثبت شده و در انتظار تأیید تعاونی است',
      credit: {
        disabled: 'سامانه اعتبار — به‌زودی',
        // مقصدها امروز صفحه‌ی مدیریتی‌اند؛ صفحه‌ی اعتبار عضومحور وجود ندارد — PACK.md سؤال باز ۳
        request: { label: 'درخواست اعتبار', href: '/dashboard/credits' },
        followUp: { label: 'پیگیری درخواست اعتبار', href: '/dashboard/credits' },
        purchase: { label: 'خرید اعتباری', href: '/dashboard/introduction-requests/new' },
        installments: { label: 'نمایش اقساط', href: '/dashboard/installments' },
      },
    },
    hero: isGasCoop
      ? {
          // نام رسمی بلند است — در نشان بالای تیتر می‌آید، نه داخل تیتر. تیتر = شعار پوسترها.
          badge: shortName,
          titleLead: GAS_COOP.sloganLead,
          titleHighlight: GAS_COOP.sloganHighlight,
          body: 'تعاونی مصرف، مجموعه‌ای متعلق به اعضاست که با هدف ارتقای رفاه، کاهش هزینه‌های زندگی و ارائه خدمات بهتر فعالیت می‌کند. شما صرفاً مشتری این مجموعه نیستید؛ بلکه به‌عنوان عضو، در آینده و توسعه آن سهیم هستید.',
          primaryCta: SHARE_PURCHASE_CTA,
          secondaryCta: CREDIT_MEMBERSHIP_CTA,
          card: heroCard(),
        }
      : {
          draft: true,
          badge: shortName,
          titleLead: 'عضویت و خرید سهم،',
          titleHighlight: 'آنلاین و بی‌مراجعه‌ی حضوری',
          body: 'ثبت‌نام، احراز هویت، تکمیل فرم عضویت و پرداخت سهم با درگاه بانکی — همه در یک سامانه.',
          primaryCta: SHARE_PURCHASE_CTA,
          secondaryCta: CREDIT_MEMBERSHIP_CTA,
          card: heroCard(),
        },
    shares,
    steps: {
      eyebrow: 'مراحل عضویت و خرید سهام',
      title: 'از ثبت‌نام تا شماره‌ی عضویت',
      intro: 'همان مسیری که سامانه طی می‌کند؛ هر مرحله در پیشخوان شخصی شما دیده می‌شود.',
      items: [
        {
          icon: 'smartphone',
          title: 'ورود با شماره‌ی موبایل',
          body: 'شماره‌ی موبایل خود را وارد کنید. اگر حساب ندارید، نوع خود را انتخاب می‌کنید: کارمند شاغل یا بازنشسته.',
          source: 'apps/etebar/app/(auth)/login/page.tsx',
        },
        {
          icon: 'user-check',
          title: 'ثبت‌نام و احراز هویت',
          body: 'اطلاعات شما با فهرست کارکنان تطبیق داده می‌شود، مالکیت شماره با شاهکار و هویت با ثبت احوال استعلام می‌شود و شماره با کد پیامکی تأیید می‌شود.',
          source: 'apps/etebar/app/(auth)/register/personnel/** · packages/core/kyc',
        },
        {
          icon: 'file-text',
          title: 'تکمیل فرم عضویت',
          body: 'اطلاعات فرم عضویت تعاونی را در پیشخوان شخصی کامل می‌کنید؛ خرید سهم تا کامل‌شدن فرم بسته است.',
          source: 'apps/etebar/app/dashboard/my-shares/complete-profile/page.tsx',
        },
        {
          icon: 'credit-card',
          title: 'خرید سهم آنلاین',
          body: 'تعداد سهم مجاز را سامانه طبق قاعده‌ی تعاونی تعیین می‌کند و پرداخت با درگاه بانکی انجام می‌شود.',
          source: 'apps/etebar/app/dashboard/my-shares/_components/buy-shares-dialog.tsx · apps/etebar/app/api/shares/purchase/route.ts',
        },
        {
          icon: 'badge-check',
          title: 'تأیید تعاونی و شماره‌ی عضویت',
          body: 'پس از بررسی، تعاونی عضویت را تأیید می‌کند و شماره‌ی عضویت شما صادر و در پیشخوان اعلام می‌شود.',
          source: 'apps/etebar/app/api/shares/purchases/[id]/approve/route.ts',
        },
      ],
    },
    // «امکانات سامانه» کارت ۱ این‌جا ادغام شد (components/_archive/features.tsx)؛ سه مورد که در «مراحل»
    // آمده بودند (ورود پیامکی، احراز هویت، خرید با درگاه) تکرار نمی‌شوند.
    panel: {
      title: 'در پیشخوان شخصی شما',
      items: [
        {
          icon: 'history',
          title: 'سابقه‌ی خرید و تراکنش‌ها',
          body: 'وضعیت هر خرید — پرداخت‌شده، در انتظار تأیید، ردشده یا بازگشت وجه — با تاریخ و مبلغ.',
          source: 'apps/etebar/app/dashboard/my-shares/transactions/page.tsx',
        },
        {
          icon: 'layout-dashboard',
          title: 'خلاصه‌ی سهام',
          body: 'سهام و خریدهای خودتان در یک صفحه.',
          source: 'apps/etebar/app/dashboard/overview/page.tsx · apps/etebar/lib/dashboard/get-personnel-dashboard-data.ts',
        },
        {
          icon: 'bell',
          title: 'اعلان‌های عضویت',
          body: 'نتیجه‌ی پرداخت و تأیید یا رد عضویت، همراه شماره‌ی عضویت.',
          source: 'apps/etebar/app/dashboard/notifications/page.tsx · apps/etebar/app/api/shares/purchases/[id]/approve/route.ts',
        },
        {
          icon: 'phone',
          title: 'تغییر امن شماره‌ی موبایل',
          body: 'شماره‌ی جدید با شاهکار و کد پیامکی تأیید می‌شود.',
          source: 'apps/etebar/app/dashboard/my-shares/complete-profile/_components/mobile-change-dialog.tsx',
        },
        {
          icon: 'store',
          title: 'خرید اعتباری با کسر از حقوق',
          body: 'اعتبار خرید، معرفی‌نامه و اقساط از فروشگاه‌های طرف قرارداد.',
          // در منوی پنل عضو غیرفعال است (`disabled: true` برای PERSONNEL) — config/menu.ts
          source: 'apps/etebar/config/menu.ts',
          soon: true,
        },
      ],
    },
    about: isGasCoop
      ? GAS_ABOUT
      : {
          draft: true,
          eyebrow: 'درباره‌ی ما',
          title: `${name} در یک نگاه`,
          // متن را تعاونی می‌دهد — جای خالی کوتاه و خنثی، بی ادعای واقعی
          intro: 'معرفی کوتاه تعاونی، سال تأسیس، حوزه‌ی فعالیت و شرایط عضویت در این بخش می‌آید.',
          items: [],
          message: null,
        },
    achievements,
    roadmap,
    principles,
    faq: {
      draft: !isGasCoop,
      eyebrow: 'سؤالات متداول',
      title: 'پرسش‌های پیش از عضویت',
      intro: isGasCoop
        ? 'پاسخ‌ها از اطلاعیه‌های رسمی هیئت‌مدیره و کارکرد امروز سامانه است.'
        : 'پاسخ‌ها بر پایه‌ی کارکرد امروز سامانه است؛ تعاونی می‌تواند آن‌ها را تکمیل کند.',
      items: isGasCoop ? GAS_FAQ : GENERIC_FAQ,
    },
    cta: isGasCoop
      ? {
          title: 'با هم، برای رفاه بیشتر و آینده‌ای روشن‌تر',
          body: 'آینده تعاونی با مشارکت، اعتماد، شفافیت و همراهی اعضا ساخته می‌شود.',
          primary: SHARE_PURCHASE_CTA,
          secondary: CREDIT_MEMBERSHIP_CTA,
        }
      : {
          draft: true,
          title: 'عضویت و خرید سهم، از همین‌جا',
          body: 'ثبت‌نام چند دقیقه طول می‌کشد؛ هر مرحله را بعداً هم می‌توانید از همان‌جا ادامه دهید.',
          primary: SHARE_PURCHASE_CTA,
          secondary: CREDIT_MEMBERSHIP_CTA,
        },
    contact: {
      title: 'تماس با تعاونی',
      phoneLabel: 'تلفن',
      phone: facts?.phone ?? null,
      phoneHref: facts?.phoneHref ?? null,
      addressLabel: 'نشانی',
      address: facts?.address ?? null,
      hoursLabel: 'ساعات پاسخ‌گویی',
      // هنوز داده نشده — پیش‌نویس (در production ردیفش نمی‌آید)
      hours: null,
      messengersTitle: 'کانال‌های رسمی تعاونی',
      messengers: [
        { kind: 'eitaa', label: 'ایتا', handle: eitaaHandle },
        // هنوز داده نشده‌اند — پیش‌نویس؛ تا شناسه نرسد نمایش داده نمی‌شوند
        { kind: 'bale', label: 'بله', handle: null },
        { kind: 'rubika', label: 'روبیکا', handle: null },
      ],
    },
    footer: {
      linksTitle: 'دسترسی سریع',
      links: [
        ...(shares ? [{ label: 'شرایط خرید سهام', href: '#shares' }] : []),
        { label: 'مراحل عضویت', href: '#steps' },
        { label: 'سؤالات متداول', href: '#faq' },
        { label: 'ورود اعضا', href: '/login' },
      ],
      rights: 'تمامی حقوق محفوظ است.',
      registrationLabel: 'شماره‌ی ثبت',
      nationalIdLabel: 'شناسه‌ی ملی',
      poweredBy: productName,
    },
    draftLabel: 'پیش‌نویس',
    soonLabel: 'به‌زودی',
    emptyValue: EMPTY,
  }
}

/** کارت نمادین کنار هیرو — جای خالی (—)، نه داده‌ی واقعی و نه عدد ساختگی */
function heroCard(): LandingContent['hero']['card'] {
  return {
    label: 'کارت عضویت',
    memberLabel: 'عضو',
    memberValue: 'نام و نام خانوادگی',
    numberLabel: 'شماره‌ی عضویت',
    numberValue: EMPTY,
    sharesLabel: 'سهام',
    sharesValue: EMPTY,
    chips: [
      { icon: 'shield-check', label: 'احراز هویت با ثبت احوال و شاهکار' },
      { icon: 'credit-card', label: 'پرداخت سهم با درگاه بانکی' },
      { icon: 'badge-check', label: 'تأیید عضویت توسط تعاونی' },
    ],
  }
}
