import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';

const nextConfig: NextConfig = {
  // Static export: `npm run build` writes plain files to out/ for any static host.
  output: 'export',
  images: { unoptimized: true },
  // Dev-only routes (e.g. /dev/sprites) use page.dev.tsx and are left out of production builds.
  pageExtensions: dev ? ['dev.tsx', 'tsx', 'ts'] : ['tsx', 'ts'],
};

export default nextConfig;
