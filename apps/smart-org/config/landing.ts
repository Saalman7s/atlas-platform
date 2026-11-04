// محتوای صفحه‌ی فرود عمومی سازمان هوشمند — تنها جایی که متن لندینگ نوشته می‌شود.
// سند: docs/smart-org/PLAN.md، ROADMAP.md، BRIEF.md
// پالت: سبک ClickUp — بنفش‌های عمیق، گرادیان بنفش/صورتی، زمینه‌ی روشن برای بخش‌ها (کارت ۰۷).
//
// قاعده‌ها:
// - عدد آماری ساختگی، نام یا لوگوی مشتری، گواهی جعلی ممنوع (کارت ۰۷ 🔴).
// - محتوا فقط از ویژگی‌های واقعی محصول، مستند در docs/smart-org/.
// - هیچ نام شخص یا کد ملی یا نام مشتری این‌جا نمی‌آید.

// ── پالت — سبک ClickUp ────────────────────────────────────────────────────
// رنگ اصلی: بنفش (#7C3AED) + صورتی گرادیان (#EC4899).
// زمینه‌ی هیرو: بنفش بسیار تیره (#12002E). زمینه‌ی بخش‌ها: سفید / بنفش کم‌رنگ (#F5F3FF).
// جوهر متن: indigo خیلی تیره (#1E1B4B). مرز ۱px: (#EDE9FE).
export const landingPalette = {
  deep: '#12002E',       // پس‌زمینه‌ی هیرو و ناوبار
  purple: '#7C3AED',     // بنفش اصلی برند
  violet: '#A78BFA',     // بنفش روشن‌تر — نیمه‌ی دوم تیتر روی هیرو
  pink: '#EC4899',       // انتهای گرادیان / آکسنت گرم
  purpleText: '#6D28D9', // بنفش تیره برای متن روی سفید (کنتراست ≥ 4.5)
  ink: '#1E1B4B',        // جوهر متن — indigo تیره روی سفید ~15
  inkMuted: '#6B7280',   // متن فرعی روی سفید 5.3
  paper: '#FFFFFF',
  paperAlt: '#F5F3FF',   // بنفش کم‌رنگ — بخش‌های یکی‌درمیان
  line: '#EDE9FE',       // مرز ۱px
  purpleTint: '#EDE9FE', // پس‌زمینه‌ی آیکون بنفش
  pinkTint: '#FCE7F3',   // پس‌زمینه‌ی آیکون صورتی
  greenTint: '#ECFDF5',  // پس‌زمینه‌ی آیکون سبز
  blueTint: '#EFF6FF',   // پس‌زمینه‌ی آیکون آبی
  orangeTint: '#FFF7ED', // پس‌زمینه‌ی آیکون نارنجی
  violetTint: '#F3E8FF', // پس‌زمینه‌ی آیکون ویولت
} as const

export type LandingPaletteKey = keyof typeof landingPalette

// ── تایپ‌ها ──────────────────────────────────────────────────────────────────

export interface LandingLink {
  label: string
  href: string
}

export type LandingCta = LandingLink & { soon?: boolean }

export type FeatureColor = 'purple' | 'pink' | 'green' | 'blue' | 'orange' | 'violet'

export interface Feature {
  icon: string         // نام آیکون از lucide (در components/icons.ts نگاشته می‌شود)
  title: string
  body: string
  color: FeatureColor
}

export interface DeployItem {
  icon: string
  title: string
  body: string
}

export interface LandingContent {
  meta: {
    title: string
    description: string
    siteUrl: string
  }
  nav: {
    logo: string
    logoAlt: string
    name: string
    tagline: string
    items: LandingLink[]
    login: LandingLink
    menuOpen: string
    menuClose: string
  }
  hero: {
    badge: string
    titleLead: string
    titleHighlight: string
    body: string
    primaryCta: LandingCta
    secondaryCta: LandingCta
  }
  features: {
    eyebrow: string
    title: string
    intro: string
    items: Feature[]
  }
  deploy: {
    eyebrow: string
    title: string
    intro: string
    items: DeployItem[]
  }
  cta: {
    title: string
    body: string
    primary: LandingCta
    secondary: LandingCta
  }
  footer: {
    name: string
    tagline: string
    logo: string
    logoAlt: string
    links: LandingLink[]
    copyright: string
  }
}

// ── محتوا ────────────────────────────────────────────────────────────────────

export function getLandingContent(): LandingContent {
  const name = process.env.NEXT_PUBLIC_BRAND_NAME || 'سازمان هوشمند'
  const logo = process.env.NEXT_PUBLIC_BRAND_LOGO || '/media/brand/logo.png'
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''

  return {
    meta: {
      title: `${name} — سامانه‌ی جامع مدیریت سازمان`,
      description:
        'مدیریت یکپارچه‌ی سازمان با مدیرهای هوشمند، اسناد چندطرفه، و استقرار روی سرور خودتان',
      siteUrl,
    },
    nav: {
      logo,
      logoAlt: name,
      name,
      tagline: 'سامانه‌ی جامع مدیریت سازمان',
      items: [
        { label: 'قابلیت‌ها', href: '#features' },
        { label: 'استقرار', href: '#deploy' },
        { label: 'تماس', href: '#contact' },
      ],
      login: { label: 'ورود', href: '/login' },
      menuOpen: 'باز کردن منو',
      menuClose: 'بستن منو',
    },
    hero: {
      badge: 'مدیریت سازمان با هوش مصنوعی',
      titleLead: 'سازمانت را',
      titleHighlight: 'هوشمند اداره کن',
      body:
        'مدیرهای هوشمند به جای تو جلسه می‌گذارند، پیگیری می‌کنند، و گزارش می‌دهند. تو تصمیم می‌گیری.',
      primaryCta: { label: 'ورود به پنل', href: '/login' },
      secondaryCta: { label: 'بیشتر بدان', href: '#features' },
    },
    features: {
      eyebrow: 'قابلیت‌های محصول',
      title: 'هر واحد سازمانت یک مدیر هوشمند دارد',
      intro:
        'از قرارداد و حقوقی تا محتوا و شبکه‌های اجتماعی — همه در یک محیط کاری یکپارچه. داده‌ها روی سرور خودتان.',
      items: [
        {
          icon: 'file-text',
          title: 'قرارداد و حقوقی',
          body: 'اسناد چندطرفه با راهبر قابل انتقال. تاریخچه‌ی بند به بند. صادرات به PDF و مارک‌داون.',
          color: 'purple',
        },
        {
          icon: 'bar-chart-2',
          title: 'فروش و مشتریان',
          body: 'سرنخ → پروپوزال → قرارداد در یک جریان. گزارش و داشبورد مدیریتی روی داده‌ی واقعی سازمان.',
          color: 'pink',
        },
        {
          icon: 'globe',
          title: 'وب‌سایت و محتوا',
          body: 'مدیر محتوا، سئو، و شبکه‌های اجتماعی. برنامه‌ریزی و انتشار از یک پنل.',
          color: 'blue',
        },
        {
          icon: 'layout-dashboard',
          title: 'دفتر مدیریت پروژه',
          body: 'وظیفه، تسک، ددلاین، و گزارش پیشرفت. چارت سازمانی زنده‌ی سازمان.',
          color: 'green',
        },
        {
          icon: 'terminal',
          title: 'کنسول سشن‌ها',
          body: 'گفتگو مستقیم با ایستگاه‌های هوشمند. مشاهده‌ی وضعیت مدیرها در لحظه.',
          color: 'orange',
        },
        {
          icon: 'shield-check',
          title: 'برند و هویت سازمانی',
          body: 'مدیر برند سازمان. راهنمای هویت بصری. یکپارچگی برند در همه‌ی خروجی‌ها.',
          color: 'violet',
        },
        {
          icon: 'users',
          title: 'دسترسی اختصاصی کارمند',
          body: 'هر کارمند فقط به آنچه نیاز دارد دسترسی دارد. مدیریت نقش و محیط کاری از پنل.',
          color: 'purple',
        },
        {
          icon: 'server',
          title: 'زیرساخت و سرور',
          body: 'نظارت بر سرورها، سرویس‌ها، و زیرساخت روی سرور سازمان. تمام در یک داشبورد.',
          color: 'blue',
        },
      ],
    },
    deploy: {
      eyebrow: 'استقرار',
      title: 'روی سرور خودتان، با قالب‌های ما',
      intro:
        'نصب روی سرور خودتان با لایسنس مشخص. داده‌ها پیش شماست، قالب‌ها و مدیرهای هوشمند از ابر ما می‌آیند.',
      items: [
        {
          icon: 'server',
          title: 'نصب روی سرور خودتان',
          body: 'بسته‌ی نصب آماده. یک دستور نصب. دیتابیس و فایل‌ها روی زیرساخت خودتان.',
        },
        {
          icon: 'cloud',
          title: 'قالب‌ها از ابر ما',
          body: 'قالب‌های سند نسخه‌دار. به‌روزرسانی کنترل‌شده و مرحله‌به‌مرحله. تصمیم ارتقا با شماست.',
        },
        {
          icon: 'cpu',
          title: 'هوش مصنوعی از درگاه ما',
          body: 'سنجش و سقف مصرف هوش مصنوعی از درگاه اختصاصی. مدل محلی روی سرور خودتان هم ممکن است.',
        },
      ],
    },
    cta: {
      title: 'همین امروز شروع کنید',
      body: 'به پنل وارد شوید و اولین محیط کاری سازمانتان را بسازید.',
      primary: { label: 'ورود به پنل', href: '/login' },
      secondary: { label: 'قابلیت‌ها', href: '#features' },
    },
    footer: {
      name,
      tagline: 'سامانه‌ی جامع مدیریت سازمان',
      logo,
      logoAlt: name,
      links: [
        { label: 'قابلیت‌ها', href: '#features' },
        { label: 'استقرار', href: '#deploy' },
        { label: 'ورود', href: '/login' },
      ],
      copyright: `© ${new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date())} ${name}`,
    },
  }
}
