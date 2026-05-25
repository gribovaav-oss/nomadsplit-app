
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
      bodySizeLimit: "10mb",
      allowedOrigins: [
        "6000-firebase-studio-1779350087691.cluster-wedahaehd5aywvfphtlyiyof4i.cloudworkstations.dev",
        "studio-9950342601-eda62.web.app",
        "studio-9950342601-eda62.firebaseapp.com"
      ]
    },
  },
};

export default nextConfig;
