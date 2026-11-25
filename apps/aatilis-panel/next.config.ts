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
  // Next's file tracer misses the generated Prisma client (it lives outside
  // this app's own directory tree, in the monorepo-root node_modules, and
  // its real entrypoint isn't reachable via static analysis) — force-include
  // it so `standalone` output actually has it. @prisma/adapter-pg and
  // @prisma/client-runtime-utils are handled separately in
  // docker/prod/Dockerfile via `pnpm deploy` (NOT included here — Next's
  // partial trace of them collides with that deploy's copy at build time).
  outputFileTracingIncludes: {
    '/**': ['../../node_modules/@prisma/aatilis-client/**/*'],
  },

  turbopack: { root: resolve(currentDir, '../..') },

  serverExternalPackages: ['ssh2', 'sharp'],

  transpilePackages: [
    '@atlas/auth',
    '@atlas/config',
    '@atlas/database',
    '@atlas/s3',
    '@atlas/types',
    '@atlas/ui',
    '@atlas/wp',
    '@atlas/persian-date',
    '@aatilis/aapanel',
    '@aatilis/iranserver',
    '@aatilis/woocommerce',
    '@aatilis/monitoring',
    '@atlas/sms',
    '@aatilis/zibal',
  ],

  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: '**.aatilis.ir',
      },
      {
        protocol: 'http',
        hostname: '**.aatilis.ir',
      },
    ],
  },

  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },

  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_MAIN_SITE_URL: process.env.NEXT_PUBLIC_MAIN_SITE_URL,
  },

  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },

  async headers() {
    return [
      {
        source: '/api/db-manager/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/((?!api/db-manager).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: '/admin',
        destination: '/dashboard',
        permanent: true,
      },
    ];
  },
}

export default nextConfig
