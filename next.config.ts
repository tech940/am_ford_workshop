import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'di-uploads-development.dealerinspire.com',
      },
      {
        protocol: 'https',
        hostname: 'assets.cai-media-management.com',
      },
    ],
  },
};

export default nextConfig;
