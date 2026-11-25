import type { NextConfig } from 'next';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // dev از مبدأ غیر localhost (LAN دفتر، WG مثل http://10.0.0.11:41xx — CORE-M106): بی این، Next 16 سوکت HMR را
  // 403 می‌کند و صفحه بعد از ۲۵ تلاش خودش reload می‌شود. فقط روی dev server اثر دارد (الگوی bazaar).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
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
    '/**': ['../../node_modules/@prisma/ai-print-client/**/*'],
  },
  images: {},
  turbopack: {
    root: resolve(currentDir, '../..'),
  },
  transpilePackages: [
    '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', 
    '@atlas/ui', '@atlas/print', '@atlas/persian-date', '@atlas/s3', '@atlas/sms',
    '@atlas/wp', '@atlas/excel-import', '@atlas/nestjs',
    '@aipp/core', '@aipp/ai-providers', '@aipp/image-pipeline', '@aipp/prompt-engine',
    '@aatilis/aapanel', '@aatilis/iranserver', '@aatilis/woocommerce', '@aatilis/monitoring', 
    '@aatilis/sms', '@aatilis/zibal'
  ],
};

export default nextConfig;
