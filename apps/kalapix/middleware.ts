import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import type { AtlasRole } from '@atlas/auth'

/**
 * احراز هویت کالاپیکس — **deny-by-default**.
 *
 * برخلاف `apps/aatilis-panel/middleware.ts` که فهرست صریحی از مسیرهای محافظت‌شده
 * دارد، اینجا هرچه در فهرست عمومی زیر نباشد نیاز به لاگین دارد. دلیلش این است که
 * تا امروز این اپ **هیچ** احراز هویتی نداشت و به همین خاطر روی پروداکشن مجبور بود
 * پشت `127.0.0.1` بماند؛ با allowlist، اضافه‌شدن یک صفحهٔ جدید در آینده به‌صورت
 * خاموش بدون محافظت می‌ماند. با deny-by-default، فراموش‌کردن یعنی «بسته»، نه «باز».
 *
 * ## نقش‌ها
 *
 * - `GET` / `HEAD` — هر کاربر احراز هویت‌شده (OPERATOR هم صف بررسی را می‌بیند).
 * - درخواست‌های تغییردهنده (`POST`, `PATCH`, …) — فقط `ADMIN`، مگر اینکه مسیر در
 *   فهرست `OPERATOR_MUTATION_PATHS` یا الگوی `OPERATOR_MUTATION_PATTERNS` باشد.
 *   این الگوی deny-by-default مطابق همان فلسفهٔ فهرست عمومی است: endpoint جدید
 *   بدون تدبیر صریح، بسته می‌ماند.
 *
 * **تصمیم سعید — ۱۴۰۵/۰۷/۳۰:** OPERATOR می‌تواند تصویر آپلود کند **و** تصویری
 * که خودش آپلود کرده را تأیید کند. ADMIN فقط برای مدیریت (همگام‌سازی
 * WooCommerce، ثبت کاربر) لازم است.
 */

/** مسیرهایی که عمداً بدون لاگین در دسترس‌اند. */
const PUBLIC_PATHS = [
  '/login',
  // خودِ NextAuth — بدون این، لاگین ممکن نیست (حلقهٔ بی‌نهایت redirect).
  '/api/auth',
  // HEALTHCHECK داکر این را می‌زند و session ندارد.
  '/api/health',
]

/**
 * تغییرهایی که OPERATOR نیز مجاز به انجام آن‌هاست.
 *
 * این لیست از کارت ۳۶ (آپلود تصویر توسط اپراتور) نشأت می‌گیرد و
 * deny-by-default است: هر endpoint جدیدی که اینجا نباشد، برای OPERATOR
 * خودکار بسته است.
 *
 * | مسیر (pathname کامل)                   | method | دلیل                                    |
 * |----------------------------------------|--------|-----------------------------------------|
 * | /api/kalapix/images                    | POST   | آپلود تصویر — هستهٔ کارت ۳۶            |
 * | /api/kalapix/images/fetch-url          | POST   | واکشی URL برای آماده‌سازی blob آپلود   |
 * | /api/kalapix/images/<id>/verify (regex)| POST   | تأیید تصویر خودآپلودشده — کارت KPX-M8-1 (۱۴۰۵/۰۷/۳۰) |
 * | /api/kalapix/products/<id>/skip-image  | POST   | «پیدا نشد»: کالا به ته فهرست بی‌تصویر — KPX-M12 (۱۴۰۵/۰۸/۱۹) |
 *
 * مسیرهایی که **اینجا نیستند** برای OPERATOR بسته‌اند:
 * - /api/kalapix/images/:id/replace — جایگزینی تصویر موجود: فقط ADMIN
 * - /api/kalapix/sites/* — مدیریت سایت: فقط ADMIN
 */
const OPERATOR_MUTATION_PATHS: ReadonlySet<string> = new Set([
  '/api/kalapix/images',
  '/api/kalapix/images/fetch-url',
])

/**
 * مسیرهای OPERATOR که شامل پارامتر داینامیک (مثل id عددی) هستند.
 * برای این‌ها از تطابق regex استفاده می‌شود.
 * مسیر دقیق: /api/kalapix/images/<id عددی>/verify — نه بیشتر، نه کمتر.
 */
const OPERATOR_MUTATION_PATTERNS: ReadonlyArray<RegExp> = [
  /^\/api\/kalapix\/images\/\d+\/verify$/,
  // KPX-M12: «پیدا نشد» — فقط ترتیب فهرست بی‌تصویر را عوض می‌کند (imageSkippedAt).
  /^\/api\/kalapix\/products\/\d+\/skip-image$/,
]

const MUTATION_METHODS: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })

  if (isPublic(pathname)) {
    // کاربر لاگین‌کرده نباید دوباره صفحهٔ ورود را ببیند.
    if (pathname === '/login' && token) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  if (!token) {
    // پروکسی API با ۴۰۱ جواب می‌دهد، نه redirect — وگرنه fetch‌های کلاینت به‌جای خطا،
    // HTML صفحهٔ لاگین را می‌گیرند و با یک ParseError مبهم شکست می‌خورند.
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'برای این عملیات باید وارد شوید' }, { status: 401 })
    }

    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // کاربر احراز هویت شده است — حالا نقش‌ها را بررسی می‌کنیم.
  //
  // GET/HEAD: هر نقشی مجاز است (اپراتور باید بتواند صف بررسی را بخواند).
  // mutations: فقط ADMIN، مگر اینکه مسیر در OPERATOR_MUTATION_PATHS باشد.
  //
  // ⚠️ این بررسی فقط روی مسیرهای /api/kalapix/ اعمال می‌شود؛
  // صفحات UI به‌وسیلهٔ پوشش session بالا محافظت می‌شوند.
  if (pathname.startsWith('/api/kalapix/') && MUTATION_METHODS.has(request.method)) {
    const role = token.role as AtlasRole
    const operatorAllowed =
      OPERATOR_MUTATION_PATHS.has(pathname) ||
      OPERATOR_MUTATION_PATTERNS.some((re) => re.test(pathname))
    if (role !== 'ADMIN' && !operatorAllowed) {
      return NextResponse.json(
        { ok: false, error: 'این عملیات نیاز به سطح دسترسی مدیر دارد' },
        { status: 403 },
      )
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // همه‌چیز به‌جز دارایی‌های استاتیک Next و فایل‌های داخل public/.
    // ⚠️ `api` عمداً اینجا مستثنا **نشده** — پروکسی `/api/kalapix/*` دقیقاً همان
    // چیزی است که باید محافظت شود.
    '/((?!_next/static|_next/image|favicon.ico|media).*)',
  ],
}
