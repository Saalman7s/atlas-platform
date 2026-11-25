import { withSentryConfig } from '@sentry/nextjs'
import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // dev از مبدأ غیر localhost (LAN دفتر، WG مثل http://10.0.0.11:41xx — CORE-M106): بی این، Next 16 سوکت HMR را
  // 403 می‌کند و صفحه بعد از ۲۵ تلاش خودش reload می‌شود. فقط روی dev server اثر دارد (الگوی bazaar).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
  output: 'standalone',
  outputFileTracingRoot: resolve(currentDir, '../..'),
  images: {},
  transpilePackages: ['@atlas/ui', '@atlas/persian-date'],
  turbopack: {
    // بدون این، Turbopack وقتی این اپ داخل یک git worktree اجرا می‌شود چون هم worktree و هم
    // چک‌اوت اصلی pnpm-lock.yaml دارند، به‌اشتباه چک‌اوت اصلی را به‌عنوان workspace root انتخاب
    // می‌کند و در نتیجه .env.local/.env.development از مسیر غلط خوانده می‌شوند.
    root: resolve(currentDir, '../..'),
  },
}

export default withSentryConfig(nextConfig, {
  silent: true,
  // `hideSourceMaps` was removed from `SentryBuildOptions` in the current
  // @sentry/nextjs SDK. Its old meaning — delete generated source maps from
  // the build output after they're uploaded to Sentry, so they aren't
  // publicly served — is now `sourcemaps.deleteSourcemapsAfterUpload`,
  // spelled out explicitly here even though it also happens to be this
  // option's default, so intent doesn't depend on an unstated default.
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
})
