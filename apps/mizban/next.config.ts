import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
 output: 'standalone',
 images: {},
 transpilePackages: [
   '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config',
    '@atlas/ui', '@atlas/persian-date'
  ],
}

export default nextConfig
