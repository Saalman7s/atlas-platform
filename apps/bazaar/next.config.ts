import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
 output: 'standalone',
 outputFileTracingRoot: resolve(currentDir, '../..'),
 // Next's file tracer misses the generated Prisma client (it lives outside
 // this app's own directory tree, in the monorepo-root node_modules, and
 // its real entrypoint isn't reachable via static analysis) — force-include
 // it so `standalone` output actually has it. @prisma/adapter-pg and
 // @prisma/client-runtime-utils are handled separately in
 // docker/prod/Dockerfile via `pnpm deploy` (NOT included here — Next's
 // partial trace of them collides with that deploy's copy at build time).
 outputFileTracingIncludes: {
   '/**': ['../../node_modules/@prisma/bazaar-client/**/*'],
 },
 images: {},
 transpilePackages: [
   '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config',
    '@atlas/ui', '@atlas/persian-text', '@atlas/persian-date', "@atlas/export"
  ],
  // ── دسترسی به dev server از شبکهٔ محلی (۱۴۰۵/۰۶/۱۵) ──────────────────────────
  // Next 16 دسترسی cross-origin به منابع dev (`/_next/*`، از جمله webpack-hmr) را
  // به‌طور پیش‌فرض می‌بندد. اثرش گیج‌کننده است: وقتی صفحه را از IP شبکه باز می‌کنی
  // HTML با کد ۲۰۰ می‌آید ولی باندل جاوااسکریپت بلاک می‌شود، React هرگز hydrate
  // نمی‌شود، و دکمهٔ ورود هیچ کاری نمی‌کند — فقط یک رشته درخواست تکراری `GET /login?`
  // در لاگ می‌بینی و هیچ خطایی در UI نیست.
  //
  // به‌جای هاردکدکردن یک IP، کل بازه‌های خصوصی داده شده تا با عوض‌شدن IP هات‌اسپات
  // یا شبکه چیزی نشکند. تطبیق در `csrf-protection.js` بخش‌به‌بخش روی `.` انجام
  // می‌شود و هر `*` دقیقاً یک بخش را می‌گیرد، پس روی IPv4 هم کار می‌کند.
  //
  // ⚠️ فقط روی dev server اثر دارد؛ در build پروداکشن این مسیرها اصلاً وجود ندارند.
  allowedDevOrigins: [
    '192.168.*.*', // شبکهٔ خانگی و هات‌اسپات گوشی
    '10.*.*.*',    // شبکهٔ on-premise و تونل‌های VPN
    '172.*.*.*',   // شبکه‌های داخلی داکر
  ],

  turbopack: {
    // بدون این، Turbopack وقتی این اپ داخل یک git worktree اجرا می‌شود چون هم worktree و هم
    // چک‌اوت اصلی pnpm-lock.yaml دارند، به‌اشتباه چک‌اوت اصلی را به‌عنوان workspace root انتخاب
    // می‌کند و در نتیجه .env.local/.env.development از مسیر غلط خوانده می‌شوند.
    root: resolve(currentDir, '../..'),
  },
}

export default nextConfig
