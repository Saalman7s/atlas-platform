import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  transpilePackages: ['@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', '@atlas/ui'],
  turbopack: {
    root: process.env.TURBOPACK_ROOT || require('path').resolve(__dirname, '../..'),
  },
};

export default nextConfig;
