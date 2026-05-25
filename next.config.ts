import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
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
    // Исправление предупреждений CORS в облачной среде
    allowedDevOrigins: [
      "*.cloudworkstations.dev",
      "*.web.app",
      "*.firebaseapp.com"
    ]
  }
};

export default nextConfig;
