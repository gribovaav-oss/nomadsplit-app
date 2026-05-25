
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    // Чистая конфигурация для стабильности
  }
};

module.exports = nextConfig;
