// محتوای صفحه‌ی فرود عمومی اعتبار — تنها جایی که متن لندینگ نوشته می‌شود.
// سند: docs/etebar/features/landing.md (تصمیم‌های ۳، ۴، ۵، ۷، ۸، ۹).
//
// قاعده‌ها:
// - کامپوننت‌های app/(landing)/** هیچ رشته‌ی فارسی هاردکد ندارند؛ پرکردن محتوای تعاونی = ویرایش همین فایل.
// - هر بلوکی که محتوای واقعی تعاونی لازم دارد `draft: true` است؛ در dev کنارش نشان «پیش‌نویس» دیده
//   می‌شود (DraftBadge)، در production نه. وقتی سعید متن را داد، متن را جایگزین کن و `draft` را بردار.
// - عدد آمار ساختگی ممنوع: تا عدد واقعی نرسیده، مقدار «—» است.
// - «امکانات» و «مراحل» فقط از جریان‌هایی که امروز در اعتبار کار می‌کنند؛ هر مورد فایل منبعش را در
//   `source` دارد تا بازبینی بعدی بتواند ادعا را با کد بسنجد. آنچه برای عضو هنوز بسته است `soon: true`.
// - پیام‌رسان فقط ایتا/بله/روبیکا — تایپ `MessengerKind` چیز دیگری نمی‌پذیرد.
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

export type MessengerKind = 'eitaa' | 'bale' | 'rubika'

export interface LandingContent {
  coop: Draftable & {
    /** نام رسمی/نمایشی تعاونی */
    name: string
    shortName: string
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
  about: Draftable & {
    eyebrow: string
    title: string
    paragraphs: string[]
    facts: { label: string; value: string }[]
  }
  stats: Draftable & {
    title: string
    items: { label: string; value: string; hint?: string }[]
  }
  steps: {
    eyebrow: string
    title: string
    intro: string
    items: { icon: LandingIcon; title: string; body: string; source: string }[]
  }
  features: {
    eyebrow: string
    title: string
    intro: string
    items: { icon: LandingIcon; title: string; body: string; source: string; soon?: boolean }[]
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
  /** هر مقدار null یعنی هنوز داده نشده: «—» + نشان «پیش‌نویس» کنار همان مقدار (نه کل بلوک). */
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
    messengers: { kind: MessengerKind; label: string; /** شناسه بدون @؛ null = هنوز داده نشده */ handle: string | null }[]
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

// ── واقعیت‌های رسمی تعاونی گاز (پیش‌فرض این استقرار) ─────────────────────────────
// منبع: تفاهم‌نامه‌ی مشاوره، aatilis_ops/اسناد/حقوقی/قراردادها/مشاوره/تعاونی مصرف گاز خراسان رضوی/
// (از طریق ETB-M1، ۱۴۰۵/۰۷/۲۵) — رسمی‌اند، پس پیش‌نویس نیستند. نام یا شماره‌ی ملی هیچ شخصی این‌جا نیاید.
// هیچ دامنه‌ای هاردکد نمی‌شود (استقرار از etebar.tavonigas.ir به tavonigas.ir می‌رود) — نشانی سایت از env.
const GAS_COOP = {
  name: 'شرکت تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی',
  shortName: 'تعاونی مصرف کارکنان گاز خراسان رضوی',
  registrationNo: '۷۲۲۰۵',
  nationalId: '۱۴۰۰۹۱۴۲۱۴۴',
  address: 'مشهد، بلوار خیام، تقاطع ارشاد، ساختمان مرکزی شرکت گاز استان خراسان رضوی، طبقه ۱-',
  phone: '۰۵۱-۳۷۰۷۲۱۷۳',
  phoneHref: 'tel:+985137072173',
} as const

// ── دو CTA (تصمیم سعید ۱۴۰۵/۰۷/۲۵) ─────────────────────────────────────────
// اصلی: «خرید سهام» → صفحه‌ی خرید سهم عضو (app/dashboard/my-shares/page.tsx). بازدیدکننده‌ی خارج‌شده از
// /login می‌گذرد؛ ثبت‌نام هم از همان‌جا شروع می‌شود (/register خودش به /login می‌رود —
// app/(auth)/register/page.tsx). `callbackUrl` برای برگشت مستقیم به خرید سهم است؛ امروز صفحه‌ی ورود
// بعد از ورود همیشه به /dashboard می‌رود (router.push ثابت در app/(auth)/login/page.tsx) و «سهام من» از
// منوی پنل در دسترس است — وقتی ورود callbackUrl را پذیرفت، این پیوند بی‌تغییر درست کار می‌کند.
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

/**
 * محتوای لندینگ برای همین درخواست. تابع است، نه ثابت ماژول، تا env در زمان اجرا خوانده شود
 * (robots/sitemap در غیر این صورت در build ثابت می‌شدند).
 */
export function getLandingContent(): LandingContent {
  const envName = env('ETEBAR_LANDING_NAME')
  // واقعیت‌های رسمی تعاونی گاز فقط وقتی به کار می‌روند که استقرار همان تعاونی است؛ تعاونی دیگری که
  // ETEBAR_LANDING_NAME خودش را داده، تلفن/نشانی/شماره‌ی ثبت تعاونی گاز را به ارث نمی‌برد («—» + پیش‌نویس).
  const isGasCoop = !envName || envName === GAS_COOP.name
  const facts = isGasCoop ? GAS_COOP : null
  const name = envName ?? GAS_COOP.name
  const shortName = env('ETEBAR_LANDING_SHORT_NAME') ?? (isGasCoop ? GAS_COOP.shortName : name)
  const productName = 'سامانه‌ی اعتبار'

  return {
    coop: {
      name,
      shortName,
      registrationNo: facts?.registrationNo ?? null,
      nationalId: facts?.nationalId ?? null,
      logo: env('ETEBAR_LANDING_LOGO') ?? '/media/app/tavonigas.png',
      logoAlt: `نشان ${name}`,
    },
    product: { name: productName },
    seo: {
      title: `${name} | ${productName}`,
      description: `عضویت، احراز هویت و خرید سهم ${name} به‌صورت آنلاین در ${productName}.`,
      siteUrl: resolveSiteUrl(),
    },
    nav: {
      items: [
        { label: 'درباره‌ی ما', href: '#about' },
        { label: 'مراحل عضویت', href: '#steps' },
        { label: 'امکانات', href: '#features' },
        { label: 'سؤالات متداول', href: '#faq' },
        { label: 'تماس', href: '#contact' },
      ],
      login: { label: 'ورود', href: '/login' },
      join: SHARE_PURCHASE_CTA,
      menuOpen: 'باز کردن منو',
      menuClose: 'بستن منو',
    },
    hero: {
      draft: true,
      // نام رسمی بلند است (۳۵ حرف نام کوتاه) — در نشان بالای تیتر می‌آید، نه داخل تیتر، تا تیتر دو خط بماند
      badge: shortName,
      titleLead: 'عضویت و خرید سهم،',
      titleHighlight: 'آنلاین و بی‌مراجعه‌ی حضوری',
      body: 'ثبت‌نام، احراز هویت، تکمیل فرم عضویت و پرداخت سهم با درگاه بانکی — همه در یک سامانه.',
      primaryCta: SHARE_PURCHASE_CTA,
      secondaryCta: CREDIT_MEMBERSHIP_CTA,
      card: {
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
      },
    },
    about: {
      draft: true,
      eyebrow: 'درباره‌ی ما',
      title: `${name} در یک نگاه`,
      // متن را سعید می‌دهد — جای خالی کوتاه و خنثی، بی ادعای واقعی
      paragraphs: ['معرفی کوتاه تعاونی، سال تأسیس، حوزه‌ی فعالیت و شرایط عضویت در این بخش می‌آید.'],
      facts: [
        { label: 'سال تأسیس', value: EMPTY },
        { label: 'حوزه‌ی فعالیت', value: EMPTY },
        { label: 'اعضای مجاز', value: EMPTY },
      ],
    },
    stats: {
      draft: true,
      title: 'تعاونی به عدد',
      // عدد ساختگی ممنوع — تا عدد رسمی برسد «—» می‌ماند (سند §۳ ردیف ۴).
      items: [
        { label: 'اعضا', value: EMPTY },
        { label: 'سهام صادرشده', value: EMPTY },
        { label: 'سال فعالیت', value: EMPTY },
        { label: 'ارزش اسمی هر سهم', value: EMPTY },
      ],
    },
    steps: {
      eyebrow: 'مراحل عضویت',
      title: 'از ثبت‌نام تا شماره‌ی عضویت',
      intro: 'همان مسیری که سامانه طی می‌کند؛ هر مرحله در پنل شخصی شما دیده می‌شود.',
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
          body: 'اطلاعات فرم عضویت تعاونی را در پنل شخصی کامل می‌کنید؛ خرید سهم تا کامل‌شدن فرم بسته است.',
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
          body: 'پس از بررسی، تعاونی عضویت را تأیید می‌کند و شماره‌ی عضویت شما صادر و در پنل اعلام می‌شود.',
          source: 'apps/etebar/app/api/shares/purchases/[id]/approve/route.ts',
        },
      ],
    },
    features: {
      eyebrow: 'امکانات سامانه',
      title: 'آنچه اعضا امروز در سامانه دارند',
      intro: 'فقط امکاناتی که همین حالا کار می‌کنند؛ آنچه هنوز آماده نیست برچسب «به‌زودی» دارد.',
      items: [
        {
          icon: 'smartphone',
          title: 'ورود با کد پیامکی',
          body: 'ورود با شماره‌ی موبایل و کد یک‌بارمصرف؛ رمز عبور فقط راه جایگزین است.',
          source: 'apps/etebar/app/(auth)/login/page.tsx',
        },
        {
          icon: 'shield-check',
          title: 'احراز هویت رسمی',
          body: 'استعلام هویت از ثبت احوال و مالکیت شماره از شاهکار، با نمایش وضعیت و راه اصلاح در پنل.',
          source: 'apps/etebar/app/dashboard/my-shares/complete-profile/_components/identity-verification-card.tsx',
        },
        {
          icon: 'credit-card',
          title: 'خرید سهم با درگاه بانکی',
          body: 'محاسبه‌ی خودکار تعداد سهم مجاز و پرداخت آنلاین، بدون مراجعه‌ی حضوری.',
          source: 'apps/etebar/app/dashboard/my-shares/page.tsx · apps/etebar/lib/zibal.ts',
        },
        {
          icon: 'history',
          title: 'سابقه‌ی خرید و تراکنش‌ها',
          body: 'وضعیت هر خرید — پرداخت‌شده، در انتظار تأیید، ردشده یا بازگشت وجه — با تاریخ و مبلغ.',
          source: 'apps/etebar/app/dashboard/my-shares/transactions/page.tsx',
        },
        {
          icon: 'layout-dashboard',
          title: 'پنل شخصی عضو',
          body: 'خلاصه‌ی سهام، اعتبار و اقساط خودتان در یک صفحه.',
          source: 'apps/etebar/app/dashboard/overview/page.tsx · apps/etebar/lib/dashboard/get-personnel-dashboard-data.ts',
        },
        {
          icon: 'bell',
          title: 'اعلان‌های عضویت',
          body: 'نتیجه‌ی پرداخت و تأیید یا رد عضویت، همراه شماره‌ی عضویت، در اعلان‌های پنل.',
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
          title: 'خرید اعتباری از فروشگاه‌های طرف قرارداد',
          body: 'اعتبار خرید، معرفی‌نامه و اقساط برای اعضا.',
          // در منوی پنل عضو غیرفعال است (`disabled: true` برای PERSONNEL) — config/menu.ts
          source: 'apps/etebar/config/menu.ts',
          soon: true,
        },
      ],
    },
    faq: {
      draft: true,
      eyebrow: 'سؤالات متداول',
      title: 'پرسش‌های پیش از عضویت',
      intro: 'پاسخ‌ها بر پایه‌ی کارکرد امروز سامانه است؛ تعاونی می‌تواند آن‌ها را تکمیل کند.',
      items: [
        {
          q: 'چه کسانی می‌توانند عضو شوند؟',
          a: 'کارکنانی که نامشان در آخرین فهرست کارکنان شرکت است. بازنشسته‌ها هم حساب می‌سازند و سهام فعلی خود را می‌بینند؛ شرایط دقیق عضویت را تعاونی اعلام می‌کند.',
        },
        {
          q: 'برای ثبت‌نام چه اطلاعاتی لازم است؟',
          a: 'شماره‌ی موبایلی که به نام خودتان است، کد ملی، تاریخ تولد و نام و نام خانوادگی؛ بسته به نوع استخدام، کد پرسنلی هم.',
        },
        {
          q: 'چرا احراز هویت لازم است؟',
          a: 'فهرست سهامداران با ثبت احوال مقایسه می‌شود؛ احراز هویت جلوی اختلاف اطلاعات و برگشت پرونده را می‌گیرد.',
        },
        {
          q: 'چند سهم می‌توانم بخرم؟',
          a: 'تعداد سهم مجاز را سامانه طبق قاعده‌ی تعاونی و موجودی فعلی شما محاسبه می‌کند و در پنل نشان می‌دهد.',
        },
        {
          q: 'پرداخت چطور انجام می‌شود؟',
          a: 'آنلاین با درگاه بانکی؛ نتیجه‌ی پرداخت بلافاصله در پنل و سابقه‌ی خریدها ثبت می‌شود.',
        },
        {
          q: 'شماره‌ی عضویت کی صادر می‌شود؟',
          a: 'برای عضو جدید، پس از پرداخت و تأیید تعاونی؛ شماره در اعلان‌های پنل به شما اطلاع داده می‌شود.',
        },
        {
          q: 'اگر شماره‌ی موبایلم عوض شود چه کنم؟',
          a: 'از پنل شخصی شماره‌ی جدید را ثبت کنید؛ با شاهکار و کد پیامکی تأیید می‌شود.',
        },
      ],
    },
    cta: {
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
      // هنوز داده نشده — پیش‌نویس
      hours: null,
      messengersTitle: 'ما را در پیام‌رسان‌ها دنبال کنید',
      messengers: [
        { kind: 'eitaa', label: 'ایتا', handle: null },
        { kind: 'bale', label: 'بله', handle: null },
        { kind: 'rubika', label: 'روبیکا', handle: null },
      ],
    },
    footer: {
      linksTitle: 'دسترسی سریع',
      links: [
        { label: 'مراحل عضویت', href: '#steps' },
        { label: 'امکانات', href: '#features' },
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
