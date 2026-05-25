
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    // Удален проблемный ключ allowedDevOrigins, вызывавший сбой сервера
  }
};

module.exports = nextConfig;
