import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  transpilePackages: ['@etebar/database', '@etebar/auth', '@etebar/types', '@etebar/config', '@etebar/ui'],
};

export default nextConfig;
