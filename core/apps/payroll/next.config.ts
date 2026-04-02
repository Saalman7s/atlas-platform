import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  transpilePackages: ['@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', '@atlas/ui'],
};

export default nextConfig;
