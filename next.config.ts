
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Мы удаляем output: 'export', так как Genkit и серверные функции требуют динамического сервера
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    allowedDevOrigins: [
      '6000-firebase-studio-1779350087691.cluster-wedahaehd5aywvfphtlyiyof4i.cloudworkstations.dev',
      '*.cloudworkstations.dev',
      '*.firebaseapp.com',
      '*.web.app'
    ]
  }
};

module.exports = nextConfig;
