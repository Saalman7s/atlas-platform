import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // dev از مبدأ غیر localhost (LAN دفتر، WG مثل http://10.0.0.11:41xx — CORE-M106): بی این، Next 16 سوکت HMR را
  // 403 می‌کند و صفحه بعد از ۲۵ تلاش خودش reload می‌شود. فقط روی dev server اثر دارد (الگوی bazaar).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
  reactStrictMode: true,
  output: 'standalone',
  outputFileTracingRoot: resolve(currentDir, '../..'),

  turbopack: { root: resolve(currentDir, '../..') },

  transpilePackages: ['@atlas/ui'],

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
