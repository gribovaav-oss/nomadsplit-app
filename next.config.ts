
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    // Удалены проблемные экспериментальные ключи для стабильности в Cloud Workstations
  }
};

module.exports = nextConfig;
