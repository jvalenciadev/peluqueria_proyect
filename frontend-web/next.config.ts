import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '9090' },
      { protocol: 'https', hostname: '**' },
    ],
  },
};

export default nextConfig;
