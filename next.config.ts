
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {
      allowedOrigins: [
        '6000-firebase-studio-1779350087691.cluster-wedahaehd5aywvfphtlyiyof4i.cloudworkstations.dev',
        'studio-9950342601-eda62.web.app',
        'localhost:9002'
      ]
    },
    allowedDevOrigins: [
      '6000-firebase-studio-1779350087691.cluster-wedahaehd5aywvfphtlyiyof4i.cloudworkstations.dev'
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'unload=*',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
