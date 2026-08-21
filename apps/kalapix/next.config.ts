import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: resolve(currentDir, '../..'),
  outputFileTracingIncludes: {
    '/**': ['../../node_modules/@prisma/kalapix-client/**/*'],
  },
  images: {},
  transpilePackages: [
    '@atlas/database', '@atlas/auth', '@atlas/ui', '@atlas/persian-date',
  ],
  turbopack: {
    root: resolve(currentDir, '../..'),
  },
}

export default nextConfig
