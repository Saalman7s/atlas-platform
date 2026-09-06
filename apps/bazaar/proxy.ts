// هدف: بازار از **هر آدرسی** که بالا بیاید کار کند — `localhost`، IP شبکهٔ محلی،
// IP هات‌اسپات گوشی — بدون اینکه لازم باشد کسی متغیر محیطی را دست بزند و کانتینر را
// دوباره بالا بیاورد.
//
// ── مسئله ───────────────────────────────────────────────────────────────────
// تا امروز `NEXTAUTH_URL` روی یک آدرس ثابت تنظیم می‌شد (`http://localhost:3007`).
// این «تلهٔ ۱» مستندشده در `docs/bazaar/PROJECT_CONTEXT.md` است: صفحه از گوشی بالا
// می‌آمد ولی **ورود کار نمی‌کرد**، چون NextAuth کاربر را به `localhost` گوشی
// ریدایرکت می‌کرد. هر بار که IP عوض می‌شد (هات‌اسپات، شبکهٔ جدید) باید دستی
// اصلاح می‌شد.
//
// ── راه‌حل ──────────────────────────────────────────────────────────────────
// `next-auth@4.24.13` متغیر `AUTH_TRUST_HOST` را می‌شناسد. در
// `node_modules/next-auth/utils/detect-origin.js`:
//
//     if (process.env.VERCEL ?? process.env.AUTH_TRUST_HOST)
//       return `${protocol === "http" ? "http" : "https"}://${forwardedHost}`;
//     return process.env.NEXTAUTH_URL;
//
// یعنی با روشن‌بودن آن فلگ، مبدأ از هدر `Host` خودِ درخواست ساخته می‌شود و
// `NEXTAUTH_URL` نادیده گرفته می‌شود — دقیقاً همان رفتاری که می‌خواهیم.
//
// ⚠️ **ولی یک تلهٔ ظریف دارد که این فایل برای همان نوشته شده.** به همان خط نگاه کن:
// وقتی `x-forwarded-proto` وجود نداشته باشد، `protocol` برابر `undefined` است و
// شرط `protocol === "http"` نادرست می‌شود، پس تابع **`https://` برمی‌گرداند**. در dev
// که پروکسی معکوسی در کار نیست و اتصال مستقیم و ساده روی HTTP است، این یعنی NextAuth
// آدرس‌های `https://192.168.x.x:3007` می‌سازد و ورود دوباره می‌شکند — این بار با خطایی
// گیج‌کننده‌تر از قبل.
//
// پس این فایل تنها یک کار می‌کند: اگر هدر `x-forwarded-proto` نیامده بود، آن را از
// پروتکل واقعی همان درخواست پر می‌کند. اگر پشت پروکسی معکوس باشیم (پروداکشن آینده با
// HTTPS)، هدر از قبل هست و دست‌نخورده رد می‌شود.
//
// ── چرا `proxy.ts` و نه `middleware.ts` ─────────────────────────────────────
// در Next 16 نام این قرارداد عوض شده. `next/dist/lib/constants.js`:
// `PROXY_FILENAME = 'proxy'`. اگر `middleware.ts` بنویسیم هشدار deprecation می‌دهد
// («The "middleware" file convention is deprecated. Please use "proxy" instead»)،
// و اگر **هر دو** فایل موجود باشند build با خطا می‌ایستد.
import { NextRequest, NextResponse } from 'next/server'

export function proxy(request: NextRequest) {
  // هدر از قبل هست (پشت پروکسی معکوس) ⟹ دست نزن. اعتماد به مقدار موجود درست است،
  // چون آن را پروکسی خودمان گذاشته نه کلاینت.
  if (request.headers.has('x-forwarded-proto')) return NextResponse.next()

  const headers = new Headers(request.headers)
  // `nextUrl.protocol` به‌صورت `"http:"` می‌آید — دونقطه باید برداشته شود، وگرنه
  // مقایسهٔ `protocol === "http"` در next-auth باز هم رد می‌شود.
  headers.set('x-forwarded-proto', request.nextUrl.protocol.replace(':', ''))

  return NextResponse.next({ request: { headers } })
}

export const config = {
  // فایل‌های ایستا کنار گذاشته شده‌اند. بقیهٔ مسیرها عمداً پوشش داده می‌شوند و نه فقط
  // `/api/auth/*`: `getServerSession` در route handlerها و کامپوننت‌های سروری هم صدا
  // زده می‌شود و همان‌جا هم مبدأ درست لازم است.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
