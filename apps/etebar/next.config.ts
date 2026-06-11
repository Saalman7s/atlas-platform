import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  // Prevent aggressive caching of auth pages
  async headers() {
    return [
      {
        source: '/(login|register|auth/:path*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          },
        ],
      },
    ]
  },
  turbopack: { root: resolve(currentDir, '../..') },
  transpilePackages: [
    '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', 
    '@atlas/ui', '@atlas/print', '@atlas/persian-date', '@atlas/s3', '@atlas/sms',
    '@atlas/wp', '@atlas/excel-import', '@atlas/nestjs',
    '@aipp/core', '@aipp/ai-providers', '@aipp/image-pipeline', '@aipp/prompt-engine',
    '@aatilis/aapanel', '@aatilis/iranserver', '@aatilis/monitoring', 
    '@aatilis/sms', '@aatilis/zibal'
  ],
}

export default nextConfig
