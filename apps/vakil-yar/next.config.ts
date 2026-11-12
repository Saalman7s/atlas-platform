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
   '/**': ['../../node_modules/@prisma/vakil-yar-client/**/*'],
 },
 images: {},
 transpilePackages: [
   '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config',
    '@atlas/ui', '@atlas/print', '@atlas/persian-date', '@atlas/s3', '@atlas/sms', '@atlas/scheduler',
    '@atlas/entitlements', '@atlas/voice'
  ],
  experimental: {
    // `forbidden()` و `unauthorized()` پشت این فلگ‌اند. لازمشان داریم چون React در
    // production پیام خطای Server Component را حذف می‌کند و فقط یک digest می‌دهد —
    // پس یک error.tsx نمی‌تواند «نداشتن دسترسی» را از «خطای واقعی سرور» تشخیص دهد.
    // بدون این، هر گیت دسترسی به کاربر «A server error occurred» نشان می‌داد.
    authInterrupts: true,
  },
  // dev server روی سرور دفتر از لپ‌تاپ داخل شبکه باز می‌شود؛ بی این، HMR از IP شبکه
  // بی‌صدا رد می‌شود. همان الگوی apps/bazaar — فقط روی dev اثر دارد.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
  turbopack: {
    // بدون این، Turbopack وقتی این اپ داخل یک git worktree اجرا می‌شود چون هم worktree و هم
    // چک‌اوت اصلی pnpm-lock.yaml دارند، به‌اشتباه چک‌اوت اصلی را به‌عنوان workspace root انتخاب
    // می‌کند و در نتیجه .env.local/.env.development از مسیر غلط خوانده می‌شوند.
    root: resolve(currentDir, '../..'),
  },
}

export default nextConfig
