
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Мы убираем output: 'export', так как он несовместим с 'use server' (Genkit).
  // Firebase App Hosting или встроенный деплой Studio сами разберутся со сборкой.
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
    allowedDevOrigins: [
      "*.cloudworkstations.dev",
      "*.web.app",
      "*.firebaseapp.com"
    ]
  }
};

export default nextConfig;
