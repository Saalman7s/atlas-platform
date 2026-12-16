import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://gateway.zibal.ir",
      "frame-src 'self' https://gateway.zibal.ir",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  ...(process.env.ROSHDANEH_LOW_MEMORY_BUILD === "1" ? { experimental: { cpus: 1, webpackMemoryOptimizations: true } } : {}),
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/dashboard/hosting/:path*',
        headers: [{ key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' }],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/dashboard/roshdaneh/mizban', destination: '/dashboard/hosting/overview', permanent: false },
      { source: '/dashboard/roshdaneh/mizban/register', destination: '/dashboard/hosting/reception', permanent: false },
      { source: '/dashboard/roshdaneh/mizban/:path*', destination: '/dashboard/hosting/:path*', permanent: false },
    ]
  },
  // dev از مبدأ غیر localhost (LAN دفتر، WG مثل http://10.0.0.11:41xx — CORE-M106): بی این، Next 16 سوکت HMR را
  // 403 می‌کند و صفحه بعد از ۲۵ تلاش خودش reload می‌شود. فقط روی dev server اثر دارد (الگوی bazaar).
  allowedDevOrigins: ['127.0.0.1', 'localhost', '192.168.*.*', '10.*.*.*', '172.*.*.*'],
 output: 'standalone',
 outputFileTracingRoot: resolve(currentDir, '../..'),
 outputFileTracingExcludes: { '/**': ['./backups/**/*'] },
 // Next's file tracer misses the generated Prisma client (it lives outside
 // this app's own directory tree, in the monorepo-root node_modules, and
 // its real entrypoint isn't reachable via static analysis) — force-include
 // it so `standalone` output actually has it. @prisma/adapter-pg and
 // @prisma/client-runtime-utils are handled separately in
 // docker/prod/Dockerfile via `pnpm deploy` (NOT included here — Next's
 // partial trace of them collides with that deploy's copy at build time).
   outputFileTracingIncludes: {
    '/**': [
      '../../node_modules/@prisma/roshdaneh-client/**/*',
      '../../node_modules/@prisma/mizban-client/**/*',
      '../../node_modules/@prisma/bonyad-roshd-client/**/*',
    ],
  },
 images: {},
 transpilePackages: [
   '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config',
    '@atlas/notify', '@atlas/ui', '@atlas/persian-date', '@atlas/kyc', '@atlas/hosting', '@aatilis/zibal'
  ],
  turbopack: {
    // بدون این، Turbopack وقتی این اپ داخل یک git worktree اجرا می‌شود چون هم worktree و هم
    // چک‌اوت اصلی pnpm-lock.yaml دارند، به‌اشتباه چک‌اوت اصلی را به‌عنوان workspace root انتخاب
    // می‌کند و در نتیجه .env.local/.env.development از مسیر غلط خوانده می‌شوند.
    root: resolve(currentDir, '../..'),
  },
}

export default nextConfig
