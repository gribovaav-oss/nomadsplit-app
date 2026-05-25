
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Мы убираем экспериментальные настройки, которые вызывали ошибки валидации в Next.js 15
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  }
};

export default nextConfig;
